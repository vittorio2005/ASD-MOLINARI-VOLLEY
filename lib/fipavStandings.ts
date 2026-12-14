import type { GallerySession } from "./gallery";
import { galleryConfigured, gallerySessionHasMfa } from "./gallery";

export type FipavTeam = {
  position: number; name: string; points: number; played: number;
  won: number; lost: number; sf: number; sa: number; molinari: boolean;
};

export type FipavMatch = {
  id: string;
  round: number;
  date: string;
  time: string;
  status: "played" | "scheduled";
  homeSets?: number;
  awaySets?: number;
  sets?: string[];
};

export type FipavStanding = {
  id: string;
  competition_key: string;
  season: string;
  competition: string;
  source_url: string;
  source_filename: string;
  round_label: string;
  teams: FipavTeam[];
  matches: FipavMatch[];
  imported_at: string;
};

const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const SOURCE = "https://www.federvolley.it/campionati/serie-a-b#classifica/2026/B2/F/I";

export async function fetchLatestFipavStanding(): Promise<FipavStanding | null> {
  if (!galleryConfigured) return null;
  const response = await fetch(
    base + "/rest/v1/fipav_standings_snapshots?select=id,competition_key,season,competition,source_url,source_filename,round_label,teams,imported_at&order=imported_at.desc,id.desc&limit=1",
    { headers: { apikey: anon }, cache: "no-store" }
  );
  if (!response.ok) throw new Error("Impossibile leggere la classifica (HTTP " + response.status + ").");
  const rows = await response.json() as FipavStanding[];
  return rows[0] || null;
}

export function validateFipavTeams(teams: FipavTeam[]): void {
  if (teams.length !== 13) throw new Error("Il file deve contenere 13 squadre effettive, esclusa RIPOSA.");
  const found = new Set<string>();
  for (let i = 0; i < teams.length; i++) {
    const row = teams[i];
    const name = row.name.trim();
    const normalized = name.toLocaleLowerCase("it-IT");
    if (row.position !== i + 1 || name.length < 3 || name.length > 120 || found.has(normalized)) {
      throw new Error("Posizione o denominazione non valida alla riga " + (i + 1) + ".");
    }
    found.add(normalized);
    for (const field of ["points", "played", "won", "lost", "sf", "sa"] as const) {
      const n = row[field];
      if (!Number.isInteger(n) || n < 0 || n > 150) {
        throw new Error("Valore " + field + " non valido per " + name + ".");
      }
    }
    if (row.won + row.lost !== row.played || row.points > row.played * 3 ||
        row.sf > row.played * 5 || row.sa > row.played * 5) {
      throw new Error("Statistiche incoerenti per " + name + ".");
    }
  }
  if (teams.filter(row => row.molinari).length !== 1) {
    throw new Error("La squadra Molinari non è stata individuata univocamente.");
  }
}

export function validateFipavMatches(matches: FipavMatch[]): void {
  if (matches.length !== 24) {
    throw new Error("Il calendario FIPAV deve contenere 24 partite Molinari, esclusi i due turni RIPOSA.");
  }
  const ids = new Set<string>();
  const rounds = new Set<number>();
  for (const match of matches) {
    if (!/^b2-\d{5}$/.test(match.id) || ids.has(match.id) ||
        !Number.isInteger(match.round) || match.round < 1 || match.round > 26 ||
        match.round === 5 || match.round === 18 || rounds.has(match.round) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(match.date) ||
        !/^\d{2}:\d{2}$/.test(match.time)) {
      throw new Error("Partita duplicata o formato calendario non valido (" + match.id + ").");
    }
    ids.add(match.id);
    rounds.add(match.round);
    if (match.status === "played") {
      const a = match.homeSets, b = match.awaySets;
      if (!Number.isInteger(a) || !Number.isInteger(b) || a! < 0 || b! < 0 ||
          Math.max(a!, b!) !== 3 || Math.min(a!, b!) > 2 ||
          match.sets?.length !== a! + b! || !match.sets.every(x => /^\d{1,2}–\d{1,2}$/.test(x))) {
        throw new Error("Risultato non valido per la partita " + match.id + ".");
      }
    } else if (match.status !== "scheduled" || match.homeSets !== undefined || match.awaySets !== undefined) {
      throw new Error("Stato partita non valido per " + match.id + ".");
    }
  }
}

export function fingerprintFipavMatches(matches: FipavMatch[]): string {
  return JSON.stringify(matches);
}

export function fingerprintFipavTeams(teams: FipavTeam[]): string {
  return JSON.stringify(teams.map(t => [t.position,t.name,t.points,t.played,t.won,t.lost,t.sf,t.sa]));
}

export async function publishFipavStanding(
  teams: FipavTeam[], matches: FipavMatch[], sourceFileName: string, session: GallerySession
): Promise<FipavStanding> {
  if (!galleryConfigured || !gallerySessionHasMfa(session)) {
    throw new Error("Per pubblicare è necessario l'accesso redazionale con Authenticator.");
  }
  validateFipavTeams(teams);
  validateFipavMatches(matches);
  const previous = await fetchLatestFipavStanding();
  const maxPlayed = Math.max(...teams.map(t => t.played));
  if (previous && maxPlayed < Math.max(...previous.teams.map(t => t.played))) {
    throw new Error("Questo Excel contiene meno giornate dell'ultima classifica pubblicata.");
  }
  if (previous && fingerprintFipavTeams(previous.teams) === fingerprintFipavTeams(teams) &&
      fingerprintFipavMatches(previous.matches || []) === fingerprintFipavMatches(matches)) {
    throw new Error("La classifica è identica a quella pubblicata. Nessun aggiornamento necessario.");
  }
  const payload = {
    competition_key: "2026/B2/F/I",
    season: "2026/27",
    competition: "Serie B2 femminile - Girone I",
    source_url: SOURCE,
    source_filename: sourceFileName.slice(0, 200),
    round_label: maxPlayed + "ª giornata",
    teams,
    matches,
    uploaded_by: session.user.id
  };
  const response = await fetch(base + "/rest/v1/fipav_standings_snapshots?select=*", {
    method: "POST",
    headers: {
      apikey: anon,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: JSON.stringify(payload),
    cache: "no-store"
  });
  if (!response.ok) {
    let details = "";
    try {
      const result = await response.json() as { message?: string; error?: string };
      details = result.message || result.error || "";
    } catch { /* no JSON response */ }
    throw new Error(details || "Pubblicazione non riuscita (HTTP " + response.status + ").");
  }
  const rows = await response.json() as FipavStanding[];
  if (!rows.length) throw new Error("La classifica non è stata registrata.");
  return rows[0];
}
