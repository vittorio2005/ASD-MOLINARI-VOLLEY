import { news, NEWS_ARE_PLACEHOLDERS } from "../data/news";
import { YOUTUBE_URL } from "../data/club";
// Stili isolati nel componente (prefisso mv-news-), come AboutSection: i .module.css non
// funzionano con la regola turbopack/tailwind di questo progetto.
const newsStyles = String.raw`
.mv-news-section { background: #fff; color: #182843; padding: clamp(72px, 8vw, 108px) 0; scroll-margin-top: 90px; }
.mv-news-inner { width: min(1180px, calc(100% - 52px)); margin: 0 auto; }
.mv-news-index { margin: 0 0 26px; color: #2456a6; font-size: 11px; font-weight: 800; letter-spacing: .21em; }
.mv-news-heading { display: flex; gap: 36px; justify-content: space-between; align-items: end; margin-bottom: 38px; }
.mv-news-title { margin: 0; font-family: "Barlow Condensed", Impact, sans-serif; text-transform: uppercase; font-weight: 900; line-height: .95; font-size: clamp(58px, 6.1vw, 92px); letter-spacing: -.018em; }
.mv-news-title span { color: #2456a6; }
.mv-news-intro { margin: 0 0 5px; max-width: 345px; line-height: 1.8; font-size: 14px; color: #64728a; }

.mv-news-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.mv-news-grid.mv-news-two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.mv-news-card { position: relative; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 26px 24px 24px; background: #fff; border: 1px solid #b7c9df; border-radius: 4px; box-shadow: 0 6px 20px rgba(8, 32, 72, .065); overflow: hidden; transition: transform .2s, box-shadow .2s, border-color .2s; }
.mv-news-card::before { content: ""; position: absolute; left: 0; top: 0; height: 4px; width: 38%; background: #ff78b7; }
.mv-news-card:hover { transform: translateY(-4px); border-color: #7297c1; box-shadow: 0 14px 30px rgba(16, 48, 95, .13); }
.mv-news-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 4px; font-size: 10px; font-weight: 800; letter-spacing: .14em; }
.mv-news-category { color: #f45198; }
.mv-news-date { color: #7587a1; }
.mv-news-cardTitle { margin: 0; font: 900 clamp(27px, 2.4vw, 33px)/1.04 "Barlow Condensed", Impact, sans-serif; text-transform: uppercase; color: #0c285d; }
.mv-news-excerpt { margin: 0; color: #64728a; font-size: 13px; line-height: 1.75; }

.mv-news-more { margin-top: auto; border-top: 1px solid #e5ecf6; padding-top: 14px; }
.mv-news-more summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer; list-style: none; color: #2456a6; font-size: 12px; font-weight: 800; }
.mv-news-more summary::-webkit-details-marker { display: none; }
.mv-news-more summary::after { content: "+"; font-size: 20px; line-height: 1; color: #f45198; transition: transform .2s; }
.mv-news-more[open] summary::after { transform: rotate(45deg); }
.mv-news-more summary:focus-visible { outline: 3px solid #ff78b7; outline-offset: 4px; }
.mv-news-body { display: grid; gap: 10px; padding-top: 14px; }
.mv-news-body p { margin: 0; color: #34445f; font-size: 13px; line-height: 1.8; }

.mv-news-allLink { display: inline-flex; align-items: center; gap: 20px; margin-top: 30px; padding: 8px 0; border-bottom: 2px solid #ff78b7; color: #2456a6; font-size: 13px; font-weight: 800; transition: gap .2s; }
.mv-news-allLink:hover { gap: 27px; }
.mv-news-disclaimer { color: #868092; font-size: 11px; line-height: 1.8; margin: 22px 0 0; }

.mv-news-youtube { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: clamp(18px, 3vw, 36px); margin-top: 56px; padding: clamp(24px, 3.4vw, 38px); background: radial-gradient(circle at 20% 20%, #2c60ae 0%, #174285 55%, #0c285d 100%); color: #fff; border-radius: 4px; }
.mv-news-play { display: grid; place-items: center; width: 74px; height: 74px; border-radius: 50%; background: #ff78b7; color: #0c285d; box-shadow: 0 0 0 8px rgba(255, 120, 183, .2); }
.mv-news-youtubeLabel { margin: 0 0 8px; color: #ffb4d8; font-size: 10px; font-weight: 800; letter-spacing: .2em; }
.mv-news-youtubeTitle { margin: 0 0 8px; font: 900 clamp(30px, 3.4vw, 44px)/1 "Barlow Condensed", Impact, sans-serif; text-transform: uppercase; }
.mv-news-youtubeText { margin: 0; max-width: 520px; color: #dce8ff; font-size: 13px; line-height: 1.75; }
.mv-news-youtubeButton { display: inline-flex; align-items: center; justify-content: space-between; gap: 22px; padding: 17px 20px; background: #ff78b7; color: #091d49; border-radius: 3px; font-size: 12px; font-weight: 800; white-space: nowrap; transition: transform .2s, background .2s; }
.mv-news-youtubeButton:hover { transform: translateY(-3px); background: #ffadd4; }

@media (max-width: 980px) {
  .mv-news-grid, .mv-news-grid.mv-news-two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .mv-news-heading { flex-direction: column; align-items: flex-start; gap: 18px; }
  .mv-news-grid, .mv-news-grid.mv-news-two { grid-template-columns: 1fr; }
  .mv-news-youtube { grid-template-columns: 1fr; justify-items: start; }
}
@media (prefers-reduced-motion: reduce) {
  .mv-news-card, .mv-news-allLink, .mv-news-youtubeButton, .mv-news-more summary::after { transition: none; }
}
`;

type Props = {
  /** Quante card mostrare (se omesso, tutte). Sulla home ne mostriamo 3. */
  limit?: number;
  /** Numero della sezione nel titolo, es. "05". */
  index?: string;
  /** Mostra il riquadro del canale YouTube. */
  showYoutube?: boolean;
};

const dateFormat = new Intl.DateTimeFormat("it-IT", {
  timeZone: "Europe/Rome",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatDate(value: string) {
  return dateFormat.format(new Date(`${value}T12:00:00+01:00`)).toUpperCase();
}

export function YoutubeBanner() {
  return (
    <div className="mv-news-youtube">
      <div className="mv-news-play" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
      </div>
      <div>
        <p className="mv-news-youtubeLabel">CANALE UFFICIALE</p>
        <h3 className="mv-news-youtubeTitle">Guarda la Molinari su YouTube</h3>
        <p className="mv-news-youtubeText">Partite, highlights e momenti della squadra: iscriviti al canale Facilerent Molinari Volley Napoli.</p>
      </div>
      <a className="mv-news-youtubeButton" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" aria-label="Apri il canale YouTube di Facilerent Molinari Volley Napoli (si apre in una nuova scheda)">
        <span>Vai al canale</span><span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

export default function NewsSection({ limit, index = "05", showYoutube = true }: Props) {
  const items = typeof limit === "number" ? news.slice(0, limit) : news;
  const hasMore = typeof limit === "number" && news.length > limit;

  return (
    <section className="mv-news-section" id="news" aria-labelledby="news-heading">
      <style dangerouslySetInnerHTML={{ __html: newsStyles }} />
      <div className="mv-news-inner">
        <p className="mv-news-index">{index} / COMUNICATI STAMPA</p>
        <div className="mv-news-heading">
          <h2 className="mv-news-title" id="news-heading">ULTIME<br /><span>NOTIZIE.</span></h2>
          <p className="mv-news-intro">Comunicati ufficiali, novità dalle squadre e aggiornamenti dalla società.</p>
        </div>

        <div className="mv-news-grid">
          {items.map((item) => (
            <article className="mv-news-card" key={item.slug}>
              <div className="mv-news-meta">
                <span className="mv-news-category">{item.category}</span>
                <time className="mv-news-date" dateTime={item.date}>{formatDate(item.date)}</time>
              </div>
              <h3 className="mv-news-cardTitle">{item.title}</h3>
              <p className="mv-news-excerpt">{item.excerpt}</p>
              <details className="mv-news-more">
                <summary>Leggi il comunicato</summary>
                <div className="mv-news-body">
                  {item.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
                </div>
              </details>
            </article>
          ))}
        </div>

        {hasMore ? (
          <a className="mv-news-allLink" href="/ASD-MOLINARI-VOLLEY/news/"><span>TUTTI I COMUNICATI</span><span aria-hidden="true">→</span></a>
        ) : null}

        {NEWS_ARE_PLACEHOLDERS ? (
          <p className="mv-news-disclaimer">Comunicati di esempio: testi e date saranno sostituiti con i comunicati ufficiali della società.</p>
        ) : null}

        {showYoutube ? <YoutubeBanner /> : null}
      </div>
    </section>
  );
}
