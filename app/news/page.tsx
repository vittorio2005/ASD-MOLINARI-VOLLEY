import type { Metadata } from "next";
import Navbar from "../../components/Navbar";
import NewsSection from "../../components/NewsSection";
import { SLOGAN } from "../../data/club";

export const metadata: Metadata = {
  title: "News e comunicati | FacileRent Molinari Volley Napoli",
  description: "Comunicati stampa ufficiali, notizie e aggiornamenti della Molinari Volley Napoli. " + SLOGAN,
};

export default function NewsPage() {
  return (
    <>
      <Navbar fromSubpage activePage="news" />
      <main id="inizio"><NewsSection index="01" /></main>
      <footer className="footer"><div className="container footer-layout">
        <span>© FacileRent Molinari Volley Napoli</span>
        <a href="/ASD-MOLINARI-VOLLEY/">Torna alla Home ↑</a>
      </div></footer>
    </>
  );
}
