// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-morphling.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const errors=[],results=[];
fs.mkdirSync(out,{recursive:true});
async function pageFor(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:45000});
 return page;
}
async function artReady(page){
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete)&&!!document.querySelector('.map-bg')?.naturalWidth&&
  (()=>{const c=document.querySelector('#mapTiles');if(!c||c.hidden)return true;
   const b=document.createElement('canvas');b.width=c.width;b.height=c.height;
   const ctx=b.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0);
   const pixels=ctx.getImageData(0,0,b.width,b.height).data;
   let visible=0,total=0;
   for(let x=8;x<b.width;x+=47)for(let y=8;y<b.height;y+=47){
    total++;
    if(pixels[(y*b.width+x)*4+3]===255)visible++;
   }
   return total>0&&visible/total>.85;})(),null,{polling:120,timeout:25000});
}
async function clock(page,times){
 const n=await page.evaluate(times=>{
  const own=Object.getOwnPropertyDescriptor(performance,'now'),request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
  let now=0,cb=null,cases=0;
  const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify([Math.round(seekTime*1000),
   [...s.badges],s.moves,s.hits,s.casts,s.flights])};
  const tick=d=>{const f=cb;cb=null;now+=d;if(!f)throw Error('missing frame');f(now)};
  try{
   Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
   stop();setView('all');setZoom(1);
   for(const t of times){
    seek(t);const direct=snap();
    for(const rate of [.25,1,2]){
     speed=rate;seek(t-.25);play();tick(150/rate);stop();
     const was=snap();now+=350;if(cb||snap()!==was)throw Error('pause changed scene');
     play();tick((t-seekTime)*1000/rate);stop();
     if(Math.abs(t-seekTime)>1e-6||snap()!==direct)throw Error('playback mismatch '+t+' '+rate);
     setView('rad');seek(t+.7);setView('dire');setView('all');seek(t);
     if(snap()!==direct)throw Error('rewind mismatch '+t);
     cases++;
    }
   }
  }finally{
   stop();speed=1;
   if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
   window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;
  }
  return cases;
 },times);
 assert.equal(n,times.length*3);return n;
}
// Exercise the production marker, not just its battle index. Stay on the
// same match during switching, zooming and seeking to catch stale pins.
async function sample(page,time,side,z){
 return page.evaluate(({time,side,z})=>{
  stop();setView(side);selectHero(null);seek(time);setZoom(z);
  const j=data.heroNames.indexOf('morphling'),t=Math.round(time*1000),s=battle.at(time,side);
  const p=battle.hero(j,t,side);
  if(p){
   const [x,y]=pos(...p);
   manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  const pin=document.querySelector('.marker[data-pick="'+j+'"]'),image=pin?.querySelector(':scope > img');
  const mark=k=>document.querySelector('.mapStateDetail-morph-'+k);
  return {width:document.documentElement.scrollWidth,zoom,team:data.teams[j]===2?'rad':'dire',
   avatar:image?.getAttribute('src'),alpha:image?getComputedStyle(image).opacity:null,
   copy:(mark('copy')||mark('base'))?.querySelector('img')?.getAttribute('src'),
   badges:['str','agi','base','copy','stun'].filter(k=>mark(k)).map(k=>[k,mark(k).getAttribute('aria-label')]),
   moves:s.moves.filter(m=>m.key.startsWith('morphling_')),perch:s.heroMarks.get(j)?.includes(0),
   line:s.areas.some(a=>a.key==='monkey_king_boundless_strike'&&a.actor===j&&a.axis),
   charge:s.channels.some(c=>c.actor===j&&c.key==='monkey_king_primal_spring'&&c.normal),
   landing:s.areas.some(a=>a.actor===j&&a.key==='monkey_king_primal_spring'&&a.radius===375),
   stunned:s.badges.get(j)?.some(m=>m.key==='modifier_stunned'),
   hits:s.hits.filter(h=>h.key==='morphling_waveform').map(h=>h.target),
   strike:s.flights.some(f=>f.key==='morphling_adaptive_strike_agi')};
 },{time,side,z});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await pageFor(browser,'9165199984');
  for(const [at,name,z,badge] of [
   [23.8,'01-agility',4,'agi'],[33.4,'02-strength',4,'str'],
   [134.8,'03-wave',8],[135.2,'04-landing',8],[548.99,'05-strike',8],[549.4,'06-knockback',8,'stun'],
   [1027.93,'07-copied-strike',4,'copy'],[1029.69,'08-base-shift',4,'base'],[1042,'09-perch',4,'copy'],
   [1814.97,'10-charge',4,'copy'],[1815.55,'11-landing',4,'copy']]){
   const state=await sample(page,at,'all',z),has=k=>state.badges.some(([kind])=>kind===k);
   assert.equal(state.width,393);assert.equal(state.zoom,z);assert.match(state.avatar,/morphling/);
   if(badge)assert.ok(has(badge),name);
   if(badge==='copy'||badge==='base')assert.match(state.copy,/monkey_king/);
   if(badge==='base')assert.ok(has('str')&&!has('copy'));
   if(at===134.8)assert.ok(state.hits.includes(3)&&Number(state.alpha)<1&&state.moves.some(m=>!m.ended));
   if(at===135.2)assert.ok(state.alpha==='1'&&state.moves.some(m=>m.ended));
   if(at===548.99)assert.ok(state.strike);
   if(at===549.4)assert.ok(state.moves.some(m=>m.actor===4));
   if(at===1027.93)assert.ok(state.line);
   if(at===1042)assert.ok(state.perch);
   if(at===1814.97)assert.ok(state.charge);
   if(at===1815.55)assert.ok(state.landing);
   await artReady(page);
   await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
   results.push({at,name,state});console.log(name,state.badges);
  }
  for(const side of ['rad','dire','all'])for(const z of [2,4,8]){
   const state=await sample(page,134.8,side,z);
   assert.equal(state.width,393);assert.equal(state.zoom,z);
   assert.equal(state.moves.length,side===state.team||side==='all'?1:0);
   await artReady(page);
  }
  await sample(page,134.8,'all',4);await page.locator('#mapLayers').tap();
  const toggle=page.locator('#quickLayers [data-layer="flights"]');
  await toggle.tap();assert.equal(await page.locator('.marker.battleWaveform').count(),0);
  await toggle.tap();await page.locator('#mapLayers').tap();
  const clocks=await clock(page,[134.8,549.4,1029.69,1042]);
  await page.close();
  for(const [id,at,name] of [['9168539206',2348.4,'12-shard-during-roar'],['9166599963',2087.8,'13-illusion-copy']]){
   if(!fs.existsSync(path.join(dir,id+'.json')))continue;
   const extra=await pageFor(browser,id),state=await sample(extra,at,'all',4);
   if(name.startsWith('12'))assert.ok(state.stunned&&state.badges.some(([k])=>k==='str'));
   else assert.match(state.copy,/naga_siren/);
   await artReady(extra);await extra.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
   results.push({at,name,state});await extra.close();console.log(name,state.badges);
  }
  assert.deepEqual(errors,[]);console.log('PASS',results.length,'screenshots, 9 zoom/side combinations, clock checks',clocks);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({clocks,results},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
