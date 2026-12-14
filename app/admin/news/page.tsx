import type { Metadata } from "next";
import Navbar from "../../../components/Navbar";
import NewsAdmin from "../../../components/NewsAdmin";

export const metadata: Metadata = {
  title: "Redazione comunicati | Molinari Volley",
  robots: { index: false, follow: false },
};

export default function AdminNewsPage() {
  return (
    <>
      <Navbar fromSubpage activePage="news" />
      <NewsAdmin />
    </>
  );
}
