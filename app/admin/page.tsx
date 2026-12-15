import type { Metadata } from "next";
import AdminPortal from "../../components/AdminPortal";
import "./admin.css";

export const metadata: Metadata = {
  title: "Accesso redazione | Molinari Volley Napoli",
  description: "Area riservata alla redazione Molinari Volley: news, photogallery e classifica FIPAV.",
  robots: { index: false, follow: false },
};

export default function AdminHomePage() {
  return <AdminPortal />;
}
