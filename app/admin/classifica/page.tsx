import type { Metadata } from "next";
import Navbar from "../../../components/Navbar";
import FipavStandingsAdmin from "../../../components/FipavStandingsAdmin";

export const metadata: Metadata = {
  title: "Gestione classifica FIPAV | Molinari Volley",
  description: "Area riservata alla redazione Molinari Volley per pubblicare la classifica ufficiale.",
  robots: { index: false, follow: false }
};

export default function GestioneClassificaPage() {
  return (
    <>
      <Navbar fromSubpage activePage="calendario" />
      <FipavStandingsAdmin />
    </>
  );
}
