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
- JPG, PNG e WebP originali, massimo 20 MB. Salvataggio copertine in WebP fino a 2 MB.
- PDF, massimo 25 MB.
- Non caricare file DOCX contenenti dati personali non autorizzati.

La verifica delle liberatorie e' un processo della societa', non un automatismo
tecnico: il checkbox nel form non sostituisce la documentazione legale.

## Video istituzionale

Il file MOV ricevuto e' stato convertito in MP4 H.264 (960x540, audio AAC).
Le risorse da caricare nel repository, dopo conferma delle autorizzazioni, sono:
- `public/videos/molinari-presentazione.mp4`
- `public/videos/molinari-poster.jpg`

La Home visualizza il player video se il MP4 e' stato pubblicato nel repository.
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


## Regole editoriali della nuova redazione

Il form di `/admin/news/` controlla e mostra prima dell'invio:

| Materiale | Limite | Controllo |
| --- | --- | --- |
| Copertina JPG, PNG, WebP | max 20 MB originale | minimo dopo ritaglio 960 x 540 |
| Copertina ottimizzata | max 2 MB | conversione WebP e ritaglio centrale 16:9 |
| Dimensione consigliata | 1600 x 900 | anteprima reale prima del salvataggio |
| PDF allegato | max 25 MB | verifiche MIME e dimensione |

La foto scelta viene ritagliata al centro a 16:9 e convertita in WebP.
Quando il ritaglio modifica significativamente la composizione, l'operatore deve
spuntare "Ho controllato l'anteprima". Non esiste un ritaglio automatico del volto:
per proteggere il soggetto bisogna verificare l'anteprima e cambiare l'immagine
se il soggetto risulta tagliato. Il controllo lato client e' accompagnato dal
limite di dimensione e dai tipi MIME consentiti dal bucket Supabase; per
controlli server dei pixel in modo obbligatorio occorrerebbe una Edge Function.

### Condivisione da parte dei visitatori

Ogni articolo ha una URL stabile:
`https://vittorio2005.github.io/ASD-MOLINARI-VOLLEY/news/?slug=IL-SUO-SLUG`

La pagina del comunicato permette:
- Condivisione del link permanente tramite WhatsApp ed email.
- Copia del link e sistema nativo di condivisione (se supportato).
- Apertura del PDF allegato, se presente.
- Condivisione del **file PDF** dal dispositivo quando Web Share supporta i
  file (ad esempio browser mobili compatibili). Altrimenti la persona puo'
  aprire o scaricare il PDF e allegarlo manualmente.
- Gli URL firmati Supabase del PDF non sono link permanenti: non vanno copiati
  come collegamenti durevoli. Si condivide invece la pagina dell'articolo.

### Cosa resta da fare prima del primo accesso reale

**Le modifiche al repository NON eseguono automaticamente SQL su Supabase.**
Verificare manualmente che:
- `supabase/news.sql` sia stato applicato al progetto della societa';
- il bucket `molinari-news` risulti privato;
- le policy RLS impediscano agli anonimi di leggere bozze o scrivere;
- gli account redazione risultino in `gallery_admins` e abbiano MFA TOTP;
- l'informativa e le liberatorie coprano fotografie e comunicati pubblicati.

Solo a questo punto aggiungere i due GitHub Actions Secrets
`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Il secondo valore puo' essere una **chiave publishable** (`sb_publishable_`),
non e' una chiave segreta ed e' incorporato nell'applicazione.
Non usare MAI chiavi secret/service_role nel browser o in `NEXT_PUBLIC_*`.

Dopo la configurazione, riavviare il workflow da GitHub Actions: la build
esporta le variabili Next.js nel sito statico. La homepage passera'
all'elenco Supabase quando la configurazione e' attiva.
Prima di attivare i Secrets, importare in Supabase il comunicato ufficiale
del 4 dicembre 2026 oppure prepararsi a vederlo scomparire temporaneamente
dalla lista pubblica.

## Limite Storage aggiornato

Il limite del bucket Supabase `molinari-news` deve essere impostato a **25 MiB**
(`26214400` byte), con visibilita' **privata**. La copertina originale viene
letta e ottimizzata nel browser (max 20 MiB in ingresso, max 2 MiB per il file WebP
caricato). Il PDF viene caricato come file originale (max 25 MiB).

Controllare anche il limite globale Supabase Storage, che non puo' essere
inferiore a 25 MiB. L'upload diretto standard di file oltre 6 MiB e' supportato
ma meno affidabile: per connessioni instabili considerare upload TUS riprendibile.

La galleria fotografica usa il proprio bucket `molinari-gallery` e conserva
limiti separati.
