"use client";

import { useEffect, useState } from "react";
import { offlineNews, newsDate, type NewsItem } from "../data/news";
import { asNewsItem, listNewsPosts, newsConfigured, signedNewsFile } from "../lib/news";
import { galleryBasePath } from "../lib/gallery";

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
@media(max-width:980px) { .mv-news-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:700px) { .mv-news-wrap { width:calc(100% - 36px); } .mv-news-grid { grid-template-columns:1fr; } .mv-news-article .mv-news-cover { aspect-ratio:16/9; } }
@media(prefers-reduced-motion:reduce) { .mv-news-card { transition:none; } .mv-news-card:hover { transform:none; } }
`;

function NewsCover({ path, title, large = false }: { path: string; title: string; large?: boolean }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    setSrc("");
    if (!path) return;
    signedNewsFile(path).then(url => { if (active) setSrc(url); }).catch(() => { if (active) setSrc(""); });
    return () => { active = false; };
  }, [path]);
  return (
    <div className={"mv-news-cover" + (large ? " mv-news-coverLarge" : "")}>
      <strong aria-hidden="true">MOLINARI</strong>
      {src ? <img src={src} alt={title} loading={large ? "eager" : "lazy"} onError={event => { event.currentTarget.style.display = "none"; }} /> : null}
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

function NewsArticle({ item }: { item: NewsItem }) {
  const [pdfUrl, setPdfUrl] = useState("");
  useEffect(() => {
    let active = true;
    setPdfUrl("");
    if (item.pdf_path) signedNewsFile(item.pdf_path).then(url => { if (active) setPdfUrl(url); }).catch(() => {});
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
          {pdfUrl ? <a className="mv-news-download" href={pdfUrl} target="_blank" rel="noopener noreferrer">SCARICA PDF ↗</a> : null}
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
