# Classifica FIPAV: caricamento redazionale

## Accesso
Aprire `/ASD-MOLINARI-VOLLEY/admin/classifica/` oppure cliccare **ACCESSO REDAZIONE** nella sezione Classifica della pagina Calendario.

Usare le credenziali autorizzate per News e Photogallery (tabella Supabase `gallery_admins`) e il codice dell'app Authenticator: la pubblicazione richiede MFA AAL2, verificato **anche dal database** attraverso la policy RLS.

## Aggiornamento periodico
1. Visitare la [pagina ufficiale FIPAV](https://www.federvolley.it/campionati/serie-a-b#classifica/2026/B2/F/I) e scaricare l'Excel aggiornato del girone I, Serie B2 femminile 2026/27.
2. Nell'area riservata scegliere il file `.xlsx`. Il browser legge **entrambi** i fogli `Classifica` e `Calendario`: non sono necessari plugin o programmi esterni.
3. Controllare l'anteprima delle **13 squadre** e il numero di partite già disputate nel calendario Molinari.
4. Spuntare la conferma di provenienza del file e cliccare **Pubblica classifica e risultati**.
5. La nuova classifica **e i risultati/calendario** sono disponibili alla successiva apertura/ricarica della pagina Calendario; chi è già sulla pagina riceve i dati entro 5 minuti.

## Controlli
- Deve corrispondere a: Serie B2, femminile, girone I, 2026/27.
- Sono richieste intestazioni FIPAV e 13 squadre effettive; la riga RIPOSA viene esclusa.
- Il foglio Calendario deve riportare le 24 gare Molinari, escludendo i due turni di riposo.
- I risultati devono essere coerenti con il numero di set e le date; una gara giocata passa automaticamente dalla sezione Prossime gare a Risultati.
- Posizioni, punti, gare, vittorie/sconfitte e set devono essere coerenti e non negativi.
- Non è possibile sostituire la classifica con un file di giornate precedenti.
- File non conformi, duplicati o caricamenti non autorizzati vengono respinti.
- Ogni caricamento diventa una nuova versione nell'archivio Supabase `fipav_standings_snapshots`; non si sovrascrivono versioni precedenti.
- La classifica è **periodica**, non in tempo reale. I dati pubblici mostrano il momento dell'ultimo caricamento.
- Se Supabase è temporaneamente indisponibile, il sito continua a mostrare la fotografia statica iniziale, senza dichiararla aggiornata.

## Note tecniche
Il repository Next.js è esportato staticamente su GitHub Pages; il recupero dei dati è fatto **nel browser** tramite API REST Supabase pubblica. Il file Excel viene elaborato nel browser; soltanto le 13 righe validate vengono inviate a Supabase al momento della conferma. La chiave nel browser è soltanto `NEXT_PUBLIC_SUPABASE_ANON_KEY`; non sono richieste chiavi `service_role`.

Il workflow periodico di scraping FIPAV è stato rimosso perché la fonte MyVolley restituisce 403 Cloudflare. Non sono presenti tentativi di aggirare le protezioni del portale.
