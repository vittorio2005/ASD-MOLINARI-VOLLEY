"use client";

import { useEffect, useState } from "react";
import { YOUTUBE_URL } from "../data/club";

const videoStyles = String.raw`
.mv-video-section { padding:clamp(72px,8vw,112px) 0; background:#0b285d; color:#fff; }
.mv-video-wrap { width:min(1180px,calc(100% - 52px)); margin:auto; }
.mv-video-heading { display:flex; justify-content:space-between; align-items:end; gap:30px; flex-wrap:wrap; margin-bottom:30px; }
.mv-video-kicker { color:#ffb4db; font-size:11px; font-weight:900; letter-spacing:.18em; margin:0 0 18px; }
.mv-video-title { margin:0; font:900 clamp(53px,6vw,82px)/.93 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; }
.mv-video-title span { color:#ff78b7; }
.mv-video-lead { color:#d5e1f4; line-height:1.75; font-size:14px; max-width:345px; }
.mv-video-frame { background:radial-gradient(circle at 75% 15%,#2d5a9c,#0a1c44); min-height:250px; aspect-ratio:16/9; border:1px solid #ffffff73; border-radius:12px; overflow:hidden; position:relative; }
.mv-video-frame video { width:100%; height:100%; position:absolute; inset:0; object-fit:contain; background:#071936; }
.mv-video-coming { display:grid; height:100%; position:absolute; inset:0; place-items:center; gap:10px; text-align:center; padding:24px; }
.mv-video-coming strong { font:900 clamp(34px,5vw,62px)/1 "Barlow Condensed",Impact,sans-serif; text-transform:uppercase; color:#fff; }
.mv-video-coming span { color:#dbe7f8; line-height:1.7; font-size:13px; max-width:400px; }
.mv-video-footer { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:18px; padding-top:21px; }
.mv-video-footer p { max-width:560px; line-height:1.7; font-size:12px; color:#c1d5ed; }
.mv-video-footer a { display:inline-flex; padding:12px 17px; border:1px solid #ff78b7; color:#ffd2e7; border-radius:7px; font-size:12px; font-weight:900; }
@media(max-width:700px) { .mv-video-wrap { width:calc(100% - 36px); } .mv-video-frame { min-height:180px; } }
`;

export default function ClubVideo() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let current = true;
    fetch("/ASD-MOLINARI-VOLLEY/videos/molinari-presentazione.mp4", { method:"HEAD" })
      .then(result => { if (current) setAvailable(result.ok && (result.headers.get("content-type") || "").includes("video")); })
      .catch(() => { if (current) setAvailable(false); });
    return () => { current = false; };
  }, []);
  return (
    <section className="mv-video-section" id="video" aria-labelledby="mv-video-title">
      <style dangerouslySetInnerHTML={{ __html: videoStyles }} />
      <div className="mv-video-wrap">
        <div className="mv-video-heading">
          <div><p className="mv-video-kicker">DENTRO IL CLUB / VIDEO</p><h2 className="mv-video-title" id="mv-video-title">VIVI LA<br/><span>MOLINARI.</span></h2></div>
          <p className="mv-video-lead">Il PalaVesuvio, il campo e le persone che danno vita alla nostra passione per la pallavolo.</p>
        </div>
        <div className="mv-video-frame">
          {available ? <video controls playsInline preload="metadata" poster="/ASD-MOLINARI-VOLLEY/videos/molinari-poster.jpg" aria-label="Video di presentazione della Molinari Volley">
            <source src="/ASD-MOLINARI-VOLLEY/videos/molinari-presentazione.mp4" type="video/mp4" />
            Il tuo browser non supporta la riproduzione video.
          </video> : <div className="mv-video-coming">
            <strong>IL CAMPO CI ASPETTA.</strong>
            <span>Il video di presentazione sarà disponibile qui dopo la pubblicazione del materiale autorizzato.</span>
          </div>}
        </div>
        <div className="mv-video-footer">
          <p>Un racconto del nostro mondo. Per i video con persone riconoscibili, la società verifica le autorizzazioni prima della pubblicazione.</p>
          <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">SCOPRI IL CANALE YOUTUBE ↗</a>
        </div>
      </div>
    </section>
  );
}
