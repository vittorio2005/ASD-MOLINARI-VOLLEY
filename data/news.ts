// Comunicato effettivamente fornito dalla societa' (04/12/2026).
// Contenuto locale visibile anche quando Supabase non e' ancora configurato.
// Non aggiungere notizie dimostrative presentandole come comunicati ufficiali.
export type NewsItem = {
  id: string;
  slug: string;
  date: string;
  category: string;
  title: string;
  excerpt: string;
  body: string;
  image_path: string;
  pdf_path: string;
  published: boolean;
};

export const officialRelease: NewsItem = {
  id: "official-dakaj-monopoli",
  slug: "dakaj-presenta-molinarinapoli-monopoli",
  date: "2026-12-04",
  category: "SERIE B2",
  title: "Molinari Napoli in campo al PalaVesuvio, Dakaj presenta la gara contro Monopoli",
  excerpt: "Dopo la vittoria sul campo di San Lucido, la FacileRent Molinari Napoli si prepara a tornare in campo al PalaVesuvio sabato 5 dicembre alle 17:30. La palleggiatrice Dakaj: «Siamo sempre più motivate! Partita difficile, ma stimolante contro Monopoli».",
  body: [
    "NAPOLI, 04/12/2026 – La FacileRent Molinari Napoli torna in campo tra le mura di casa: il prossimo appuntamento è sabato 5 dicembre alle ore 17:30 contro l’AS Laburna Monopoli (BA). La squadra di mister Alminni riparte dal PalaVesuvio di Via Argine dopo la vittoria per 2-3 in trasferta sul campo di San Lucido. Due punti importanti che possono rappresentare una svolta nel percorso in campionato: ora l’obiettivo della società sarà dare continuità ai risultati e alle prestazioni, a partire dalla prossima sfida.",
    "Molinari Napoli-Monopoli: Dakaj presenta la gara",
    "Jola Dakaj, palleggiatrice della Serie B2 della Molinari Napoli ed ex giocatrice del Monopoli, ha presentato la gara. «Sarà una partita molto difficile. Conosco l’ambiente, conosco la dirigenza, ci sono persone a cui voglio tanto bene e che non vedo l’ora di incontrare. È una squadra costruita per fare il salto di categoria: ci sono delle individualità molto importanti. Anche per questo stiamo lavorando, stiamo studiando, stiamo cercando di capire come affrontare al meglio questa partita. Credo però che partite del genere non abbiano bisogno di darsi degli stimoli: sono belle da vivere e da giocare».",
    "Lasciarsi alle spalle i risultati negativi e ripartire dall’ultima vittoria: questo l’obiettivo di Dakaj e compagne. «È stato sicuramente un avvio di campionato difficile, competiamo di un girone di alto livello. Siamo molto contente di aver spezzato questa catena di sconfitte e di aver portato a casa un risultato importante sia per i nostri obiettivi che per il posizionamento ed i punti in classifica. Vincere aiuta a vincere: fa umore e ci porta a rientrare in campo e in palestra ancora più motivate per poter affrontare la partita successiva», ha dichiarato la palleggiatrice.",
    "Prossimo appuntamento al PalaVesuvio per Molinari",
    "La Molinari Napoli torna a giocare tra le mura del PalaVesuvio con l’obiettivo di coinvolgere il pubblico con una prestazione positiva. «Giocare in casa è sempre un piacere: non vediamo l’ora di riscattarci dall’ultima prestazione fatta al PalaVesuvio, dove non siamo riuscite a esprimere il nostro gioco. Ci fa piacere farlo con una squadra di livello, in modo tale da riuscire a far divertire il pubblico, oltre che divertirci noi. Sarà sicuramente una partita difficile e l’approccio iniziale sarà fondamentale per capire anche le sorti della gara. Ci tengo ad invitare i tifosi a sostenerci: ci vediamo sabato alle 17:30, vi aspetto numerosi», queste le parole di Dakaj."
  ].join("\n\n"),
  image_path: "/ASD-MOLINARI-VOLLEY/images/news/dakaj-monopoli.webp",
  pdf_path: "",
  published: true,
};

export const offlineNews: NewsItem[] = [officialRelease];

export function newsDate(date: string): string {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" })
    .format(new Date(date + "T12:00:00+01:00"));
}
