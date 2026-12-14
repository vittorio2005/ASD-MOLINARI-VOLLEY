import type { Metadata } from "next";
import Navbar from "../../components/Navbar";
import NewsSection from "../../components/NewsSection";
import { SLOGAN, SLOGAN_SECONDARY } from "../../data/club";

export const metadata: Metadata = {
  title: "Comunicati stampa | Facilerent Molinari Volley Napoli",
  description: `Comunicati e notizie della Molinari Volley Napoli. ${SLOGAN} ${SLOGAN_SECONDARY}.`,
};

export default function NewsPage() {
  return (
    <>
      <Navbar homePrefix="/ASD-MOLINARI-VOLLEY/" />
      <main id="inizio">
        <NewsSection index="01" />
      </main>
      <footer className="footer"><div className="container footer-layout"><span>© Facilerent Molinari Volley Napoli · <strong>{SLOGAN}</strong> {SLOGAN_SECONDARY.charAt(0) + SLOGAN_SECONDARY.slice(1).toLowerCase()}</span><a href="/ASD-MOLINARI-VOLLEY/">Torna alla Home ↑</a></div></footer>
    </>
  );
}
