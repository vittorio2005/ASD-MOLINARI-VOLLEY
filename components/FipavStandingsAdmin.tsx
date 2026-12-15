"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  enrollGalleryMfa, forgetGallerySession, galleryBasePath, galleryConfigured,
  gallerySessionHasMfa, getAuthorizedGallerySession, getGalleryMfaFactors,
  loginGallery, rememberGallerySession, verifyGalleryMfa,
  type GallerySession, type GalleryMfaEnrollment, type GalleryMfaFactor
} from "../lib/gallery";
import { readFipavPackage } from "../lib/fipavExcel";
import {
  fetchLatestFipavStanding, fingerprintFipavTeams, fingerprintFipavMatches, publishFipavStanding,
  type FipavMatch, type FipavStanding, type FipavTeam
} from "../lib/fipavStandings";

const css = String.raw`
.mv-fipav-admin{background:#f4f7fc;min-height:100vh;padding:66px 0 96px;color:#142d59}
.mv-fipav-wrap{width:min(1120px,calc(100% - 36px));margin:auto}
.mv-fipav-top{color:#2b5ba7;font-size:12px;letter-spacing:.14em;font-weight:900}
.mv-fipav-admin h1{font:900 clamp(50px,7vw,80px)/.95 "Barlow Condensed",Impact,sans-serif;margin:12px 0 18px}
.mv-fipav-admin h1 span{color:#f45198}
.mv-fipav-lead{font-size:14px;max-width:780px;line-height:1.75;color:#61718b;margin-bottom:31px}
.mv-fipav-panel{padding:clamp(20px,3vw,34px);background:#fff;border:1px solid #d8e3f2;border-radius:12px;margin:17px 0;box-shadow:0 12px 38px #1232690b}
.mv-fipav-panel h2{font:900 32px/1.1 "Barlow Condensed",Impact,sans-serif;margin:0 0 17px}
.mv-fipav-field{display:flex;flex-direction:column;gap:7px;font-size:12px;font-weight:900;color:#27466f;margin:13px 0}
.mv-fipav-field input{width:100%;min-height:48px;padding:12px;border:1px solid #cbd9ed;border-radius:7px;background:#fff;color:#152f53;font-size:14px}
.mv-fipav-field input[type=file]{padding:10px}
.mv-fipav-btn{border:0;background:#2456a6;color:#fff;cursor:pointer;padding:14px 19px;min-height:46px;font-size:12px;font-weight:900;border-radius:7px;text-align:center;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.mv-fipav-btn:hover{background:#17427f}
.mv-fipav-btn:disabled{opacity:.55;cursor:not-allowed}
.mv-fipav-btn.secondary{background:#fff;color:#2456a6;border:1px solid #8da7d1}
.mv-fipav-btn.confirm{background:#10744e}
.mv-fipav-btn.confirm:hover{background:#0b5b3e}
.mv-fipav-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:17px}
.mv-fipav-note{font-size:13px;color:#637590;line-height:1.75;margin:10px 0}
.mv-fipav-feedback{font-size:13px;padding:13px 16px;border:1px solid #c4d5ef;background:#eaf1ff;border-radius:8px;line-height:1.65}
.mv-fipav-feedback.error{background:#fff0f2;border-color:#ffc2cb;color:#92333e}
.mv-fipav-feedback.success{background:#e8f7f0;border-color:#b3dec8;color:#116842}
.mv-fipav-list{width:100%;min-width:660px;border-collapse:collapse;font-size:12px}
.mv-fipav-list th,.mv-fipav-list td{padding:11px 9px;border-bottom:1px solid #e6edf7;text-align:center}
.mv-fipav-list th:nth-child(2),.mv-fipav-list td:nth-child(2){text-align:left}
.mv-fipav-list thead{background:#ecf2fb}
.mv-fipav-list tr.own{background:#e3efff;font-weight:900}
.mv-fipav-scroll{overflow-x:auto;border:1px solid #e1e9f4;border-radius:7px}
.mv-fipav-compare{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;margin-bottom:15px}
.mv-fipav-check{display:flex;gap:10px;align-items:center;margin-top:18px;font-size:13px;font-weight:700}
.mv-fipav-check input{width:18px;height:18px;flex-shrink:0}
.mv-fipav-links{display:flex;gap:17px;flex-wrap:wrap;margin-top:21px;font-size:13px;font-weight:800}
.mv-fipav-links a{color:#2456a6;text-decoration:underline;text-underline-offset:5px}
@media(max-width:600px){.mv-fipav-admin{padding:44px 0 70px}.mv-fipav-panel{padding:18px}.mv-fipav-btn{width:100%}}
`;

const fipavUrl = "https://www.federvolley.it/campionati/serie-a-b#classifica/2026/B2/F/I";

function PreviewTable({ teams }: { teams: FipavTeam[] }) {
  return (
    <div className="mv-fipav-scroll" tabIndex={0} aria-label="Anteprima classifica, scorribile orizzontalmente">
      <table className="mv-fipav-list">
        <thead><tr><th>POS</th><th>SQUADRA</th><th>G</th><th>V</th><th>S</th><th>SV</th><th>SP</th><th>PT</th></tr></thead>
        <tbody>
          {teams.map(team => (
            <tr key={team.name} className={team.molinari ? "own" : ""}>
              <td>{team.position}</td><td>{team.name}</td><td>{team.played}</td>
              <td>{team.won}</td><td>{team.lost}</td><td>{team.sf}</td>
              <td>{team.sa}</td><td><strong>{team.points}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function FipavStandingsAdmin() {
  const [stage, setStage] = useState<"login" | "enroll" | "mfa" | "ready">("login");
  const [session, setSession] = useState<GallerySession | null>(null);
  const [factors, setFactors] = useState<GalleryMfaFactor[]>([]);
  const [enrollment, setEnrollment] = useState<GalleryMfaEnrollment | null>(null);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [current, setCurrent] = useState<FipavStanding | null>(null);
  const [preview, setPreview] = useState<FipavTeam[] | null>(null);
  const [previewMatches, setPreviewMatches] = useState<FipavMatch[] | null>(null);
  const [selectedFile, setSelectedFile] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function reload() {
    setCurrent(await fetchLatestFipavStanding());
  }

  useEffect(() => {
    let alive = true;
    getAuthorizedGallerySession().then(async saved => {
      if (!alive || !saved || !gallerySessionHasMfa(saved)) return;
      setSession(saved);
      setStage("ready");
      try { setCurrent(await fetchLatestFipavStanding()); } catch {
        if (alive) setError("Non riesco a leggere la classifica pubblicata. Verifica la connessione Supabase.");
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);setError("");setNotice("");
    try {
      const currentSession = await loginGallery(email.trim(), password);
      const verifiedFactors = await getGalleryMfaFactors(currentSession.access_token);
      setSession(currentSession);setFactors(verifiedFactors);setPassword("");
      if (!verifiedFactors.length) {
        setStage("enroll");
      } else if (gallerySessionHasMfa(currentSession)) {
        rememberGallerySession(currentSession);setStage("ready");await reload();
      } else {
        setStage("mfa");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Accesso non riuscito."); }
    finally { setBusy(false); }
  }

  async function setupMfa() {
    if (!session) return;
    setBusy(true);setError("");
    try { setEnrollment(await enrollGalleryMfa(session)); }
    catch (e) { setError(e instanceof Error ? e.message : "Attivazione Authenticator non riuscita."); }
    finally { setBusy(false); }
  }

  async function completeMfa(event: FormEvent) {
    event.preventDefault();
    if (!session) return;
    setBusy(true);setError("");
    try {
      const id = stage === "enroll" ? enrollment?.id : factors[0]?.id;
      if (!id) throw new Error("Fattore Authenticator non trovato.");
      const verified = await verifyGalleryMfa(session, id, code);
      rememberGallerySession(verified);setSession(verified);setStage("ready");
      setCode("");setEnrollment(null);await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Codice Authenticator non valido."); }
    finally { setBusy(false); }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPreview(null);setPreviewMatches(null);setSelectedFile("");setConfirmed(false);setError("");setNotice("");
    if (!file) return;
    setBusy(true);
    try {
      const { teams, matches } = await readFipavPackage(file);
      if (current && Math.max(...teams.map(t => t.played)) < Math.max(...current.teams.map(t => t.played))) {
        throw new Error("Hai selezionato un Excel più vecchio della classifica già pubblicata.");
      }
      setPreview(teams);setPreviewMatches(matches);setSelectedFile(file.name);
      setNotice("File validato. Controlla l'anteprima e conferma per pubblicarlo.");
    } catch (e) { setError(e instanceof Error ? e.message : "Lettura del file fallita."); }
    finally { setBusy(false);event.target.value = ""; }
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (!session || !preview || !previewMatches || !confirmed || !selectedFile) return;
    setBusy(true);setError("");setNotice("");
    try {
      const result = await publishFipavStanding(preview,previewMatches,selectedFile,session);
      setCurrent(result);setPreview(null);setPreviewMatches(null);setSelectedFile("");setConfirmed(false);
      setNotice("Classifica, risultati e calendario pubblicati correttamente. Sono visibili sul sito senza nuovo deploy.");
    } catch (e) { setError(e instanceof Error ? e.message : "Pubblicazione non riuscita."); }
    finally { setBusy(false); }
  }

  function signOut() {
    forgetGallerySession();setStage("login");setSession(null);
    setPreview(null);setPreviewMatches(null);setConfirmed(false);setSelectedFile("");setError("");setNotice("");
  }

  const isSame = preview && current &&
    fingerprintFipavTeams(preview) === fingerprintFipavTeams(current.teams) &&
    fingerprintFipavMatches(previewMatches || []) === fingerprintFipavMatches(current.matches || []);
  const molinari = preview?.find(t => t.molinari);
  return (
    <main className="mv-fipav-admin" id="inizio">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="mv-fipav-wrap">
        <p className="mv-fipav-top">AREA RISERVATA / CLASSIFICA FIPAV</p>
        <Link href="/admin/" style={{ display: "inline-flex", margin: "8px 0 16px", color: "#2456a6", fontWeight: 900, fontSize: 12, textDecoration: "underline", textUnderlineOffset: 5 }}>← Torna al pannello redazione</Link>
        <h1>GESTIONE <span>CLASSIFICA.</span></h1>
        <p className="mv-fipav-lead">
          Importa l'Excel ufficiale della Serie B2 femminile, Girone I: classifica, risultati e calendario. Il file viene controllato
          e mostrato in anteprima prima della pubblicazione. Nessuna modifica manuale al codice.
        </p>
        {!galleryConfigured && <div className="mv-fipav-feedback error">Supabase non configurato.</div>}
        {error && <p className="mv-fipav-feedback error" role="alert">{error}</p>}
        {notice && <p className="mv-fipav-feedback success" role="status">{notice}</p>}
        {galleryConfigured && stage === "login" &&
          <section className="mv-fipav-panel" style={{maxWidth:570}}>
            <h2>ACCESSO REDAZIONE</h2>
            <form onSubmit={signIn}>
              <label className="mv-fipav-field">Email redattore<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
              <label className="mv-fipav-field">Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
              <button className="mv-fipav-btn" disabled={busy}>Accedi</button>
            </form>
            <p className="mv-fipav-note">Usa lo stesso account autorizzato di News e Photogallery.</p>
          </section>
        }
        {stage === "enroll" && session &&
          <section className="mv-fipav-panel" style={{maxWidth:590}}>
            <h2>ATTIVA AUTHENTICATOR</h2>
            {!enrollment ?
              <button className="mv-fipav-btn" disabled={busy} onClick={setupMfa}>Configura autenticazione a due fattori</button> :
              <>
                <p className="mv-fipav-note">Aggiungi questo codice segreto nell'app Authenticator. Non condividerlo.</p>
                <code style={{display:"block",overflowWrap:"anywhere"}}>{enrollment.totp.secret}</code>
                <form onSubmit={completeMfa}>
                  <label className="mv-fipav-field">Codice a 6 cifre<input required pattern="[0-9]{6}" autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value)}/></label>
                  <button className="mv-fipav-btn" disabled={busy}>Attiva e accedi</button>
                </form>
              </>
            }
          </section>
        }
        {stage === "mfa" && session &&
          <section className="mv-fipav-panel" style={{maxWidth:570}}>
            <h2>VERIFICA IN DUE FATTORI</h2>
            <form onSubmit={completeMfa}>
              <label className="mv-fipav-field">Codice Authenticator<input required pattern="[0-9]{6}" autoComplete="one-time-code" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value)}/></label>
              <button className="mv-fipav-btn" disabled={busy}>Verifica</button>
            </form>
          </section>
        }
        {galleryConfigured && stage === "ready" && session &&
          <>
            <section className="mv-fipav-panel">
              <div className="mv-fipav-compare">
                <h2 style={{margin:0}}>CLASSIFICA PUBBLICATA</h2>
                <button className="mv-fipav-btn secondary" onClick={signOut}>Esci</button>
              </div>
              {current ?
                <p className="mv-fipav-note">
                  <strong>{current.round_label}</strong> · {current.source_filename} · Caricata il{" "}
                  {new Intl.DateTimeFormat("it-IT",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Rome"}).format(new Date(current.imported_at))}
                </p> :
                <p className="mv-fipav-note">Non risultano classifiche pubblicate.</p>
              }
            </section>
            <section className="mv-fipav-panel">
              <h2>IMPORTA NUOVO EXCEL FIPAV</h2>
              <p className="mv-fipav-note">
                Scarica il file dal sito federale, nella sezione Classifica del Girone I, quindi
                selezionalo qui. È necessario il foglio &quot;Classifica&quot; completo, stagione 2026/27.
              </p>
              <label className="mv-fipav-field">Seleziona file ufficiale (.xlsx)
                <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={selectFile} disabled={busy}/>
              </label>
              {busy && <p className="mv-fipav-note" role="status">Operazione in corso…</p>}
              {preview &&
                <form onSubmit={publish}>
                  <div className="mv-fipav-compare">
                    <div><h2 style={{margin:"12px 0 4px"}}>ANTEPRIMA / 13 SQUADRE</h2>
                      <p className="mv-fipav-note">{selectedFile} · {Math.max(...preview.map(t=>t.played))}ª giornata</p>
                    </div>
                    <div className="mv-fipav-note">Molinari: <strong>{molinari?.position}ª</strong> · <strong>{molinari?.points} punti</strong></div>
                  </div>
                  {previewMatches && <p className="mv-fipav-note"><strong>{previewMatches.filter(m => m.status === "played").length} partite disputate</strong> e {previewMatches.filter(m => m.status === "scheduled").length} prossime gare identificate nel Calendario. Questi risultati verranno aggiornati insieme alla classifica.</p>}
                  <PreviewTable teams={preview}/>
                  {isSame && <p className="mv-fipav-feedback">Il file contiene la stessa classifica e gli stessi risultati già pubblicati.</p>}
                  <label className="mv-fipav-check">
                    <input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
                    Confermo che questa classifica è stata scaricata dal portale FIPAV ufficiale e che i dati sono corretti.
                  </label>
                  <div className="mv-fipav-actions">
                    <button className="mv-fipav-btn confirm" type="submit" disabled={!confirmed||busy||Boolean(isSame)}>Pubblica classifica e risultati ↗</button>
                    <button className="mv-fipav-btn secondary" type="button" onClick={()=>{setPreview(null);setPreviewMatches(null);setConfirmed(false);setSelectedFile("");}}>Annulla</button>
                  </div>
                </form>
              }
            </section>
          </>
        }
        <div className="mv-fipav-links">
          <Link href="/calendario/">Visualizza calendario e classifica ↗</Link>
          <a href={fipavUrl} target="_blank" rel="noopener noreferrer">Apri fonte FIPAV ↗</a>
        </div>
      </div>
    </main>
  );
}
