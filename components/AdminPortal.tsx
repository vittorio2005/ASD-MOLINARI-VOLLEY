"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  enrollGalleryMfa,
  forgetGallerySession,
  galleryConfigured,
  gallerySessionHasMfa,
  getAuthorizedGallerySession,
  getGalleryMfaFactors,
  loginGallery,
  rememberGallerySession,
  verifyGalleryMfa,
  type GallerySession,
  type GalleryMfaEnrollment,
  type GalleryMfaFactor,
} from "../lib/gallery";

type Stage = "checking" | "login" | "enroll" | "mfa" | "ready";

const tools = [
  {
    number: "01",
    icon: "📰",
    title: "News e comunicati",
    description: "Scrivi, modifica e pubblica comunicati, con copertine e allegati PDF.",
    action: "Gestisci le news",
    href: "/admin/news/",
    category: "COMUNICAZIONE",
  },
  {
    number: "02",
    icon: "📸",
    title: "Photogallery",
    description: "Crea gli album, carica fotografie e gestisci la pubblicazione delle gallery.",
    action: "Gestisci le foto",
    href: "/admin/photogallery/",
    category: "MULTIMEDIA",
  },
  {
    number: "03",
    icon: "🏐",
    title: "Classifica FIPAV",
    description: "Importa l'Excel ufficiale e aggiorna classifica, risultati e calendario.",
    action: "Gestisci la classifica",
    href: "/admin/classifica/",
    category: "AREA SPORTIVA",
  },
] as const;

export default function AdminPortal() {
  const [stage, setStage] = useState<Stage>("checking");
  const [session, setSession] = useState<GallerySession | null>(null);
  const [factors, setFactors] = useState<GalleryMfaFactor[]>([]);
  const [enrollment, setEnrollment] = useState<GalleryMfaEnrollment | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getAuthorizedGallerySession()
      .then(saved => {
        if (!active) return;
        if (saved && gallerySessionHasMfa(saved)) {
          setSession(saved);
          setStage("ready");
        } else {
          setStage("login");
        }
      })
      .catch(() => { if (active) setStage("login"); });
    return () => { active = false; };
  }, []);

  function resetToLogin() {
    forgetGallerySession();
    setSession(null);
    setStage("login");
    setEnrollment(null);
    setFactors([]);
    setPassword("");
    setCode("");
    setError("");
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const signedIn = await loginGallery(email.trim(), password);
      const verified = await getGalleryMfaFactors(signedIn.access_token);
      setSession(signedIn);
      setFactors(verified);
      setPassword("");
      setCode("");
      setEnrollment(null);
      if (gallerySessionHasMfa(signedIn)) {
        rememberGallerySession(signedIn);
        setStage("ready");
      } else {
        setStage(verified.length ? "mfa" : "enroll");
      }
    } catch (reason) {
      setSession(null);
      setError(reason instanceof Error ? reason.message : "Impossibile accedere. Riprova.");
    } finally { setBusy(false); }
  }

  async function handleEnrollment() {
    if (!session || busy) return;
    setBusy(true);
    setError("");
    try {
      setEnrollment(await enrollGalleryMfa(session));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossibile configurare Authenticator.");
    } finally { setBusy(false); }
  }

  async function handleMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || busy) return;
    setBusy(true);
    setError("");
    try {
      const factorId = stage === "enroll" ? enrollment?.id : factors[0]?.id;
      if (!factorId) throw new Error("Fattore Authenticator non trovato. Riprova l'accesso.");
      const authenticated = await verifyGalleryMfa(session, factorId, code);
      if (!gallerySessionHasMfa(authenticated)) {
        throw new Error("Autenticazione a due fattori non completata.");
      }
      rememberGallerySession(authenticated);
      setSession(authenticated);
      setCode("");
      setEnrollment(null);
      setStage("ready");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Codice non valido. Riprova.");
    } finally { setBusy(false); }
  }

  function handleLogout() {
    resetToLogin();
    setEmail("");
    setNotice("Accesso chiuso su questa scheda.");
  }

  const isReady = stage === "ready" && Boolean(session) && session !== null && gallerySessionHasMfa(session);

  return (
    <main className="mvadmin-root" id="inizio">
      <header className="mvadmin-header">
        <div className="mvadmin-container mvadmin-header-inner">
          <Link href="/" className="mvadmin-brand" aria-label="Molinari Volley, torna al sito pubblico">
            <Image src="/ASD-MOLINARI-VOLLEY/images/LOGO_2.PNG" alt="FacileRent Molinari Volley Napoli" width={240} height={73} priority />
          </Link>
          <div className="mvadmin-header-right">
            <span className="mvadmin-header-label"><span className="mvadmin-lock" aria-hidden="true">●</span> AREA RISERVATA</span>
            <Link href="/" className="mvadmin-home-link">Torna al sito <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </header>

      {isReady ? (
        <div className="mvadmin-dashboard">
          <section className="mvadmin-dashboard-hero">
            <div className="mvadmin-container mvadmin-dashboard-intro">
              <div>
                <span className="mvadmin-overline"><span aria-hidden="true">●</span> MOLINARI VOLLEY / REDAZIONE</span>
                <h1>IL TUO <span>PANNELLO.</span><br/>TUTTO SOTTO CONTROLLO.</h1>
                <p>Un unico spazio per gestire le comunicazioni, gli album fotografici e i dati ufficiali del campionato.</p>
              </div>
              <div className="mvadmin-session">
                <span className="mvadmin-session-heading">SESSIONE ATTIVA</span>
                <span className="mvadmin-session-dot"><span aria-hidden="true">●</span> Autenticazione verificata</span>
                <strong title={session?.user.email || ""}>{session?.user.email || "Redazione Molinari"}</strong>
                <span className="mvadmin-session-note">Accesso protetto con verifica in due fattori</span>
                <button type="button" className="mvadmin-logout" onClick={handleLogout}>Esci dall'account <span aria-hidden="true">↗</span></button>
              </div>
            </div>
          </section>

          <section className="mvadmin-container mvadmin-workspace" aria-labelledby="mvadmin-tools-heading">
            <div className="mvadmin-workspace-heading">
              <div>
                <span className="mvadmin-section-label">01 / STRUMENTI REDAZIONALI</span>
                <h2 id="mvadmin-tools-heading">COSA VUOI <span>GESTIRE?</span></h2>
                <p>Scegli una sezione. Non è necessario effettuare di nuovo l'accesso finché la sessione è valida.</p>
              </div>
              <span className="mvadmin-workspace-count">03 SEZIONI</span>
            </div>
            <div className="mvadmin-card-grid">
              {tools.map(tool => (
                <Link href={tool.href} className="mvadmin-tool-card" key={tool.number}>
                  <span className="mvadmin-tool-top">
                    <span className="mvadmin-tool-icon" aria-hidden="true">{tool.icon}</span>
                    <span className="mvadmin-tool-number">{tool.number} / 03</span>
                  </span>
                  <span className="mvadmin-tool-type">{tool.category}</span>
                  <span className="mvadmin-tool-title">{tool.title}</span>
                  <span className="mvadmin-tool-description">{tool.description}</span>
                  <span className="mvadmin-tool-cta">{tool.action} <span aria-hidden="true">↗</span></span>
                </Link>
              ))}
            </div>

            <aside className="mvadmin-workspace-note">
              <span className="mvadmin-workspace-note-icon" aria-hidden="true">ⓘ</span>
              <p><strong>Ricorda:</strong> gli aggiornamenti della classifica provengono dal file Excel ufficiale FIPAV. Prima di pubblicare, controlla sempre l'anteprima dei dati. Le altre modifiche vengono gestite nelle rispettive sezioni.</p>
            </aside>
          </section>
        </div>
      ) : (
        <section className="mvadmin-auth" aria-labelledby="mvadmin-login-heading">
          <div className="mvadmin-container mvadmin-auth-grid">
            <div className="mvadmin-auth-promo">
              <span className="mvadmin-overline"><span aria-hidden="true">●</span> UFFICIO REDAZIONE / STAGIONE 2026–27</span>
              <h1>DIETRO OGNI<br/>PARTITA C'È<br/><em>UNA STORIA.</em></h1>
              <p>Raccontala, aggiornala, condividila. Tutti gli strumenti ufficiali della società, in un solo posto.</p>
              <div className="mvadmin-promo-divider" />
              <div className="mvadmin-promo-tools">
                <span>01 <strong>NEWS</strong></span>
                <span>02 <strong>PHOTO</strong></span>
                <span>03 <strong>CLASSIFICA</strong></span>
              </div>
            </div>

            <div className="mvadmin-login-panel">
              <span className="mvadmin-panel-icon" aria-hidden="true">🔐</span>
              <span className="mvadmin-panel-eyebrow">MOLINARI VOLLEY / ACCESSO SICURO</span>
              {stage === "checking" ? (
                <>
                  <h2 id="mvadmin-login-heading">VERIFICA <span>ACCESSO.</span></h2>
                  <p className="mvadmin-panel-description" role="status">Controllo della sessione redazionale in corso…</p>
                  <div className="mvadmin-loading" aria-hidden="true" />
                </>
              ) : !galleryConfigured ? (
                <>
                  <h2 id="mvadmin-login-heading">ACCESSO NON <span>DISPONIBILE.</span></h2>
                  <p className="mvadmin-error" role="alert">Il collegamento a Supabase non è configurato sul sito. Contatta l'amministratore tecnico.</p>
                </>
              ) : stage === "login" ? (
                <>
                  <h2 id="mvadmin-login-heading">BENTORNATO <span>IN REDAZIONE.</span></h2>
                  <p className="mvadmin-panel-description">Accedi con le credenziali fornite dalla società. Il secondo fattore protegge tutte le attività del pannello.</p>
                  <form onSubmit={handleLogin} className="mvadmin-form">
                    <label className="mvadmin-field" htmlFor="mvadmin-email">Email redazione
                      <input id="mvadmin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} placeholder="nome@esempio.it" disabled={busy}/>
                    </label>
                    <label className="mvadmin-field" htmlFor="mvadmin-password">Password
                      <span className="mvadmin-password-field">
                        <input id="mvadmin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder="Inserisci la tua password" disabled={busy}/>
                        <button className="mvadmin-visibility" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Nascondi password" : "Mostra password"}>{showPassword ? "Nascondi" : "Mostra"}</button>
                      </span>
                    </label>
                    {error && <p className="mvadmin-error" role="alert">{error}</p>}
                    {notice && <p className="mvadmin-success" role="status">{notice}</p>}
                    <button className="mvadmin-primary" type="submit" disabled={busy}>
                      {busy ? "Verifica delle credenziali…" : "Accedi al pannello"} <span aria-hidden="true">→</span>
                    </button>
                  </form>
                  <p className="mvadmin-panel-bottom">Non hai le credenziali? Richiedi l'abilitazione all'amministratore della società. Non sono previste registrazioni pubbliche.</p>
                </>
              ) : stage === "mfa" ? (
                <>
                  <h2 id="mvadmin-login-heading">VERIFICA <span>LA TUA IDENTITÀ.</span></h2>
                  <p className="mvadmin-panel-description">Apri la tua app Authenticator e inserisci il codice temporaneo a 6 cifre. Questo passaggio protegge News, Photogallery e Classifica.</p>
                  <form onSubmit={handleMfa} className="mvadmin-form">
                    <label className="mvadmin-field" htmlFor="mvadmin-mfa">Codice Authenticator
                      <input id="mvadmin-mfa" type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={code} onChange={event => setCode(event.target.value)} placeholder="000000" className="mvadmin-code-input" disabled={busy}/>
                    </label>
                    {error && <p className="mvadmin-error" role="alert">{error}</p>}
                    <button className="mvadmin-primary" type="submit" disabled={busy}>{busy ? "Verifica in corso…" : "Verifica e continua"} <span aria-hidden="true">→</span></button>
                  </form>
                  <button type="button" className="mvadmin-back-button" onClick={resetToLogin} disabled={busy}>← Torna all'accesso</button>
                </>
              ) : (
                <>
                  <h2 id="mvadmin-login-heading">ATTIVA <span>AUTHENTICATOR.</span></h2>
                  <p className="mvadmin-panel-description">Al primo accesso configura il secondo fattore. Utilizza un'app TOTP, ad esempio Google o Microsoft Authenticator.</p>
                  {!enrollment ? (
                    <button type="button" className="mvadmin-primary" onClick={handleEnrollment} disabled={busy}>{busy ? "Configurazione…" : "Configura la verifica a due fattori"} <span aria-hidden="true">→</span></button>
                  ) : (
                    <>
                      <div className="mvadmin-qr">
                        <img src={"data:image/svg+xml;charset=UTF-8," + encodeURIComponent(enrollment.totp.qr_code)} alt="Codice QR per configurare il tuo Authenticator" width={162} height={162}/>
                        <p>Scansiona il QR dall'app oppure inserisci manualmente la chiave:</p>
                        <code>{enrollment.totp.secret}</code>
                        <small>Non condividere questo codice con altre persone.</small>
                      </div>
                      <form onSubmit={handleMfa} className="mvadmin-form">
                        <label className="mvadmin-field" htmlFor="mvadmin-enroll-code">Codice a 6 cifre
                          <input id="mvadmin-enroll-code" type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={code} onChange={event => setCode(event.target.value)} placeholder="000000" className="mvadmin-code-input" disabled={busy}/>
                        </label>
                        <button className="mvadmin-primary" type="submit" disabled={busy}>{busy ? "Attivazione…" : "Attiva e accedi"} <span aria-hidden="true">→</span></button>
                      </form>
                    </>
                  )}
                  {error && <p className="mvadmin-error" role="alert">{error}</p>}
                  <button type="button" className="mvadmin-back-button" onClick={resetToLogin} disabled={busy}>← Torna all'accesso</button>
                </>
              )}
              <p className="mvadmin-secure"><span aria-hidden="true">✦</span> Accesso riservato agli utenti autorizzati dalla società</p>
            </div>
          </div>
        </section>
      )}

      <footer className="mvadmin-footer">
        <div className="mvadmin-container mvadmin-footer-inner">
          <span>© MOLINARI VOLLEY NAPOLI · AREA RISERVATA</span>
          <span>Gestione sicura tramite Supabase Auth</span>
        </div>
      </footer>
    </main>
  );
}
