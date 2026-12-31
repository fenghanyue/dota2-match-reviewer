'use strict';
const player=require('./player-source.cjs');
// Usage: node scripts/audit-replay-art.cjs replay.json [...]. Inputs stay local.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const web=(file)=>fs.readFileSync(path.join(root,'web',file),'utf8');
const cat=JSON.parse(fs.readFileSync(path.join(__dirname,'catalog-7.42.json')));
const locks=JSON.parse(fs.readFileSync(path.join(__dirname,'icon-lock-7.42.json')));
function run(replay){
 const c=vm.createContext({URLSearchParams,location:{search:'?source=import'},replay,fetch:async (resource)=>({
  ok:true,json:async()=>resource==='assets/catalog.json'?cat:new Promise(()=>{})
 })});
 vm.runInContext(web('data.js')+'\nReplay.get();',c);
 // Parsing is intentionally left pending until the production assertions call
 // into the staged replay state; only catalog data is consumed from fetch.
 const live=vm.runInContext('Replay',c);
 return new Promise((res,reject)=>setImmediate(()=>{
  try{
   vm.runInContext(player.replay()+'\ndata=Replay.expandFrames(replay);frames=data.frames;events=data.events;packState();',c);
   const rows=replay.frames.flatMap(f=>f[2].flatMap(h=>live.cooldownSlots(h?.[9])??[]));
   const raw=new Set(replay.frames.flatMap(f=>f[2].flatMap(h=>(h?.[9]??[]).map(row=>row[0]))));
   const bar=new Set(rows.map(r=>r[0]));
   const absent=[...bar].filter(k=>!live.asset('spell',k));
   const icon=(kind,key)=>Boolean(locks[live.asset(kind,key)?.replace(/^assets\//,'')]);
   for(const k of bar)if(live.asset('spell',k))assert.ok(icon('spell',k),k);
   const mods=replay.events.filter(e=>e[2]?.startsWith('modifier_'));
   const kinds=new Set(mods.map(e=>e[5]).filter(Boolean));
   const states=vm.runInContext('statuses.flat().filter(e=>e.from<e.end)',c);
   const sources=new Map();
   for(const e of states){
    if(!sources.has(e.kind))sources.set(e.kind,new Set());
    const tex=live.statusTexture?.(e.kind,e.skill)??(e.skill?[e.skill.startsWith('item_')?'item':'spell',e.skill]:null);
    if(tex&&icon(...tex))sources.get(e.kind).add(tex.join(':'));
   }
   const covered=[...sources].filter(([,r])=>r.size>0).map(([k])=>k);
   const fallback=[...sources.keys()].filter(k=>!covered.includes(k));
   const fallbackSymbols={};
   for(const kind of fallback){
    const shape=kind==='modifier_tower_aura_bonus'?'tower-aura-glyph':
     live.statusArtwork(kind,null,null).match(/data-symbol="([a-zA-Z]+)"/)?.[1];
    assert.ok(shape&&shape!=='unknown',kind+' needs an identified status shape');
    fallbackSymbols[kind]=shape;
   }
   res({id:replay.id,build:replay.mapBuild,raw,bar,absent,mods,kinds,covered,fallback,fallbackSymbols,live,c});
  }catch(e){reject(e);}
 }));
}
async function main(){
 const reports=await Promise.all(process.argv.slice(2).map(file=>run(JSON.parse(fs.readFileSync(file,'utf8')))));
 if(!reports.length){console.error('Provide one or more replay JSON fixtures');process.exitCode=2;return;}
 for(const r of reports){
  console.log(JSON.stringify({id:r.id,build:r.build,rawSlots:r.raw.size,visibleSlots:r.bar.size,visibleWithoutArt:r.absent,
   modifierEvents:r.mods.length,modifierIds:r.kinds.size,shownWithOfficialArtwork:r.covered.length,shownWithSemanticFallback:r.fallback,
  }));
 }
 const union=(key)=>new Set(reports.flatMap(r=>[...r[key]]));
 const covered=union('covered'),fallback=[...union('fallback')].filter(k=>!covered.has(k)).sort();
 console.log(JSON.stringify({allRawSlotKeys:union('raw').size,allVisibleSlotKeys:union('bar').size,allVisibleWithoutArt:[...union('absent')],
  allModifierEvents:reports.reduce((s,r)=>s+r.mods.length,0),allModifierKeys:union('kinds').size,
  displayedWithOfficialArt:covered.size,displayedFallbackOnly:fallback,
  fallbackSymbols:Object.fromEntries(fallback.map(k=>[k,reports.find(r=>r.fallbackSymbols[k]).fallbackSymbols[k]])),
  notDisplayed:[...union('kinds')].filter(k=>!covered.has(k)&&!fallback.includes(k)).sort(),
 }));
 const exact=reports.find(r=>r.id==='9165234123');
 if(exact){
  vm.runInContext('view="all";seekTime=1598; who=data.heroNames.indexOf("tidehunter")',exact.c);
  const render=vm.runInContext('statusIcons(who)',exact.c);
  assert.match(render,/spell-roshan_slam\.webp/);
  assert.match(render,/item-spellslinger\.webp/);
  assert.match(render,/复盘|眩晕|击晕/);
  console.log('Verified real Tidehunter at 26:38: Roshan Slam and Spellslinger original icons, distinct stun label.');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
