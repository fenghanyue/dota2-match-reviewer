// Production replay page, offline icons, pinned real matches. Screenshots use
// a fresh storage context per match. Every frame goes through the time slider.
'use strict';
require('./build-player.cjs').ensure();
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out,only]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-31.cjs <exports> <out> [hero key]');
const web=path.resolve(__dirname,'../web'),origin='http://localhost';
const results=[],errors=[];
fs.mkdirSync(out,{recursive:true});
// The fourth field is an optional fixed camera centre or a hero to follow.
// The fifth selects a frame for the controls. The last selects a team view.
const {specialists}=require('./battle-tests/specialists.cjs');
const groups=[...specialists('page-31').byId.values()].sort((a,b)=>a.rank-b.rank);
const {controls}=require('./battle-tests/page/controls-31.cjs');
const {install}=require('./battle-tests/page/observers.cjs');
const matches=groups.flatMap(g=>g.matches);
const checks=[...groups].sort((a,b)=>a.checkOrder-b.checkOrder);
const readers=groups.flatMap(g=>g.readers).sort(([a],[b])=>a-b).map(([,read])=>read);
async function open(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await install(page,readers);
 page.on('pageerror',e=>errors.push([id,e.message]));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
  return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
async function frame(page,hero,[time,stem,zoom,focus,,side='all']){
 const result=await page.evaluate(({hero,t,z,focus,side})=>{
  stop();setView(side);
  const range=document.querySelector('#seek');
  range.value=t;range.dispatchEvent(new Event('input'));range.dispatchEvent(new Event('change'));
  if(Math.abs(seekTime-t)>1e-6||battle.p.skillMode!=='default'||Object.keys(battle.p.overrides).length||
     JSON.stringify(battle.p.layers)!==JSON.stringify(BattleIndex.defaults().layers))
   throw Error('unexpected timeline or preferences at '+t);
  setZoom(z);
  const ms=Math.round(t*1000),scene=battle.at(t,side);
  const centre=Array.isArray(focus)?focus:battle.hero(data.heroNames.indexOf(focus||hero),ms,'all');
  if(!centre)throw Error('missing camera target at '+t);
  const [x,y]=pos(...centre);manualCamera=true;follow=false;
  panX=.5-x*z/100;panY=.5-y*z/100;renderMap();
  const keys={};
  for(const [layer,rows] of Object.entries(scene)){
   // Lists and per-hero maps coexist with single optional objects (Spirit Bear).
   const entries=typeof rows?.values==='function'?[...rows.values()].flat():[rows];
   const effects=entries.map(o=>o?.skill||o?.key).filter(k=>k?.includes?.(hero+'_'));
   if(effects.length)keys[layer]=effects;
  }
  const marks=[...document.querySelectorAll('.map [aria-label]')].map(e=>e.getAttribute('aria-label'));
  const count=s=>document.querySelectorAll('.map '+s).length;
  const ui=Object.assign({},...window.battlePageObservers.map(read=>read(scene,count)));
  return {centre,keys,marks,ui,side};
 },{hero,t:time,z:zoom,focus,side});
 await page.waitForFunction(()=>{
  if(!document.querySelector('.map-bg')?.naturalWidth||![...document.images].every(i=>i.complete))return false;
  const layer=document.querySelector('#mapTiles');
  if(!layer||layer.hidden)return false;
  const c=document.createElement('canvas');c.width=c.height=24;
  const ctx=c.getContext('2d');ctx.drawImage(layer,0,0,24,24);
  const rgba=ctx.getImageData(0,0,24,24).data;
  let opaque=0;
  for(let i=3;i<rgba.length;i+=4)if(rgba[i]>240)opaque++;
  return opaque>24*24*.85;
 },null,{polling:100,timeout:30000});
 await page.screenshot({path:path.join(out,stem+'.jpg'),quality:94,animations:'disabled'});
 return result;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage']});
 try{
  for(const [hero,id,cases] of matches){
   if(only&&hero!==only)continue;
   // The default capture can use either of the two documented sample sets.
   if(!only&&!fs.existsSync(path.join(dir,id+'.json')))continue;
   const page=await open(browser,id);
   for(const sample of cases){
    const [t,stem,,,skill]=sample,observed=await frame(page,hero,sample);
    console.log(id,t,stem,JSON.stringify(observed.keys),JSON.stringify(observed.ui));
    // Keep cross-match checks on every frame (including repeated entities).
    for(const rule of checks)rule.verify(stem,observed);
    const checks=skill?await controls(page,t,hero+'_'+skill):null;
    results.push({id,t,stem,...observed,checks});
   }
   await page.close();
  }
  assert.ok(results.length);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,(only||'all')+'.json'),JSON.stringify(results,null,2));
  console.log('PASS',results.length,'screenshots,',results.filter(r=>r.checks).length,'control sequences');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
