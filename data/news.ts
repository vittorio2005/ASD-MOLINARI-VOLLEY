// Comunicati stampa della società.
// PER AGGIUNGERE UN COMUNICATO: copia un blocco qui sotto, mettilo IN CIMA all'elenco
// e modifica i campi. L'ordine nell'elenco è l'ordine che si vede sul sito.
//
// ATTENZIONE: i comunicati attuali sono SEGNAPOSTO di esempio, da sostituire con i testi ufficiali.

export type NewsItem = {
  slug: string;
  date: string; // formato AAAA-MM-GG
  category: string; // es. "SERIE B2", "SETTORE GIOVANILE", "SOCIETÀ"
  title: string;
  excerpt: string; // anteprima mostrata nella card
  body: string[]; // paragrafi del comunicato completo
};

export const NEWS_ARE_PLACEHOLDERS = true;

export const news: NewsItem[] = [
  {
    slug: "insieme-per-napoli",
    date: "2026-12-10",
    category: "SOCIETÀ",
    title: "Insieme per Napoli. In alto per crescere.",
    excerpt: "Il nuovo slogan della Molinari Volley racconta il legame con il territorio e la voglia di crescere insieme.",
    body: [
      "Facilerent Molinari Volley Napoli presenta il proprio slogan: «Insieme per Napoli. In alto per crescere.»",
      "Una frase che racconta l'identità della società: l'appartenenza a Ponticelli e a Napoli, il lavoro di squadra e l'ambizione di migliorare ogni giorno, dalla prima squadra al settore giovanile.",
      "[Testo di esempio: sostituire con il comunicato ufficiale.]",
    ],
  },
  {
    slug: "serie-b2-prossime-gare",
    date: "2026-12-05",
    category: "SERIE B2",
    title: "Serie B2: il cammino della prima squadra continua",
    excerpt: "Aggiornamenti sulla stagione della prima squadra femminile, tra prossime gare e obiettivi.",
    body: [
      "La prima squadra prosegue il proprio percorso nel campionato nazionale femminile di Serie B2.",
      "Calendario, risultati e classifica sono consultabili nella sezione dedicata del sito.",
      "[Testo di esempio: sostituire con il comunicato ufficiale.]",
    ],
  },
  {
    slug: "settore-giovanile",
    date: "2026-11-28",
    category: "SETTORE GIOVANILE",
    title: "Settore giovanile: un progetto che guarda al futuro",
    excerpt: "Dalle categorie Under al minivolley: la formazione delle giovani atlete è al centro del progetto.",
    body: [
      "Il settore giovanile accompagna le atlete nello sviluppo delle competenze tecniche e sportive, con attenzione al valore del gruppo.",
      "[Testo di esempio: sostituire con il comunicato ufficiale.]",
    ],
  },
  {
    slug: "sponsor-enerbi",
    date: "2026-11-20",
    category: "SPONSOR",
    title: "Enerbi al fianco della Molinari Volley",
    excerpt: "Una realtà del territorio sceglie di sostenere il progetto sportivo e di crescere insieme alla società.",
    body: [
      "Enerbi è tra le realtà che sostengono il progetto sportivo della Molinari Volley Napoli.",
      "[Testo di esempio: sostituire con il comunicato ufficiale.]",
    ],
  },
];
