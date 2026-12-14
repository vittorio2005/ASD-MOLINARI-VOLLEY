import type { FipavMatch, FipavTeam } from "./fipavStandings";
import { validateFipavMatches, validateFipavTeams } from "./fipavStandings";

/**
 * Lettore XLSX limitato al formato di esportazione FIPAV.
 * Nessun file viene inviato fuori dal browser prima della conferma.
 * Estrae solo XML da ZIP standard e non valuta macro o formule.
 */
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_XML_BYTES = 5 * 1024 * 1024;
const decoder = new TextDecoder("utf-8");
type ZipEntry = { offset: number; method: number; length: number; originalLength: number };

function zipDirectory(buffer: ArrayBuffer): Map<string, ZipEntry> {
  const view = new DataView(buffer);
  let eocd = -1;
  for (let p = buffer.byteLength - 22; p >= Math.max(0, buffer.byteLength - 65557); p--) {
    if (view.getUint32(p, true) === 0x06054b50) { eocd = p; break; }
  }
  if (eocd < 0) throw new Error("Non è un file Excel XLSX valido.");
  const entries = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  if (entries > 1500) throw new Error("Archivio Excel troppo complesso.");
  const index = new Map<string, ZipEntry>();
  for (let n = 0; n < entries; n++) {
    if (cursor + 46 > buffer.byteLength || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error("Struttura ZIP non valida.");
    }
    const method = view.getUint16(cursor + 10, true);
    const length = view.getUint32(cursor + 20, true);
    const originalLength = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const offset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, cursor + 46, nameLength));
    if (name.startsWith("xl/") && !name.includes("..") && originalLength <= MAX_XML_BYTES) {
      index.set(name, { offset, method, length, originalLength });
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return index;
}

async function unpackXml(buffer: ArrayBuffer, entries: Map<string, ZipEntry>, path: string): Promise<Document> {
  const item = entries.get(path);
  if (!item) throw new Error("Manca il componente Excel " + path + ".");
  const view = new DataView(buffer);
  if (view.getUint32(item.offset, true) !== 0x04034b50) throw new Error("Header ZIP non valido.");
  const offset = item.offset + 30 + view.getUint16(item.offset + 26, true) + view.getUint16(item.offset + 28, true);
  if (offset + item.length > buffer.byteLength) throw new Error("ZIP incompleto.");
  const compressed = buffer.slice(offset, offset + item.length);
  let bytes: ArrayBuffer;
  if (item.method === 0) {
    bytes = compressed;
  } else if (item.method === 8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Questo browser non supporta l'estrazione degli Excel. Usa Chrome o Edge aggiornato.");
    }
    try {
      const decompressed = new Blob([compressed]).stream().pipeThrough(
        new DecompressionStream("deflate-raw" as CompressionFormat)
      );
      bytes = await new Response(decompressed).arrayBuffer();
    } catch {
      throw new Error("Impossibile leggere l'Excel. Usa Chrome o Edge aggiornato e un file XLSX valido.");
    }
  } else throw new Error("Metodo di compressione XLSX non supportato.");
  if (bytes.byteLength > MAX_XML_BYTES || bytes.byteLength !== item.originalLength) {
    throw new Error("Il contenuto Excel non rispetta i limiti di sicurezza.");
  }
  const doc = new DOMParser().parseFromString(decoder.decode(bytes), "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("XML Excel non valido.");
  return doc;
}

function elements(parent: ParentNode, local: string): Element[] {
  return Array.from((parent as Document).getElementsByTagNameNS("*", local));
}

function cellText(cell: Element, shared: string[]): string {
  const type = cell.getAttribute("t");
  if (type === "inlineStr") return elements(cell, "t").map(x => x.textContent || "").join("").trim();
  const v = elements(cell, "v")[0]?.textContent || "";
  if (type === "s") return shared[Number(v)] || "";
  return v.trim();
}

function rowCells(row: Element, shared: string[]): Record<string, string> {
  const cells: Record<string, string> = {};
  for (const cell of elements(row, "c")) {
    const column = (cell.getAttribute("r") || "").match(/^[A-Z]+/)?.[0];
    if (column) cells[column] = cellText(cell, shared);
  }
  return cells;
}

function num(value: string | undefined, column: string, row: number): number {
  const raw = String(value || "").trim();
  if (!/^\d+$/.test(raw)) throw new Error("Valore non numerico in " + column + row + ".");
  return Number(raw);
}

export async function readFipavExcel(file: File): Promise<FipavTeam[]> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Carica un file .xlsx esportato da FIPAV.");
  if (file.size < 100 || file.size > MAX_FILE_BYTES) throw new Error("Il file XLSX deve essere inferiore a 5 MB.");
  const buffer = await file.arrayBuffer();
  const entries = zipDirectory(buffer);
  const workbook = await unpackXml(buffer, entries, "xl/workbook.xml");
  const target = elements(workbook, "sheet").find(sheet => sheet.getAttribute("name")?.toLowerCase() === "classifica");
  if (!target) throw new Error("Il foglio 'Classifica' non è presente nell'Excel FIPAV.");
  const relationId = target.getAttribute("r:id") ||
    target.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relations = await unpackXml(buffer, entries, "xl/_rels/workbook.xml.rels");
  const relation = elements(relations, "Relationship").find(item => item.getAttribute("Id") === relationId);
  let path = relation?.getAttribute("Target") || "";
  if (path.startsWith("/")) path = path.slice(1);
  else if (path.startsWith("worksheets/")) path = "xl/" + path;
  else if (!path.startsWith("xl/")) path = "xl/" + path;
  if (!/^xl\/worksheets\/[^/]+\.xml$/.test(path)) {
    throw new Error("Impossibile individuare il foglio Classifica.");
  }

  const shared: string[] = [];
  if (entries.has("xl/sharedStrings.xml")) {
    const strings = await unpackXml(buffer, entries, "xl/sharedStrings.xml");
    for (const si of elements(strings, "si")) shared.push(elements(si, "t").map(t => t.textContent || "").join(""));
  }
  const sheet = await unpackXml(buffer, entries, path);
  const rows = new Map<number, Record<string, string>>();
  for (const row of elements(sheet, "row")) {
    const index = Number(row.getAttribute("r"));
    if (Number.isInteger(index)) rows.set(index, rowCells(row, shared));
  }
  const title = rows.get(2)?.A || "";
  if (!/serie\s*b2/i.test(title) || !/femminile/i.test(title) ||
      !/girone\s*i\b/i.test(title) || !/2026\s*\/\s*2027/.test(title)) {
    throw new Error("Excel non corrispondente alla Serie B2 femminile, Girone I, stagione 2026/27.");
  }
  const headers = rows.get(3);
  const required = ["Pos.", "Squadra", "Punti", "G", "V", "P", "Set vinti", "Set persi"];
  if (!headers || required.some((name, i) => (headers[String.fromCharCode(65 + i)] || "").trim().toLowerCase() !== name.toLowerCase())) {
    throw new Error("Le colonne della Classifica FIPAV non corrispondono al formato previsto.");
  }
  const teams: FipavTeam[] = [];
  for (const [index, cells] of [...rows.entries()].sort((a,b) => a[0] - b[0])) {
    if (index < 4 || !cells.B || cells.B.trim().toUpperCase() === "RIPOSA") continue;
    if (!cells.A) continue;
    teams.push({
      position: num(cells.A, "A", index),
      name: cells.B.trim(),
      points: num(cells.C, "C", index),
      played: num(cells.D, "D", index),
      won: num(cells.E, "E", index),
      lost: num(cells.F, "F", index),
      sf: num(cells.G, "G", index),
      sa: num(cells.H, "H", index),
      molinari: /molinari/i.test(cells.B)
    });
  }
  validateFipavTeams(teams);
  return teams;
}


/** Importa classifica e risultati dallo STESSO file della federazione. */
export async function readFipavPackage(file: File): Promise<{ teams: FipavTeam[]; matches: FipavMatch[] }> {
  const teams = await readFipavExcel(file);
  const buffer = await file.arrayBuffer();
  const entries = zipDirectory(buffer);
  const workbook = await unpackXml(buffer, entries, "xl/workbook.xml");
  const calendar = elements(workbook, "sheet").find(
    sheet => sheet.getAttribute("name")?.toLocaleLowerCase("it-IT") === "calendario"
  );
  if (!calendar) throw new Error("Nell'Excel FIPAV manca il foglio 'Calendario'.");
  const relationId = calendar.getAttribute("r:id") ||
    calendar.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relations = await unpackXml(buffer, entries, "xl/_rels/workbook.xml.rels");
  const relation = elements(relations, "Relationship").find(el => el.getAttribute("Id") === relationId);
  let path = relation?.getAttribute("Target") || "";
  if (path.startsWith("/")) path = path.slice(1);
  else if (path.startsWith("worksheets/")) path = "xl/" + path;
  else if (!path.startsWith("xl/")) path = "xl/" + path;
  if (!/^xl\/worksheets\/[^/]+\.xml$/.test(path)) {
    throw new Error("Il foglio Calendario non ha un riferimento valido.");
  }
  const shared: string[] = [];
  if (entries.has("xl/sharedStrings.xml")) {
    const strings = await unpackXml(buffer, entries, "xl/sharedStrings.xml");
    for (const si of elements(strings, "si")) {
      shared.push(elements(si, "t").map(t => t.textContent || "").join(""));
    }
  }
  const sheet = await unpackXml(buffer, entries, path);
  const rows = new Map<number, Record<string, string>>();
  for (const row of elements(sheet, "row")) {
    const idx = Number(row.getAttribute("r"));
    if (Number.isInteger(idx)) rows.set(idx, rowCells(row, shared));
  }
  const headline = rows.get(2)?.A || "";
  if (!/serie\s*b2/i.test(headline) || !/femminile/i.test(headline) ||
      !/girone\s*i\b/i.test(headline) || !/2026\s*\/\s*2027/.test(headline)) {
    throw new Error("Calendario non corrispondente a Serie B2 femminile Girone I, 2026/27.");
  }
  let round = 0;
  const matches: FipavMatch[] = [];
  for (const [, cells] of [...rows.entries()].sort((a,b) => a[0]-b[0])) {
    const marker = /^Giornata\s+(\d+)\b/i.exec(cells.A || "");
    if (marker) { round = Number(marker[1]); continue; }
    if (!/molinari/i.test((cells.G || "") + " " + (cells.H || "")) ||
        (cells.G || "").toUpperCase() === "RIPOSA" || (cells.H || "").toUpperCase() === "RIPOSA") continue;
    if (!/^\d{5}$/.test(cells.A || "")) throw new Error("ID partita FIPAV mancante.");
    const serial = Number(cells.C);
    const timeFraction = Number(cells.D);
    if (!Number.isInteger(serial) || serial < 46000 || serial > 48000 ||
        !Number.isFinite(timeFraction) || timeFraction < 0 || timeFraction >= 1) {
      throw new Error("Data/orario anomali per la gara " + cells.A + ".");
    }
    const date = new Date(Date.UTC(1899,11,30) + serial*86400000).toISOString().slice(0,10);
    const totalMinutes = Math.round(timeFraction*1440);
    const time = String(Math.floor(totalMinutes/60)).padStart(2,"0") + ":" +
      String(totalMinutes%60).padStart(2,"0");
    const result = (cells.I || "").trim();
    const match: FipavMatch = {
      id: "b2-" + cells.A, round, date, time,
      status: result ? "played" : "scheduled"
    };
    if (result) {
      if (!/^[0-3]-[0-3]$/.test(result)) throw new Error("Risultato non valido per la gara " + cells.A + ".");
      const [home, away] = result.split("-").map(Number);
      match.homeSets = home; match.awaySets = away;
      match.sets = ["J","K","L","M","N"].map(key => (cells[key] || "").trim())
        .filter(Boolean).map(set => {
          if (!/^\d{1,2}\/\d{1,2}$/.test(set)) {
            throw new Error("Punteggio set non valido per la gara " + cells.A + ".");
          }
          return set.replace("/", "–");
        });
    }
    matches.push(match);
  }
  validateFipavMatches(matches);
  return { teams, matches };
}
