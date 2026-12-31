// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-earth-spirit.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const esStone='earth_spirit_stone_caller',esSmash='earth_spirit_boulder_smash',
 esRoll='earth_spirit_rolling_boulder',esGrip='earth_spirit_geomagnetic_grip',
 esMag='earth_spirit_magnetize',esPetrify='earth_spirit_petrify';
const cases=[
 ['9166522945',19.65,'01-roll-prep',5,'earth_spirit'],
 ['9166522945',20.32,'02-roll-midstone',5,'earth_spirit'],
 ['9166522945',806.25,'03-magnetize-spread',4,'necrolyte'],
 ['9166522945',911.48,'04-roll-stone-stun',5,'necrolyte'],
 ['9166522945',2291.60,'05-stone-kick-pull',5,'earth_spirit'],
 ['9166522945',2305.38,'06-self-petrify-kick',5,'earth_spirit'],
 ['9166522945',2337.05,'07-pull-ally-lion',5,'lion'],
 ['9166522945',2385.50,'08-petrify-kick-riki',5,'riki'],
 ['9166522945',2386.95,'09-petrify-riki-explode',5,'riki'],
 ['9166522945',2839.50,'10-lvl25-self-magnetize',4,'earth_spirit'],
 ['9169039906',999.75,'11-cross-magnetize-silence',4,'earth_spirit'],
 ['9169999992',2121.48,'12-cross-aoe-magnetize',4,'earth_spirit']
];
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
   [...s.earthSpiritStates],s.earthSpiritFlows,s.moves.filter(m=>m.key.startsWith('earth_spirit_')),
   s.areas.filter(a=>a.key.startsWith('earth_spirit_')),s.hits.filter(h=>h.key.startsWith('earth_spirit_'))])};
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
async function observe(page,time,side,z,focus){
 return page.evaluate(({time,side,z,focus})=>{
  stop();setView(side);selectHero(null);seek(time);setZoom(z);
  const t=Math.round(time*1000),s=battle.at(time,side);
  const point=s.areas.find(a=>a.key===focus)?.point??battle.hero(data.heroNames.indexOf(focus),t,side);
  if(point){
   const [x,y]=pos(...point);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  const timers=Array.from(document.querySelectorAll('.esTimer > [aria-label]'),e=>({
   text:e.getAttribute('aria-label'),digit:e.querySelector('b')?.textContent||null,
   image:e.querySelector('img')?.getAttribute('src')||null
  }));
  const preps=Array.from(document.querySelectorAll('.battleEsPrep > [aria-label]'),e=>({
   text:e.getAttribute('aria-label'),digit:e.querySelector('b')?.textContent||null
  }));
  const petrifiedPins=document.querySelectorAll('.marker.battlePetrified').length;
  return {z:zoom,width:innerWidth,timers,preps,petrifiedPins,
   areas:s.areas.filter(a=>a.key.startsWith('earth_spirit_')),
   flows:s.earthSpiritFlows,
   moves:s.moves.filter(m=>m.key.startsWith('earth_spirit_')),
   hits:s.hits.filter(h=>h.key.startsWith('earth_spirit_')),
   states:[...s.earthSpiritStates.values()]};
 },{time,side,z,focus});
}
function check(i,v){
 assert.equal(v.width,393);
 if(i===0)assert.ok(v.flows.some(f=>f.mode===0&&f.phase==='prep')&&v.preps.length===1);
 if(i===1)assert.ok(v.flows.some(f=>f.mode===0&&f.enhanced&&f.stoneAt===20267));
 if(i===2)assert.ok(v.areas.some(a=>a.key===esMag&&a.radius===600&&a.secondary)&&v.timers.some(t=>t.text.startsWith('磁化')&&Number(t.digit)>=5.8));
 if(i===3)assert.ok(v.flows.some(f=>f.mode===0&&f.enhanced)&&v.timers.some(t=>t.text.startsWith('翻滚眩晕')));
 if(i===4)assert.ok(v.flows.some(f=>f.mode===1)&&v.flows.some(f=>f.mode===2));
 if(i===5)assert.ok(v.moves.some(m=>m.key===esSmash&&m.self&&m.castType===8&&!m.ended)&&v.areas.some(a=>a.key===esPetrify&&a.radius===450));
 if(i===6)assert.ok(v.moves.some(m=>m.key===esGrip&&m.ally));
 if(i===7)assert.ok(v.petrifiedPins>=1&&v.timers.some(t=>t.text.startsWith('石化'))&&v.moves.some(m=>m.key===esSmash&&!m.ended));
 if(i===8)assert.ok(v.areas.some(a=>a.key===esPetrify&&a.radius===450)&&v.moves.some(m=>m.key===esSmash&&!m.ended));
 if(i===9)assert.ok(v.timers.some(t=>t.text.startsWith('磁化自身')));
 if(i===10)assert.ok(v.timers.filter(t=>t.text.startsWith('磁化沉默')).length>=2);
 if(i===11)assert.ok(v.areas.some(a=>a.key===esMag&&a.radius===660&&a.secondary));
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  let page,id;
  for(const [i,[match,t,stem,z,focus]] of cases.entries()){
   if(id!==match){if(page)await page.close();page=await pageFor(browser,match);id=match;}
   const v=await observe(page,t,'all',z,focus);check(i,v);await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   results.push({id,t,stem,timers:v.timers,preps:v.preps,petrifiedPins:v.petrifiedPins,
    flows:v.flows.length,moves:v.moves.length,areas:v.areas.length});
   console.log(stem,'ok','timers:',v.timers.map(s=>s.text),'preps:',v.preps.map(s=>s.text));
  }
  await page.close();page=await pageFor(browser,'9166522945');
  let matrix=0;
  for(const z of [2,4,8])for(const side of ['all','rad','dire']){
   const v=await observe(page,806.25,side,z,'necrolyte');assert.equal(v.z,z);
   assert.ok(v.states.some(s=>s.mode===0));await artReady(page);matrix++;
  }
  await page.locator('#mapLayers').tap();
  const stateFlag=page.locator('#quickLayers [data-layer="states"]');
  assert.equal(await stateFlag.getAttribute('aria-pressed'),'true');
  await stateFlag.tap();assert.equal(await page.locator('.esTimer').count(),0);
  await stateFlag.tap();assert.ok(await page.locator('.esTimer').count()>0);
  await page.locator('#mapLayers').tap();
  // Skill filter toggle on Magnetize
  const filtered=await page.evaluate(()=>{
   battle.p.overrides['skill:earth_spirit_magnetize']=false;renderMap();
   const off=document.querySelectorAll('.esTimer0').length;
   battle.p.overrides['skill:earth_spirit_magnetize']=true;renderMap();
   const on=document.querySelectorAll('.esTimer0').length;
   return {off,on};
  });
  assert.equal(filtered.off,0);assert.ok(filtered.on>0);
  const clocks=await clock(page,[19.65,20.32,806.25,2291.60,2305.38,2386.95]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({matrix,clocks,filtered,results},null,2));
  console.log('Zoom/views:',matrix,'pause/rates/reverse:',clocks,'skillFilter:',filtered);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
