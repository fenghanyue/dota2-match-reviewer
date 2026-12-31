// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-dazzle.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const poison='dazzle_poison_touch',grave='dazzle_shallow_grave',wave='dazzle_shadow_wave';
const cases=[
 ['9165559999',142.13,'01-poison-fan',4,'dazzle'],
 ['9165559999',623.30,'02-spirit-grave',4,'windrunner'],
 ['9165559999',626.17,'03-soul-return',4,'dazzle'],
 ['9165559999',626.44,'04-grave-cut-short',4,'windrunner'],
 ['9165559999',2055.10,'05-poison-hex',4,'lich'],
 ['9165559999',436.72,'06-shadow-wave',4,'dazzle'],
 ['9168899930',2153.38,'07-realm-body-moves',8,'dazzle'],
 ['9167749591',2482.21,'08-realm-second-match',8,'dazzle']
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
   [...s.dazzleStates],s.dazzleSpirits,s.hits,s.casts,s.areas])};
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
  stop();setView(side);seek(time);setZoom(z);
  const t=Math.round(time*1000),s=battle.at(time,side),sp=s.dazzleSpirits[0];
  let point=battle.hero(data.heroNames.indexOf(focus),t,side);
  if(sp?.body)point=[(sp.body[0]+sp.point[0])/2,(sp.body[1]+sp.point[1])/2];
  if(!point)point=s.hits.find(h=>h.key==='dazzle_shallow_grave')?.point;
  if(point){
   const [x,y]=pos(...point);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  const marks=[...document.querySelectorAll('.dazzleTimer [aria-label],.dazzleSpiritTimer [aria-label]')].map(e=>e.getAttribute('aria-label'));
  return {z:zoom,width:innerWidth,marks,spirits:s.dazzleSpirits,portraits:document.querySelectorAll('.dazzleSpiritPortrait').length,
   hits:s.hits.filter(h=>h.dazzle),casts:s.casts.filter(c=>c.key.startsWith('dazzle_')),
   flights:s.flights.filter(f=>f.key==='dazzle_poison_touch')};
 },{time,side,z,focus});
}
function check(i,v){
 assert.equal(v.width,393);
 if(i===0)assert.ok(v.flights.length>=2);
 if(i===1)assert.ok(v.casts.some(c=>c.key===grave&&c.spirit&&c.aim)&&v.portraits&&
   v.marks.some(m=>m.startsWith('薄葬'))&&v.marks.some(m=>m.startsWith('虚无投影')));
 if(i===2)assert.equal(v.spirits[0]?.phase,1);
 if(i===3)assert.ok(v.hits.some(h=>h.key===grave&&h.heal)&&!v.marks.some(m=>m.startsWith('薄葬')));
 if(i===4)assert.ok(v.marks.some(m=>m.includes('妖术'))&&v.portraits);
 if(i===5)assert.ok(v.hits.some(h=>h.key===wave&&h.heal)&&v.hits.some(h=>h.key===wave&&!h.heal));
 if(i>=6)assert.ok(v.spirits[0]?.phase===2&&v.casts.filter(c=>c.key==='dazzle_through_the_realm').length===1);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  let page,id;
  for(const [i,[match,t,stem,z,focus]] of cases.entries()){
   if(id!==match){if(page)await page.close();page=await pageFor(browser,match);id=match;}
   const v=await observe(page,t,'all',z,focus);check(i,v);await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   results.push({id,t,stem,v});console.log(stem,'ok',v.marks);
  }
  await page.close();page=await pageFor(browser,'9165559999');
  let matrix=0;
  for(const z of [2,4,8])for(const side of ['all','rad','dire']){
   const v=await observe(page,623.30,side,z,'windrunner');assert.equal(v.z,z);
   await artReady(page);matrix++;
  }
  await observe(page,623.30,'all',4,'dazzle');
  await page.locator('#mapLayers').tap();
  const flag=page.locator('#quickLayers [data-layer="states"]');assert.equal(await flag.getAttribute('aria-pressed'),'true');
  await flag.tap();assert.equal(await page.locator('.dazzleTimer,.dazzleSpiritPortrait').count(),0);
  await flag.tap();
  await page.locator('#mapLayers').tap();
  const clocks=await clock(page,[623.30,626.17,626.44,2055.10]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({matrix,clocks,results},null,2));
  console.log('Zoom/views:',matrix,'pause/rates/reverse:',clocks);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
