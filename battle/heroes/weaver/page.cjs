// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-weaver.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const cases=[
 ['9166249995',3.25,'01-before-fade',4],['9166249995',4.15,'02-invisible-countdown',4],
 ['9166249995',261.30,'03-swarm-flights',2],['9166249995',262.12,'04-swarm-and-shukuchi',4],
 ['9166249995',263.7,'05-swarm-only',4],['9166249995',1145.99,'06-shard-shukuchi-hit',4],
 ['9166565166',2083.36,'07-buyback-rewind',1],['9169339888',2288.99,'08-ally-rewind',2],
 ['9169339888',2166.93,'09-short-ally-landing',4]
];
const swarm='weaver_the_swarm',shuk='weaver_shukuchi',lapse='weaver_time_lapse',ally=lapse+'_ally';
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
const visibility=(page,time,side,z)=>page.evaluate(({time,side,z})=>{
 stop();setView(side);selectHero(null);seek(time);setZoom(z);
 const actor=data.heroNames.indexOf('weaver'),s=battle.at(time,side),m=s.moves.find(x=>x.rewind),
  p=time===263.7?battle.hero(data.heroNames.indexOf('pudge'),Math.round(time*1000),side):
   m?.dest??battle.hero(actor,Math.round(time*1000),side);
 if(p&&z>1){
  const focus=m?.ally&&z===2?[(m.origin[0]+p[0])/2,(m.origin[1]+p[1])/2]:p;
  const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
 }
 const badges=[...s.badges].flatMap(([j,ms])=>ms.filter(m=>m.detail?.startsWith('weaver-')).map(m=>[j,m]));
 const tile=document.querySelector('#mapTiles');
 const sh=document.querySelector('.marker.battleShukuchi .mapPortrait');
 const canvas=document.querySelector('#battleCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let rewindPixels=0;
 for(let i=0;i<rgba.length;i+=4)
  if(rgba[i+3]>140&&rgba[i]>=85&&rgba[i]<=118&&rgba[i+1]>225&&rgba[i+2]>=192&&rgba[i+2]<=216)rewindPixels++;
 return {badges,zoom,id:data.id,actor,p,m,rewindPixels,portraitAlpha:sh?getComputedStyle(sh).opacity:null,
  swarm:s.flights.filter(f=>f.key==='weaver_the_swarm').length,
  hits:s.hits.filter(h=>h.key==='weaver_shukuchi'),
  casts:s.casts.filter(c=>c.key.startsWith('weaver_')),width:document.documentElement.scrollWidth,
  tile:!!tile&&!tile.hidden,team:data.teams[actor]===2?'rad':'dire'};
},{time,side,z});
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
function check(stem,s){
 const badges=k=>s.badges.filter(([,r])=>r.detail==='weaver-'+k);
 if(stem.startsWith('01'))assert.ok(!s.portraitAlpha&&!badges('shukuchi').length);
 if(stem.startsWith('02'))assert.ok(Number(s.portraitAlpha)<1&&badges('shukuchi')[0][1].remaining);
 if(stem.startsWith('03'))assert.equal(s.swarm,12);
 if(stem.startsWith('04'))assert.ok(badges('shukuchi').length&&badges('swarm').length);
 if(stem.startsWith('05'))assert.ok(!badges('shukuchi').length&&badges('swarm').length);
 if(stem.startsWith('06'))assert.ok(s.hits.length);
 if(stem.startsWith('07'))assert.ok(s.m?.key===lapse&&s.rewindPixels>100,s.rewindPixels+' rewind pixels');
 if(stem.startsWith('08')||stem.startsWith('09')){
  assert.ok(s.m?.key===ally&&s.casts.some(c=>c.key===ally&&c.aim)&&s.rewindPixels>0);
  assert.ok((stem.startsWith('09'))===(Math.hypot(s.m.origin[0]-s.m.dest[0],s.m.origin[1]-s.m.dest[1])<48));
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  let page,id;
  for(const [match,t,stem,z] of cases){
   if(id!==match){if(page)await page.close();page=await pageFor(browser,match);id=match}
   const s=await visibility(page,t,'all',z);check(stem,s);assert.equal(s.width,393);
   await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   results.push({id,t,stem,state:s});
   console.log(stem,'ok',s.badges.map(([j,r])=>[j,r.detail,r.remaining]));
  }
  if(page)await page.close();
  page=await pageFor(browser,'9169339888');
  await visibility(page,2288.99,'all',2);
  await page.locator('#mapLayers').tap();
  const toggle=page.locator('#quickLayers [data-layer="flights"]');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');await toggle.tap();
  assert.equal(await page.evaluate(()=>battle.at(seekTime,view).moves.filter(x=>x.rewind).length),0);
  await toggle.tap();await page.locator('#mapLayers').tap();
  let matrix=0;
  for(const z of [2,4,8])for(const side of ['rad','dire','all']){
   const s=await visibility(page,2288.99,side,z);
   assert.equal(s.zoom,z);assert.equal(s.width,393);
   if(side===s.team||side==='all')assert.ok(s.m?.key===ally&&s.rewindPixels>0);
   else assert.ok(!s.m);
   await artReady(page);matrix++;console.log("zoom/view",z,side,"tiles",s.tile);
  }
  const clocks=await clock(page,[2166.9,2288.98,2490.9]);
  assert.deepEqual(errors,[]);
  console.log('Scopes × zoom:',matrix,'clock/rewind cases:',clocks);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({matrix,clocks,results},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
