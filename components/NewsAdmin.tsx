"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { formatFileSize, prepareNewsCover, validateNewsPdf } from "../lib/newsMedia";
import {
  enrollGalleryMfa, forgetGallerySession, galleryConfigured, gallerySessionHasMfa,
  getAuthorizedGallerySession, getGalleryMfaFactors, loginGallery, rememberGallerySession,
  verifyGalleryMfa, type GalleryMfaEnrollment, type GallerySession, type GalleryMfaFactor,
} from "../lib/gallery";
import { officialRelease } from "../data/news";
import {
  deleteNewsPost, downloadNewsDraftCover, listNewsPosts, removeNewsFile, saveNewsPost,
  setNewsAssets, uploadNewsFile, type NewsInput, type NewsRecord,
} from "../lib/news";
import { galleryBasePath } from "../lib/gallery";

const adminCSS = String.raw`
.mv-editor { background:#f3f7ff; min-height:70vh; padding:68px 0 100px; color:#152b51; }
.mv-editor-wrap { width:min(1120px,calc(100% - 38px)); margin:auto; }
.mv-editor h1 { font:900 clamp(55px,7vw,85px)/.95 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; margin:0 0 17px; }
.mv-editor h1 span { color:#2456a6; }
.mv-editor-sub { color:#657690; line-height:1.75; max-width:790px; margin:0 0 28px; }
.mv-editor-panel { background:#fff; border:1px solid #b7c9df; border-radius:12px; padding:clamp(22px,4vw,36px); margin:22px 0; }
.mv-editor-panel h2 { font:900 32px/1 "Barlow Condensed",Impact,sans-serif; margin:0 0 22px; }
.mv-editor-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:17px; }
.mv-editor-field { display:flex; flex-direction:column; gap:7px; color:#24426a; font-size:12px; font-weight:800; }
.mv-editor-field input, .mv-editor-field select, .mv-editor-field textarea { background:#fff; border:1px solid #aebfd7; border-radius:6px; padding:12px 13px; font:500 14px/1.5 "DM Sans",sans-serif; color:#152b51; width:100%; min-width:0; }
.mv-editor-field textarea { min-height:170px; resize:vertical; }
.mv-editor-wide { grid-column:1/-1; }
.mv-editor-controls { display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin-top:21px; }
.mv-editor-btn { border:0; border-radius:7px; background:#2456a6; color:#fff; cursor:pointer; padding:12px 17px; font-weight:800; font-size:12px; min-height:45px; }
.mv-editor-btn:hover { background:#14397c; }
.mv-editor-btn:disabled { opacity:.55; cursor:not-allowed; }
.mv-editor-btn.secondary { background:#e9f1fc; color:#173d79; border:1px solid #bfd2ed; }
.mv-editor-btn.danger { background:#fff0f4; color:#962846; border:1px solid #f1bed0; }
.mv-editor-status { background:#e8f1ff; border:1px solid #cadcf2; color:#204676; padding:13px 15px; border-radius:7px; font-size:13px; margin:16px 0; }
.mv-editor-check { display:flex; align-items:flex-start; gap:10px; font-size:12px; line-height:1.7; color:#425673; }
.mv-editor-check input { flex:none; margin-top:4px; }
.mv-editor-list { display:grid; gap:12px; }
.mv-editor-item { display:flex; justify-content:space-between; align-items:center; gap:17px; flex-wrap:wrap; padding:17px; border:1px solid #d2dfef; border-radius:8px; }
.mv-editor-item h3 { margin:5px 0 7px; font:900 24px/1.1 "Barlow Condensed",Impact,sans-serif; }
.mv-editor-item p { font-size:12px; color:#677992; margin:0; }
.mv-editor-tag { font-size:10px; font-weight:900; letter-spacing:.12em; color:#2456a6; }
.mv-editor-tag.draft { color:#9a6172; }
.mv-editor-help { margin-top:18px; font-size:12px; line-height:1.8; color:#62718b; }
.mv-editor-filehint { display:block; font-size:12px; line-height:1.6; font-weight:500; color:#647893; }
.mv-editor-coverStatus { display:flex; gap:9px; align-items:flex-start; border-radius:7px; padding:12px 14px; font-size:13px; font-weight:700; line-height:1.65; }
.mv-editor-coverStatus.progress { background:#e9f1fc; color:#214c8e; border:1px solid #b9d1ee; }
.mv-editor-coverStatus.ready { background:#e8f7ed; color:#155f35; border:1px solid #a6dac0; }
.mv-editor-coverStatus.error { background:#fff0f2; color:#962846; border:1px solid #e7afbc; }
.mv-editor-coverStatus strong { display:block; overflow-wrap:anywhere; }

.mv-editor-mediaPreview { border:1px dashed #9bb6d7; border-radius:9px; background:#f7faff; padding:16px; }
.mv-editor-mediaPreview img { width:min(100%,520px); height:auto; aspect-ratio:16/9; object-fit:cover; border-radius:6px; border:1px solid #c1d0e4; display:block; }
.mv-editor-mediaPreview p { font-size:12px; color:#526986; line-height:1.7; margin:9px 0 0; }
.mv-editor-cropNotice { margin-top:12px; padding:10px 12px; border-left:3px solid #f45198; background:#fff0f8; font-size:12px; line-height:1.6; color:#742d52; }
.mv-editor-filechip { display:block; background:#e9f1fb; color:#2456a6; font-size:12px; border-radius:6px; padding:10px 12px; font-weight:700; margin-top:8px; }
.mv-editor-formNotice { display:block; width:100%; padding:14px 16px; border-radius:8px; border:1px solid #b8cdea; background:#e9f1fb; color:#214b80; font-size:13px; font-weight:750; line-height:1.75; overflow-wrap:anywhere; }
.mv-editor-formNotice.error { background:#fff0f2; border-color:#e4aeba; color:#8d2641; }
.mv-editor-formNotice.success { background:#e8f7ed; border-color:#a6dac0; color:#155f35; }
.mv-editor-check.mv-editor-cropConfirm { margin-top:12px; color:#173d79; font-weight:700; }
.mv-editor-check input { width:auto; }

.mv-editor a { color:#2456a6; text-decoration:underline; text-underline-offset:3px; }
@media(max-width:700px) { .mv-editor-grid { grid-template-columns:1fr; } .mv-editor-wide { grid-column:auto; } }
`;

type Draft = { title: string; summary: string; category: string; date: string; body: string };
const blank: Draft = { title: "", summary: "", category: "COMUNICATO", date: "", body: "" };
function newSlug(title: string): string {
  const clean = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
  return (clean || "comunicato") + "-" + crypto.randomUUID().slice(0, 8);
}

export default function NewsAdmin() {
  const [session, setSession] = useState<GallerySession | null>(null);
  const [stage, setStage] = useState<"login" | "mfa" | "enroll" | "ready">("login");
  const [mfaFactors, setMfaFactors] = useState<GalleryMfaFactor[]>([]);
  const [enrollment, setEnrollment] = useState<GalleryMfaEnrollment | null>(null);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [posts, setPosts] = useState<NewsRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [archiveFilter, setArchiveFilter] = useState<"all" | "drafts" | "published">("all");
  const [draft, setDraft] = useState<Draft>(blank);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [existingCover, setExistingCover] = useState("");
  const [existingCoverLoading, setExistingCoverLoading] = useState(false);
  const [existingCoverError, setExistingCoverError] = useState("");
  const [coverDetails, setCoverDetails] = useState("");
  const [coverCropped, setCoverCropped] = useState(false);
  const [cropAccepted, setCropAccepted] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState("");
  const [coverFilename, setCoverFilename] = useState("");
  const [pdfDetails, setPdfDetails] = useState("");
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [formNoticeKind, setFormNoticeKind] = useState<"info" | "error" | "success">("info");

  useEffect(() => {
    if (!imageFile) { setCoverPreview(""); return; }
    const url = URL.createObjectURL(imageFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setExistingCover("");
    setExistingCoverError("");
    setExistingCoverLoading(false);

    if (!selectedId || !session) return;
    const post = posts.find(item => item.id === selectedId);
    if (!post?.image_path) return;
    const path = post.image_path;

    if (path.startsWith("/") || /^https?:\/\//i.test(path)) {
      setExistingCover(path);
      return;
    }

    setExistingCoverLoading(true);
    downloadNewsDraftCover(path, session)
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setExistingCover(objectUrl);
      })
      .catch(error => {
        if (active) setExistingCoverError(error instanceof Error ? error.message : "Impossibile recuperare la copertina.");
      })
      .finally(() => { if (active) setExistingCoverLoading(false); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedId, posts, session]);

  async function chooseCover(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    setImageFile(null); setCoverDetails(""); setCoverCropped(false); setCropAccepted(false);
    setCoverError("");
    setCoverFilename(file?.name ?? "");
    setMessage("");
    if (!file) return;
    setCoverBusy(true);
    try {
      const result = await prepareNewsCover(file);
      setImageFile(result.file);
      setCoverCropped(result.cropped);
      setCropAccepted(!result.cropped);
      setCoverDetails(
        result.originalWidth + " × " + result.originalHeight + " px originali → " +
        result.outputWidth + " × " + result.outputHeight + " px WebP (" + formatFileSize(result.file.size) + ")."
      );
    } catch (error) {
      input.value = "";
      setCoverError(error instanceof Error ? error.message : "Impossibile elaborare la copertina.");
    } finally {
      setCoverBusy(false);
    }
  }

  function choosePdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setPdfFile(null); setPdfDetails(""); setMessage("");
    if (!file) return;
    try {
      validateNewsPdf(file);
      setPdfFile(file); setPdfDetails(file.name + " (" + formatFileSize(file.size) + ")");
    } catch (error) {
      event.target.value = "";
      setMessage(error instanceof Error ? error.message : "Allegato PDF non valido.");
    }
  }

  async function reload(s: GallerySession) {
    setPosts(await listNewsPosts(s));
  }

  useEffect(() => {
    let active = true;
    getAuthorizedGallerySession().then(async saved => {
      if (!active || !saved) return;
      if (!gallerySessionHasMfa(saved)) return;
      setSession(saved);
      setStage("ready");
      try { await reload(saved); } catch { if (active) setMessage("Verifica che supabase/news.sql sia stato eseguito nel progetto."); }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const current = await loginGallery(email.trim(), password);
      const factors = await getGalleryMfaFactors(current.access_token);
      setSession(current); setMfaFactors(factors); setPassword("");
      if (!factors.length) {
        setStage("enroll");
        setMessage("Configura l'app Authenticator per abilitare la redazione.");
      } else if (gallerySessionHasMfa(current)) {
        rememberGallerySession(current);
        setStage("ready"); await reload(current);
      } else {
        setStage("mfa");
        setMessage("Inserisci il codice temporaneo dell'app Authenticator.");
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Accesso non riuscito."); }
    finally { setBusy(false); }
  }

  async function verifyMfa(event: FormEvent) {
    event.preventDefault();
    if (!session) return;
    setBusy(true); setMessage("");
    try {
      const factorId = stage === "enroll" ? enrollment?.id : mfaFactors[0]?.id;
      if (!factorId) throw new Error("Configura o seleziona il fattore MFA.");
      const verified = await verifyGalleryMfa(session, factorId, code);
      setSession(verified); rememberGallerySession(verified);
      setStage("ready"); setCode(""); setEnrollment(null);
      await reload(verified);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Codice non valido."); }
    finally { setBusy(false); }
  }

  async function enroll() {
    if (!session) return;
    setBusy(true); setMessage("");
    try {
      const result = await enrollGalleryMfa(session);
      setEnrollment(result);
      setMessage("Salva il codice nell'app Authenticator e inserisci il PIN di verifica.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Configurazione MFA non riuscita."); }
    finally { setBusy(false); }
  }

  function edit(post: NewsRecord) {
    setSelectedId(post.id);
    setDraft({ title: post.title, summary: post.summary, category: post.category, date: post.published_at ?? "", body: post.body });
    setImageFile(null); setPdfFile(null); setCoverDetails(""); setPdfDetails("");
    setCoverError(""); setCoverFilename("");
    setCoverCropped(false); setCropAccepted(false); setExistingCover("");
    setExistingCoverError(""); setExistingCoverLoading(false);
    // La foto privata viene ricaricata dal useEffect con JWT MFA e URL locale.
    // Non basta passare il percorso Storage direttamente a un tag <img>.
    setRightsConfirmed(false);
    setMessage("Modifica il comunicato e salva. Gli eventuali nuovi allegati sostituiranno i precedenti.");
    document.getElementById("mv-editor-form")?.scrollIntoView({ behavior: "smooth" });
  }
  function reset() {
    setSelectedId(""); setDraft(blank); setImageFile(null); setPdfFile(null);
    setCoverDetails(""); setPdfDetails(""); setExistingCover("");
    setExistingCoverError(""); setExistingCoverLoading(false);
    setCoverError(""); setCoverFilename("");
    setFormNotice(""); setFormNoticeKind("info");
    setCoverCropped(false); setCropAccepted(false); setCoverBusy(false);
    setRightsConfirmed(false);
    const fileInputs = document.querySelectorAll<HTMLInputElement>(".mv-editor input[type=file]");
    fileInputs.forEach(input => { input.value = ""; });
  }
  function importProvidedRelease() {
    setSelectedId("");
    setDraft({
      title: officialRelease.title, summary: officialRelease.excerpt,
      category: officialRelease.category, date: officialRelease.date,
      body: officialRelease.body,
    });
    setImageFile(null); setPdfFile(null); setCoverDetails(""); setPdfDetails("");
    setCoverError(""); setCoverFilename("");
    setExistingCover(""); setExistingCoverError(""); setExistingCoverLoading(false);
    setCoverCropped(false); setCropAccepted(false);
    setRightsConfirmed(false);
    setMessage("Testo del comunicato del 4 dicembre precaricato. Aggiungi la fotografia e autorizza la pubblicazione prima di salvarlo.");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // L'azione dipende ESCLUSIVAMENTE dal pulsante cliccato: nessuna spunta ambigua.
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const publish = submitter?.value === "publish";
    setFormNotice("");
    setFormNoticeKind("info");
    const fail = (why: string, fieldId?: string) => {
      setFormNotice(why);
      setFormNoticeKind("error");
      if (fieldId) document.getElementById(fieldId)?.focus();
    };

    if (!session) { fail("Sessione scaduta: effettua nuovamente l'accesso alla redazione."); return; }
    if (busy) return;

    // Le bozze possono essere INCOMPLETE. Soltanto la pubblicazione
    // richiede titolo, riassunto, testo, data e conferma delle autorizzazioni.
    if (publish) {
      if (draft.title.trim().length < 5) { fail("Per pubblicare, inserisci un titolo di almeno 5 caratteri.", "mv-news-edit-title"); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date) || Number.isNaN(Date.parse(draft.date))) {
        fail("Per pubblicare, seleziona la data del comunicato.", "mv-news-edit-date"); return;
      }
      if (draft.summary.trim().length < 10) { fail("Per pubblicare, inserisci un riassunto di almeno 10 caratteri.", "mv-news-edit-summary"); return; }
      if (draft.body.trim().length < 20) { fail("Per pubblicare, inserisci il testo completo (almeno 20 caratteri).", "mv-news-edit-body"); return; }
      if (!rightsConfirmed) { fail("Per pubblicare, conferma le autorizzazioni relative ai contenuti e alle immagini."); return; }
    } else {
      if (![draft.title, draft.summary, draft.body].some(value => value.trim()) && !imageFile && !pdfFile && !selectedId) {
        fail("Per creare una bozza, inserisci almeno un titolo, una frase oppure seleziona un allegato.");
        return;
      }
      const current = posts.find(post => post.id === selectedId);
      if (current?.published && !window.confirm("Questo comunicato è già pubblico. Salvarlo come bozza lo ritirerà dal sito. Vuoi continuare?")) return;
    }
    if (coverBusy) { fail("L'elaborazione della copertina non è ancora conclusa."); return; }
    if (coverError) { fail("La copertina non è stata accettata: seleziona una foto valida oppure lascia il campo vuoto."); return; }
    if (coverCropped && !cropAccepted) { fail("Conferma l'anteprima del ritaglio 16:9 prima di salvare."); return; }

    setBusy(true);
    setFormNotice(publish ? "Preparazione del comunicato da pubblicare…" : "Salvataggio della bozza privata…");
    setFormNoticeKind("info");
    try {
      const existing = posts.find(post => post.id === selectedId);
      const input: NewsInput = {
        slug: existing?.slug ?? newSlug(draft.title), title: draft.title.trim(),
        summary: draft.summary.trim(), body: draft.body.trim(), category: draft.category.trim(),
        published_at: draft.date || null, published: false,
      };
      // Prima rende il contenuto privato, poi carica gli allegati e infine, se richiesto, lo pubblica.
      const saved = await saveNewsPost(input, session, selectedId || undefined);
      const media: { image_path?: string; attachment_path?: string } = {};
      if (imageFile) {
        setFormNotice("Caricamento della copertina su Supabase…");
        media.image_path = await uploadNewsFile(imageFile, saved.id, session);
      }
      if (pdfFile) {
        setFormNotice("Caricamento del PDF su Supabase…");
        media.attachment_path = await uploadNewsFile(pdfFile, saved.id, session);
      }
      if (Object.keys(media).length) await setNewsAssets(saved.id, media, session);
      if (publish) {
        setFormNotice("Pubblicazione del comunicato…");
        await saveNewsPost({ ...input, published: true }, session, saved.id);
      }
      if (existing?.image_path && media.image_path && existing.image_path !== media.image_path) {
        await removeNewsFile(existing.image_path, session).catch(() => {});
      }
      if (existing?.attachment_path && media.attachment_path && existing.attachment_path !== media.attachment_path) {
        await removeNewsFile(existing.attachment_path, session).catch(() => {});
      }
      await reload(session);
      reset();
      if (!publish) setArchiveFilter("drafts");
      setFormNotice(publish
        ? "Comunicato pubblicato correttamente! È visibile nell'archivio News."
        : "Bozza privata salvata! La trovi nella sezione «Bozze» qui sotto, dove puoi modificarla e pubblicarla in seguito.");
      setFormNoticeKind("success");
    } catch (error) {
      const details = error instanceof Error ? error.message : "Errore sconosciuto.";
      setFormNotice("Operazione non completata: " + details + ". Se un allegato non è stato caricato, verifica l'archivio prima di riprovare.");
      setFormNoticeKind("error");
    } finally { setBusy(false); }
  }

  async function remove(post: NewsRecord) {
    if (!session || !window.confirm("Eliminare DEFINITIVAMENTE il comunicato «" + post.title + "» e i relativi allegati?")) return;
    setBusy(true); setMessage("");
    try { await deleteNewsPost(post, session); await reload(session); if (selectedId === post.id) reset(); setMessage("Comunicato eliminato."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Eliminazione non riuscita."); }
    finally { setBusy(false); }
  }

  function logout() {
    forgetGallerySession(); setSession(null); setStage("login");
    setPosts([]); setEmail(""); setPassword(""); setCode(""); setMessage(""); reset();
  }

  return (
    <main className="mv-editor" id="inizio">
      <style dangerouslySetInnerHTML={{ __html: adminCSS }} />
      <div className="mv-editor-wrap">
        <p className="mv-editor-tag">AREA RISERVATA / COMUNICATI STAMPA</p>
        <h1>REDAZIONE<br/><span>MOLINARI.</span></h1>
        <p className="mv-editor-sub">Crea, modifica e pubblica i comunicati ufficiali. Il pubblico non può inserire contenuti. La protezione è gestita da autenticazione Supabase, verifica in due fattori e policy RLS.</p>
        {!galleryConfigured ? <div className="mv-editor-panel">Configura Supabase prima di attivare la redazione. Consulta <code>docs/CONFIGURARE_NEWS.md</code>.</div> : null}
        {message ? <p className="mv-editor-status" role="status">{message}</p> : null}
        {galleryConfigured && stage === "login" ? (
          <section className="mv-editor-panel" style={{ maxWidth: 570 }}>
            <h2>ACCESSO REDAZIONE</h2>
            <form onSubmit={login} className="mv-editor-grid">
              <label className="mv-editor-field mv-editor-wide">Email amministratore<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
              <label className="mv-editor-field mv-editor-wide">Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
              <button className="mv-editor-btn" disabled={busy}>Accedi</button>
            </form>
            <p className="mv-editor-help">Usa un account autorizzato nel registro <code>gallery_admins</code>. Nessuna iscrizione pubblica.</p>
          </section>
        ) : null}
        {stage === "enroll" && session ? (
          <section className="mv-editor-panel" style={{ maxWidth: 620 }}>
            <h2>ATTIVA AUTHENTICATOR</h2>
            {!enrollment ? <button className="mv-editor-btn" type="button" disabled={busy} onClick={enroll}>Configura autenticazione a due fattori</button> : (
              <>
                <p className="mv-editor-help">Aggiungi il fattore nell'app Authenticator utilizzando questo codice segreto. Non condividerlo.</p>
                <code style={{ overflowWrap: "anywhere", display: "block", marginBottom: 17 }}>{enrollment.totp.secret}</code>
                <form onSubmit={verifyMfa} className="mv-editor-grid">
                  <label className="mv-editor-field mv-editor-wide">Codice a 6 cifre<input required pattern="[0-9]{6}" inputMode="numeric" value={code} onChange={event => setCode(event.target.value)} /></label>
                  <button className="mv-editor-btn" disabled={busy}>Attiva e accedi</button>
                </form>
              </>
            )}
          </section>
        ) : null}
        {stage === "mfa" && session ? (
          <section className="mv-editor-panel" style={{ maxWidth: 550 }}>
            <h2>VERIFICA IN DUE FATTORI</h2>
            <form onSubmit={verifyMfa} className="mv-editor-grid">
              <label className="mv-editor-field mv-editor-wide">Codice Authenticator<input required pattern="[0-9]{6}" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={event => setCode(event.target.value)} /></label>
              <button className="mv-editor-btn" disabled={busy}>Verifica</button>
            </form>
          </section>
        ) : null}
        {galleryConfigured && stage === "ready" && session ? (
          <>
            <div className="mv-editor-controls">
              <button type="button" className="mv-editor-btn secondary" onClick={reset}>Nuovo comunicato</button>
              <button type="button" className="mv-editor-btn secondary" onClick={importProvidedRelease}>Precompila comunicato Dakaj</button>
              <a href={galleryBasePath + "/news/"}>Visualizza archivio ↗</a>
              <button type="button" className="mv-editor-btn danger" onClick={logout}>Esci</button>
            </div>
            <section id="mv-editor-form" className="mv-editor-panel">
              <h2>{selectedId ? "MODIFICA COMUNICATO" : "NUOVO COMUNICATO"}</h2>
              <form className="mv-editor-grid" noValidate onSubmit={save}>
                <label className="mv-editor-field mv-editor-wide">Titolo<input id="mv-news-edit-title" maxLength={180} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
                <label className="mv-editor-field">Data del comunicato<input id="mv-news-edit-date" type="date" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></label>
                <label className="mv-editor-field">Categoria<select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}><option>SERIE B2</option><option>SETTORE GIOVANILE</option><option>SOCIETÀ</option><option>COMUNICATO</option><option>EVENTI</option><option>SPONSOR</option></select></label>
                <label className="mv-editor-field mv-editor-wide">Riassunto / anteprima<textarea id="mv-news-edit-summary" maxLength={700} value={draft.summary} onChange={e => setDraft({ ...draft, summary: e.target.value })} style={{ minHeight: 95 }} /></label>
                <label className="mv-editor-field mv-editor-wide">Testo integrale<textarea id="mv-news-edit-body" minLength={20} maxLength={20000} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} style={{ minHeight: 280 }} placeholder="Separa i paragrafi con una riga vuota." /></label>
                <label className="mv-editor-field mv-editor-wide">
                  Copertina del comunicato
                  <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={chooseCover} disabled={busy || coverBusy} aria-describedby="mv-editor-coverGuide mv-editor-coverFeedback" />
                  <span className="mv-editor-filehint" id="mv-editor-coverGuide">JPG/JPEG, PNG o WebP · massimo 20 MB originale · consigliato 1600 × 900 px (16:9), minimo effettivo 960 × 540 px. Ritaglio centrale e conversione WebP automatica, massimo 2 MB.</span>
                </label>
                <div id="mv-editor-coverFeedback" className="mv-editor-wide" aria-live="polite">
                  {coverBusy ? (
                    <div className="mv-editor-coverStatus progress" role="status">⏳ Elaborazione di {coverFilename}… Preparazione dell'anteprima 16:9.</div>
                  ) : coverError ? (
                    <div className="mv-editor-coverStatus error" role="alert">
                      <span aria-hidden="true">⚠</span>
                      <span><strong>Copertina non accettata: {coverFilename}</strong>{coverError} Seleziona un'altra immagine.</span>
                    </div>
                  ) : imageFile ? (
                    <div className="mv-editor-coverStatus ready" role="status">
                      <span aria-hidden="true">✓</span>
                      <span><strong>Copertina pronta: {coverFilename}</strong>Anteprima generata correttamente. Per caricarla su Supabase premi «Salva bozza» o «Pubblica comunicato» dopo aver compilato i campi richiesti.</span>
                    </div>
                  ) : (
                    <span className="mv-editor-filehint">Scegli una foto per vedere qui subito il risultato o un eventuale errore. La selezione non invia ancora il file a Supabase.</span>
                  )}
                </div>
                <div className="mv-editor-mediaPreview mv-editor-wide" aria-live="polite">
                  {coverBusy ? <p>Ottimizzazione della copertina…</p> : existingCoverLoading && !coverPreview ? <p role="status">Recupero della copertina salvata da Supabase…</p> : coverPreview || existingCover ? (
                    <img src={coverPreview || existingCover} alt="Anteprima della copertina 16:9 che apparirà sul sito" />
                  ) : <p>La copertina comparirà qui in formato 16:9. La fotografia è facoltativa.</p>}
                  {existingCoverError && !coverPreview ? <p role="alert" style={{ color: "#962846", fontWeight: 700 }}>Non riesco a recuperare la copertina salvata: {existingCoverError}. La fotografia resta nel database, puoi riprovare riaprendo la bozza.</p> : null}
                  {coverDetails ? <p>{coverDetails}</p> : selectedId && existingCover ? <p>Copertina già salvata nella bozza: scegli un file solo se desideri sostituirla.</p> : null}
                  {coverCropped ? (
                    <div className="mv-editor-cropNotice">
                      La fotografia originale non era in formato 16:9. Il sistema ha ritagliato il centro.
                      <label className="mv-editor-check mv-editor-cropConfirm">
                        <input type="checkbox" checked={cropAccepted} onChange={event => setCropAccepted(event.target.checked)} />
                        Ho controllato l'anteprima e approvo il ritaglio.
                      </label>
                    </div>
                  ) : null}
                </div>
                <label className="mv-editor-field mv-editor-wide">
                  Allegato del comunicato (PDF facoltativo)
                  <input type="file" accept="application/pdf,.pdf" required={false} onChange={choosePdf} disabled={busy} />
                  <span className="mv-editor-filehint">Massimo 25 MB. Il PDF è conservato in uno spazio privato e reso accessibile soltanto quando il comunicato è pubblicato.</span>
                  {pdfDetails ? <span className="mv-editor-filechip">{pdfDetails}</span> : null}
                  {selectedId && posts.find(post => post.id === selectedId)?.attachment_path && !pdfFile ? <span className="mv-editor-filehint">PDF già associato al comunicato. Seleziona un nuovo file solo per sostituirlo.</span> : null}
                </label>
                <p className="mv-editor-filehint mv-editor-wide">Puoi salvare una bozza anche con campi ancora da completare. Solo «Pubblica comunicato» rende il contenuto visibile al pubblico.</p>
                <label className="mv-editor-check mv-editor-wide"><input type="checkbox" checked={rightsConfirmed} onChange={e => setRightsConfirmed(e.target.checked)} /> Confermo di avere il permesso di pubblicare testi, fotografie, video e dati personali interessati, comprese le autorizzazioni per i minori quando necessarie.</label>
                <div className="mv-editor-controls mv-editor-wide">
                  <button type="submit" name="intent" value="draft" className="mv-editor-btn secondary" disabled={busy || coverBusy}>{busy || coverBusy ? "Elaborazione…" : selectedId && posts.some(post => post.id === selectedId && post.published) ? "Ritira e salva bozza" : "Salva bozza"}</button>
                  <button type="submit" name="intent" value="publish" className="mv-editor-btn" disabled={busy || coverBusy}>{busy || coverBusy ? "Elaborazione…" : "Pubblica comunicato"}</button>
                  <button type="button" className="mv-editor-btn secondary" onClick={reset} disabled={busy}>Annulla</button>
                </div>
                {formNotice ? (
                  <div className={"mv-editor-formNotice " + formNoticeKind + " mv-editor-wide"} role={formNoticeKind === "error" ? "alert" : "status"} aria-live="polite">
                    {formNotice}
                  </div>
                ) : null}
              </form>
              <p className="mv-editor-help">Gli allegati sono conservati in un bucket privato. Gli utenti del sito possono ottenere collegamenti temporanei ai file soltanto quando il comunicato è pubblicato.</p>
            </section>
            <section className="mv-editor-panel">
              <h2>ARCHIVIO REDAZIONALE ({posts.length})</h2>
              <div className="mv-editor-controls" role="group" aria-label="Filtra comunicati per stato" style={{ marginBottom: 16 }}>
                <button type="button" className={"mv-editor-btn " + (archiveFilter === "all" ? "" : "secondary")} onClick={() => setArchiveFilter("all")}>Tutti ({posts.length})</button>
                <button type="button" className={"mv-editor-btn " + (archiveFilter === "drafts" ? "" : "secondary")} onClick={() => setArchiveFilter("drafts")}>Bozze ({posts.filter(post => !post.published).length})</button>
                <button type="button" className={"mv-editor-btn " + (archiveFilter === "published" ? "" : "secondary")} onClick={() => setArchiveFilter("published")}>Pubblicati ({posts.filter(post => post.published).length})</button>
              </div>
              <div className="mv-editor-list">
                {posts.filter(post => archiveFilter === "all" || (archiveFilter === "drafts" ? !post.published : post.published)).length
                  ? posts.filter(post => archiveFilter === "all" || (archiveFilter === "drafts" ? !post.published : post.published)).map(post => (
                  <article key={post.id} className="mv-editor-item">
                    <div><span className={"mv-editor-tag" + (post.published ? "" : " draft")}>{post.published ? "PUBBLICATO" : "BOZZA PRIVATA"} · {post.published_at ?? "Data da definire"}</span><h3>{post.title || "Senza titolo"}</h3><p>{post.category}</p></div>
                    <div className="mv-editor-controls"><button type="button" className="mv-editor-btn secondary" onClick={() => edit(post)}>Modifica</button><button type="button" className="mv-editor-btn danger" disabled={busy} onClick={() => remove(post)}>Elimina</button></div>
                  </article>
                )) : <p className="mv-editor-help">Nessun comunicato in questa sezione. Usa «Salva bozza» per crearne uno o scegli un altro filtro.</p>}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
