"use client";

import { useEffect, useState } from "react";
import { offlineNews, newsDate, type NewsItem } from "../data/news";
import { asNewsItem, listNewsPosts, newsConfigured, signedNewsFile } from "../lib/news";
import { galleryBasePath } from "../lib/gallery";
import { NEWS_PDF_MAX_BYTES } from "../lib/newsMedia";

// Stili isolati, compatibili con l'export statico e con la configurazione CSS attuale.
const newsCSS = String.raw`
.mv-news-section { padding: clamp(72px, 8vw, 110px) 0; background:#f6f9ff; color:#162c50; scroll-margin-top:94px; }
.mv-news-wrap { width:min(1180px,calc(100% - 52px)); margin-inline:auto; }
.mv-news-index { color:#2456a6; font-size:11px; font-weight:900; letter-spacing:.18em; margin:0 0 20px; }
.mv-news-header { display:flex; justify-content:space-between; align-items:end; flex-wrap:wrap; gap:30px; margin-bottom:33px; }
.mv-news-title { font:900 clamp(57px,6.2vw,91px)/.93 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; margin:0; }
.mv-news-title span { color:#2456a6; }
.mv-news-lead { color:#5f708b; font-size:14px; line-height:1.75; max-width:365px; margin:0; }
.mv-news-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:17px; }
.mv-news-card { background:#fff; border:1px solid #b7c9df; border-radius:12px; box-shadow:0 8px 26px #102e5612; min-width:0; overflow:hidden; transition:transform .22s ease, box-shadow .22s ease,border-color .22s ease; }
.mv-news-card:hover { transform:translateY(-4px); box-shadow:0 18px 34px #102e5624; border-color:#7297c1; }
.mv-news-card > a { display:flex; flex-direction:column; height:100%; min-height:355px; color:inherit; text-decoration:none; }
.mv-news-card > a:focus-visible { outline:3px solid #f45198; outline-offset:-4px; }
.mv-news-cover { aspect-ratio:16/9; position:relative; overflow:hidden; display:grid; place-items:center; background:radial-gradient(circle at 75% 25%,#366dba,#132e6a 74%); color:#ffffff38; }
.mv-news-cover img { width:100%; height:100%; position:absolute; inset:0; object-fit:cover; }
.mv-news-cover strong { font:900 57px/1 "Barlow Condensed",Impact,sans-serif; letter-spacing:.1em; }
.mv-news-cover::after { content:""; position:absolute; left:0; bottom:0; width:38%; height:5px; background:#ff78b7; }
.mv-news-coverError { position:absolute; bottom:16px; left:14px; right:14px; z-index:1; text-align:center; font-size:11px; font-weight:800; line-height:1.55; color:#fff; background:#0c275fdd; border:1px solid #ffffff55; padding:9px; border-radius:6px; }
.mv-news-body { padding:23px; display:flex; flex-direction:column; gap:11px; flex:1; }
.mv-news-meta { display:flex; flex-wrap:wrap; gap:8px 13px; align-items:center; color:#2c5eab; font-size:10px; font-weight:900; letter-spacing:.11em; }
.mv-news-meta time { color:#7789a2; }
.mv-news-card h3 { font:900 clamp(27px,2.4vw,36px)/1.02 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; margin:0; color:#102b58; }
.mv-news-excerpt { color:#617089; font-size:12px; line-height:1.8; margin:0 0 10px; }
.mv-news-open { border-top:1px solid #e4ecf7; padding-top:13px; margin-top:auto; display:flex; justify-content:space-between; gap:10px; color:#2456a6; font-size:11px; font-weight:900; letter-spacing:.1em; }
.mv-news-actions { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:17px; margin-top:28px; }
.mv-news-link { color:#2456a6; font-size:12px; font-weight:900; border-bottom:2px solid #ff78b7; padding-bottom:7px; text-decoration:none; }
.mv-news-empty { padding:35px; background:#fff; border:1px solid #b7c9df; border-radius:12px; color:#61718c; grid-column:1/-1; }
.mv-news-article { background:#fff; border:1px solid #b7c9df; border-radius:14px; overflow:hidden; box-shadow:0 8px 28px #102e5614; }
.mv-news-article .mv-news-cover { aspect-ratio:21/8; }
.mv-news-article-copy { padding:clamp(24px,5vw,58px); }
.mv-news-article h2 { margin:16px 0 20px; font:900 clamp(39px,5vw,68px)/1 "Barlow Condensed",Impact,sans-serif; color:#102b58; }
.mv-news-article-lead { font-size:16px; font-weight:600; color:#536b8e; line-height:1.8; }
.mv-news-paragraph { color:#334b69; line-height:1.9; font-size:14px; margin:22px 0; white-space:pre-wrap; }
.mv-news-subtitle { font:900 27px "Barlow Condensed",Impact,sans-serif; color:#173d82; margin:25px 0 5px; }
.mv-news-download { display:inline-flex; margin-top:22px; background:#2456a6; color:#fff; font-size:12px; font-weight:900; padding:13px 18px; border-radius:7px; }
.mv-news-loading { margin:0; padding:15px 0; color:#70819a; }
.mv-news-share { margin-top:34px; padding:24px; border:1px solid #c8d8ec; background:#f7faff; border-radius:12px; }
.mv-news-share h3 { margin:0 0 7px; color:#102b58; font:900 27px/1.1 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; }
.mv-news-share p { margin:0 0 15px; color:#62718b; font-size:12px; line-height:1.75; }
.mv-news-shareButtons { display:flex; flex-wrap:wrap; gap:9px; }
.mv-news-shareButton { display:inline-flex; align-items:center; justify-content:center; padding:11px 15px; min-height:42px; border:1px solid #aec5e1; border-radius:7px; background:#fff; font-size:12px; font-weight:800; color:#1e4d91; cursor:pointer; text-decoration:none; transition:background .2s,transform .2s; }
.mv-news-shareButton:hover { background:#e9f1fb; transform:translateY(-2px); }
.mv-news-shareButton.primary { background:#2456a6; border-color:#2456a6; color:#fff; }
.mv-news-shareButton.primary:hover { background:#163e83; }
.mv-news-shareButton:disabled { opacity:.55; cursor:progress; }
.mv-news-shareButton:focus-visible { outline:3px solid #f45198; outline-offset:3px; }
.mv-news-shareMessage { margin-top:14px !important; color:#1d527e !important; font-weight:700; }
.mv-news-pdfActions { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-top:22px; }
.mv-news-pdfActions .mv-news-download { margin-top:0; border:0; cursor:pointer; }
@media(prefers-reduced-motion:reduce) { .mv-news-shareButton { transition:none; } .mv-news-shareButton:hover { transform:none; } }
@media(max-width:980px) { .mv-news-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:700px) { .mv-news-wrap { width:calc(100% - 36px); } .mv-news-grid { grid-template-columns:1fr; } .mv-news-article .mv-news-cover { aspect-ratio:16/9; } }
@media(prefers-reduced-motion:reduce) { .mv-news-card { transition:none; } .mv-news-card:hover { transform:none; } }
`;

function NewsCover({ path, title, large = false }: { path: string; title: string; large?: boolean }) {
  const [src, setSrc] = useState("");
  const [coverError, setCoverError] = useState(false);
  useEffect(() => {
    let active = true;
    setSrc("");
    setCoverError(false);
    if (!path) return;
    signedNewsFile(path)
      .then(url => { if (active) setSrc(url); })
      .catch(() => { if (active) setCoverError(true); });
    return () => { active = false; };
  }, [path]);
  return (
    <div className={"mv-news-cover" + (large ? " mv-news-coverLarge" : "")}>
      <strong aria-hidden="true">MOLINARI</strong>
      {src && !coverError
        ? <img src={src} alt={title} loading={large ? "eager" : "lazy"} onError={() => setCoverError(true)} />
        : null}
      {coverError
        ? <span className="mv-news-coverError" role="status">Copertina non disponibile. Riprova ad aprire il comunicato.</span>
        : null}
    </div>
  );
}

function NewsCard({ item }: { item: NewsItem }) {
  return (
    <article className="mv-news-card">
      <a href={galleryBasePath + "/news/?slug=" + encodeURIComponent(item.slug)} aria-label={"Leggi il comunicato: " + item.title}>
        <NewsCover path={item.image_path} title={item.title} />
        <div className="mv-news-body">
          <div className="mv-news-meta"><span>{item.category}</span><time dateTime={item.date}>{newsDate(item.date)}</time></div>
          <h3>{item.title}</h3>
          <p className="mv-news-excerpt">{item.excerpt}</p>
          <span className="mv-news-open">LEGGI IL COMUNICATO <span aria-hidden="true">↗</span></span>
        </div>
      </a>
    </article>
  );
}


function NewsShare({ item }: { item: NewsItem }) {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPreparing, setPdfPreparing] = useState(false);

  useEffect(() => {
    const path = galleryBasePath + "/news/?slug=" + encodeURIComponent(item.slug);
    setUrl(new URL(path, window.location.origin).href);
  }, [item.slug]);

  useEffect(() => {
    let active = true;
    setPdfFile(null);
    setPdfPreparing(false);
    if (!item.pdf_path || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
      return;
    }
    // Prefetch: il file deve essere pronto PRIMA del click. La Web Share API richiede
    // attivazione utente; non si deve attendere una fetch prima di chiamare share().
    setPdfPreparing(true);
    signedNewsFile(item.pdf_path)
      .then(url => fetch(url))
      .then(async response => {
        if (!response.ok) throw new Error("Impossibile scaricare il PDF.");
        const blob = await response.blob();
        if (blob.size > NEWS_PDF_MAX_BYTES) throw new Error("Il PDF supera 25 MB.");
        return new File([blob], "comunicato-" + item.slug + ".pdf", { type: "application/pdf" });
      })
      .then(file => { if (active) setPdfFile(file); })
      .catch(() => { if (active) setPdfFile(null); })
      .finally(() => { if (active) setPdfPreparing(false); });
    return () => { active = false; };
  }, [item.pdf_path, item.slug]);

  const text = item.title + " | FacileRent Molinari Volley Napoli";
  const whatsappUrl = "https://wa.me/?text=" + encodeURIComponent(text + "\n" + url);
  const emailUrl = "mailto:?subject=" + encodeURIComponent(item.title) +
    "&body=" + encodeURIComponent("Ti segnalo questo comunicato stampa della Molinari Volley:\n\n" + url);

  async function copyArticleUrl() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copiato! Puoi inviarlo in qualsiasi chat.");
    } catch {
      window.prompt("Copia questo link:", url);
      setMessage("Seleziona e copia il collegamento per condividerlo.");
    }
  }

  async function shareLink() {
    if (!url) return;
    if (typeof navigator.share !== "function") {
      await copyArticleUrl();
      return;
    }
    try {
      await navigator.share({ title: item.title, text, url });
      setMessage("Condivisione completata.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      await copyArticleUrl();
    }
  }

  function shareActualPdf() {
    if (!item.pdf_path) return;
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
      setMessage("Questo dispositivo non permette di inviare direttamente i PDF. Apri il documento e allegalo manualmente a WhatsApp o email, oppure condividi il link dell'articolo.");
      return;
    }
    if (!pdfFile || pdfPreparing) {
      setMessage("Il PDF non e' pronto per la condivisione. Apri il documento e allegalo manualmente, oppure condividi il link dell'articolo.");
      return;
    }
    if (!navigator.canShare({ files: [pdfFile] })) {
      setMessage("Questa app non supporta l'invio di PDF. Apri il documento per allegarlo manualmente o condividi il link dell'articolo.");
      return;
    }
    setMessage("");
    // Chiamata SINCRONA da onClick: mantiene la user activation richiesta dal browser.
    navigator.share({ title: item.title, files: [pdfFile] })
      .then(() => setMessage("File PDF condiviso."))
      .catch(error => {
        if (error instanceof Error && error.name === "AbortError") return;
        setMessage("Condivisione del file non riuscita. Puoi usare il PDF allegato o inviare il link permanente.");
      });
  }

  return (
    <section className="mv-news-share" aria-label="Condividi questo comunicato stampa">
      <h3>Condividi il comunicato</h3>
      <p>Invia il link permanente a questa pagina. Il PDF allegato, se disponibile, può essere aperto separatamente.</p>
      <div className="mv-news-shareButtons">
        <a className="mv-news-shareButton primary" href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Condividi il comunicato su WhatsApp">WhatsApp ↗</a>
        <a className="mv-news-shareButton" href={emailUrl} aria-label="Condividi il comunicato per email">Email ↗</a>
        <button type="button" className="mv-news-shareButton" onClick={copyArticleUrl} disabled={!url}>Copia link</button>
        <button type="button" className="mv-news-shareButton" onClick={shareLink} disabled={!url}>Altre app ↗</button>
      </div>
      {item.pdf_path ? (
        <div className="mv-news-pdfActions">
          <button type="button" className="mv-news-shareButton" onClick={shareActualPdf} disabled={pdfPreparing}>
            {pdfPreparing ? "Preparazione PDF…" : "Condividi il PDF come file"}
          </button>
        </div>
      ) : null}
      {message ? <p className="mv-news-shareMessage" role="status">{message}</p> : null}
    </section>
  );
}

function NewsArticle({ item }: { item: NewsItem }) {
  const [pdfUrl, setPdfUrl] = useState("");
  useEffect(() => {
    let active = true;
    setPdfUrl("");
    if (item.pdf_path) signedNewsFile(item.pdf_path)
      .then(url => { if (active) setPdfUrl(url); })
      .catch(() => { if (active) setPdfUrl(""); });
    return () => { active = false; };
  }, [item.pdf_path]);
  return (
    <>
      <a className="mv-news-link" href={galleryBasePath + "/news/"}>← TUTTI I COMUNICATI</a>
      <article className="mv-news-article" style={{ marginTop: 26 }}>
        <NewsCover path={item.image_path} title={item.title} large />
        <div className="mv-news-article-copy">
          <div className="mv-news-meta"><span>{item.category}</span><time dateTime={item.date}>{newsDate(item.date)}</time></div>
          <h2>{item.title}</h2>
          <p className="mv-news-article-lead">{item.excerpt}</p>
          {item.body.split(/\n\s*\n/).map((part, index) =>
            part.length < 82 && !/[.!?»]$/.test(part)
              ? <h3 className="mv-news-subtitle" key={index}>{part}</h3>
              : <p className="mv-news-paragraph" key={index}>{part}</p>
          )}
          {pdfUrl ? (
            <div className="mv-news-pdfActions">
              <a className="mv-news-download" href={pdfUrl} target="_blank" rel="noopener noreferrer" aria-label="Apri il PDF del comunicato stampa">APRI IL PDF ALLEGATO ↗</a>
            </div>
          ) : null}
          <NewsShare item={item} />
        </div>
      </article>
    </>
  );
}

type Props = { limit?: number; index?: string; showYoutube?: boolean };
export default function NewsSection({ limit, index = "05" }: Props) {
  const [items, setItems] = useState<NewsItem[]>(newsConfigured ? [] : offlineNews);
  const [loading, setLoading] = useState(newsConfigured);
  const [error, setError] = useState("");
  const [slug, setSlug] = useState("");
  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get("slug") ?? "");
    if (!newsConfigured) return;
    let active = true;
    listNewsPosts().then(posts => {
      if (active) setItems(posts.map(asNewsItem));
    }).catch(() => {
      if (active) setError("Non è stato possibile recuperare i comunicati. Riprova più tardi.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const selected = slug ? items.find(item => item.slug === slug) : undefined;
  const visible = typeof limit === "number" ? items.slice(0, limit) : items;
  return (
    <section className="mv-news-section" id="news" aria-labelledby="mv-news-title">
      <style dangerouslySetInnerHTML={{ __html: newsCSS }} />
      <div className="mv-news-wrap">
        <p className="mv-news-index">{index} / NEWS E COMUNICATI</p>
        <div className="mv-news-header">
          <h1 className="mv-news-title" id="mv-news-title">LA VOCE<br /><span>DELLA MOLINARI.</span></h1>
          <p className="mv-news-lead">Comunicati ufficiali, partite e notizie dal mondo FacileRent Molinari Volley Napoli.</p>
        </div>
        {slug && selected ? <NewsArticle item={selected} /> : slug && !loading && !error ? (
          <div className="mv-news-empty">Il comunicato richiesto non è disponibile. <a className="mv-news-link" href={galleryBasePath + "/news/"}>Torna all'archivio</a></div>
        ) : null}
        {!slug ? (
          <>
            {loading ? <p className="mv-news-loading" role="status">Caricamento comunicati…</p> : null}
            {error ? <p className="mv-news-empty" role="alert">{error}</p> : null}
            <div className="mv-news-grid">
              {!loading && !error && !visible.length ? <p className="mv-news-empty">I comunicati saranno pubblicati qui dalla società.</p> : null}
              {visible.map(item => <NewsCard key={item.id} item={item} />)}
            </div>
            <div className="mv-news-actions">
              {typeof limit === "number" ? <a className="mv-news-link" href={galleryBasePath + "/news/"}>TUTTI I COMUNICATI ↗</a> : null}
              <a className="mv-news-link" href={galleryBasePath + "/admin/news/"}>ACCESSO REDAZIONE ↗</a>
            </div>
          </>
        ) : null}
        {slug && loading ? <p className="mv-news-loading" role="status">Caricamento articolo…</p> : null}
        {slug && error ? <p className="mv-news-empty" role="alert">{error}</p> : null}
      </div>
    </section>
  );
}
