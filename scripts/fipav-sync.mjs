/**
 * Monitor classifica FIPAV B2 femminile Girone I.
 * Usa solo tabelle pubbliche senza eludere autenticazione o protezioni.
 * Se i dati non sono leggibili, la classifica conservata non viene toccata.
 */
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
const require=createRequire(import.meta.url);
const TARGET='https://www.federvolley.it/campionati/serie-a-b#classifica/2026/B2/F/I';
const DATA_FILE=new URL('../data/standings-b2-2026.json',import.meta.url);
const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
const norm=x=>clean(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const num=x=>{const m=clean(x).replace(/\./g,'').match(/-?\d+/);return m?Number(m[0]):NaN;};
function parseTable(table){
  const h=(table.headers||[]).map(norm);
  const position=h.findIndex(x=>/^(pos|pos\.|posizione|#)$/.test(x));
  const team=h.findIndex(x=>/squadra|societa|team/.test(x));
  const pts=h.findIndex(x=>/^(punti|pt|pts)$/.test(x));
  const played=h.findIndex(x=>/^(g|pg|giocate|gare)$/.test(x));
  const won=h.findIndex(x=>/^(v|pv|vittorie)$/.test(x));
  const lost=h.findIndex(x=>/^(p|ps|s|perse|sconfitte)$/.test(x));
  const sf=h.findIndex(x=>/^(sv|set vinti)$/.test(x));
  const sa=h.findIndex(x=>/^(sp|set persi)$/.test(x));
  const cols=[position,team,pts,played,won,lost,sf,sa];
  if(cols.some(x=>x<0))return [];
  return (table.rows||[]).map(raw=>raw.map(clean)).filter(c=>c[team]&&norm(c[team])!=='riposa').map(c=>({
    position:num(c[position]),name:c[team],points:num(c[pts]),played:num(c[played]),
    won:num(c[won]),lost:num(c[lost]),sf:num(c[sf]),sa:num(c[sa]),molinari:/molinari/i.test(c[team])
  }));
}
function validate(rows){
  if(rows.length!==13)throw Error('Attese 13 squadre effettive, trovate '+rows.length);
  const names=new Set();
  for(let i=0;i<rows.length;i++){
    const t=rows[i], key=norm(t.name);
    if(!key||names.has(key)||t.position!==i+1)throw Error('Posizione o squadra anomala: '+t.name);
    names.add(key);
    for(const field of ['played','won','lost','points','sf','sa'])
      if(!Number.isInteger(t[field])||t[field]<0||t[field]>100)
        throw Error('Valore non valido: '+field+' ('+t.name+')');
    if(t.played!==t.won+t.lost)throw Error('Vittorie/sconfitte incoerenti: '+t.name);
  }
  if(rows.filter(x=>x.molinari).length!==1)throw Error('Molinari non identificata in modo univoco');
}
async function main(){
  const previous=JSON.parse(await fs.readFile(DATA_FILE,'utf8'));
  validate(previous.teams);
  if(process.argv.includes('--selftest')){
    const table={headers:['Pos.','Squadra','Punti','G','V','P','Set vinti','Set persi'],
      rows:previous.teams.map(t=>[t.position,t.name,t.points,t.played,t.won,t.lost,t.sf,t.sa])};
    validate(parseTable(table));
    console.log('Selftest OK, '+previous.teams.length+' squadre');
    return;
  }
  const {chromium}=require('/tmp/fipav-sync/node_modules/playwright-core');
  const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync);
  if(!executablePath)throw Error('Chrome non disponibile');
  const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
  let tables=[];
  try {
    const page=await browser.newPage({locale:'it-IT',viewport:{width:1440,height:940}});
    await page.goto(TARGET,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForTimeout(10000);
    tables=await page.evaluate(()=>Array.from(document.querySelectorAll('table')).map(table=>({
      headers:Array.from(table.querySelectorAll('thead th')).map(th=>th.textContent||''),
      rows:Array.from(table.querySelectorAll('tbody tr')).map(tr=>Array.from(tr.querySelectorAll('th,td')).map(td=>td.textContent||''))
    })));
  } finally {await browser.close();}
  const candidates=tables.map(parseTable).filter(rows=>rows.length>=12);
  if(candidates.length!==1)throw Error('Classifica FIPAV non disponibile in una tabella pubblica verificabile. Nessun aggiornamento applicato.');
  const latest=candidates[0];
  validate(latest);
  if(Math.max(...latest.map(t=>t.played))<Math.max(...previous.teams.map(t=>t.played)))
    throw Error('Dati meno aggiornati della fotografia corrente; ignorati');
  const fingerprint=rows=>JSON.stringify(rows.map(t=>[t.position,t.name,t.points,t.played,t.won,t.lost,t.sf,t.sa]));
  if(fingerprint(latest)===fingerprint(previous.teams)){console.log('Nessuna variazione da pubblicare');return;}
  const at=new Date();
  const next={...previous,sourceType:'automatic',sourceLabel:'FIPAV, sincronizzazione automatica',
    round:'Classifica ufficiale',lastVerified:at.toISOString().slice(0,10),syncedAt:at.toISOString(),teams:latest};
  await fs.writeFile(DATA_FILE,JSON.stringify(next,null,2)+'\n');
  console.log('Classifica ufficiale aggiornata: '+latest.length+' squadre');
}
main().catch(e=>{console.error('SINCRONIZZAZIONE BLOCCATA:',e.message);process.exitCode=1;});
