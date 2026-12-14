# News e comunicati: attivazione Supabase

Questo modulo e' predisposto per Next.js 16 con export statico su GitHub Pages.
L'archivio pubblico legge esclusivamente i comunicati pubblicati; la redazione
usa un account autorizzato Supabase Auth con secondo fattore TOTP.

## Attivazione (a cura della societa')

1. Creare un progetto Supabase intestato alla societa' o usare quello della Photogallery.
2. **Prima** eseguire `supabase/photogallery.sql` nell'SQL Editor, se non gia' eseguito.
   Questo crea `gallery_admins`. Non rieseguirlo se MFA e' gia' attiva senza
   verificare le policy: lo script originale puo' ripristinare vecchi permessi.
3. Eseguire `supabase/news.sql` nell'SQL Editor (solo dopo il prerequisito).
   Crea la tabella `news_posts` e un bucket **privato** `molinari-news`.
4. Creare in Supabase Auth gli utenti redazionali e inserire il loro UUID in
   `gallery_admins`, come descritto in `docs/CONFIGURARE_PHOTOGALLERY.md`.
   Disabilitare la registrazione pubblica, se non necessaria.
5. Impostare nel sistema di build GitHub Actions:
   `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   La chiave ANON/PUBLISHABLE e' pubblica per definizione; **NON usare service_role**.
6. Aprire `/admin/news/` ed effettuare il login, configurando l'app Authenticator
   al primo accesso. Tutti gli inserimenti, modifiche e cancellazioni richiedono
   JWT `aal2` verificato sul database, non solo nel frontend.
7. Importare dal pulsante "Precompila comunicato Dakaj" il comunicato ricevuto
   il 4 dicembre 2026, caricare la relativa fotografia e pubblicarlo solo dopo
   aver verificato le autorizzazioni e il diritto all'immagine.
8. Testare da una finestra anonima: i post in bozza non devono comparire;
   inserimento, modifica e cancellazione devono essere vietati agli anonimi.

## Cosa vedono i visitatori

- `/news/`: archivio con card, immagine, data, categoria e titolo.
- `/news/?slug=... `: articolo integrale e PDF opzionale.
- Home: anteprima degli ultimi comunicati cliccabile.
- Se Supabase non e' ancora configurato, compare **solo** il comunicato
  reale fornito il 4 dicembre 2026, incluso in `data/news.ts`.
  Dopo l'attivazione Supabase, viene mostrato solo il database. Le bozze,
  incluso un post rimosso o non pubblicato, non ricompaiono dal fallback.

## Gestione immagini e documenti

Il bucket `molinari-news` e' **privato**.
Le foto e i PDF restano inaccessibili finche' il comunicato non e' pubblicato.
Quando e' pubblicato, una policy SELECT concede accesso agli oggetti associati
al record e il sito ottiene URL firmati con scadenza breve.
**Gli URL firmati possono essere condivisi finche' validi**, dunque la
rimozione di un comunicato non revoca automaticamente i link gia' emessi.
Per materiali altamente riservati, evitare il caricamento fino all'autorizzazione.

File ammessi dalla redazione:
- JPG e WebP, massimo 5 MB.
- PDF, massimo 10 MB.
- Non caricare file DOCX contenenti dati personali non autorizzati.

La verifica delle liberatorie e' un processo della societa', non un automatismo
tecnico: il checkbox nel form non sostituisce la documentazione legale.

## Video istituzionale

Il file MOV ricevuto e' stato convertito in MP4 H.264 (960x540, audio AAC).
Le risorse da caricare nel repository, dopo conferma delle autorizzazioni, sono:
- `public/videos/molinari-presentazione.mp4`
- `public/videos/molinari-poster.jpg`

La Home mostra un riquadro di attesa finche' il video non viene pubblicato.
Questo evita un player rotto o la pubblicazione anticipata di persone riconoscibili.

## Media del comunicato

Fotografia ufficiale fornita:
`public/images/news/dakaj-monopoli.webp`

La versione statica del comunicato la usa. Il file va incluso nel repository
assieme al video. Nel database invece il file va caricato dal pannello redazione:
il sistema lo memorizza nel bucket privato, senza collegarlo al file locale.

## Controlli di sicurezza

- Valutare tutte le altre policy eventualmente presenti su `storage.objects`.
- Verificare che un token anon non legga bozze e relativi allegati.
- Verificare che un amministratore con `aal1` non scriva.
- Verificare che un amministratore con `aal2` possa pubblicare.
- Verificare l'accessibilita' e il rinnovo degli URL firmati per post e PDF.
- Trattare dati personali e immagini secondo GDPR, informativa e liberatorie.
