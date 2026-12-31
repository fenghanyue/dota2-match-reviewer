// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-centaur.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const cases=[
 ['9166399965',112.867,'01-stomp-following',4],
 ['9166399965',113.1,'02-stomp-impact',4],
 ['9166399965',167.967,'03-double-edge',4],
 ['9166399965',606,'04-stampede-five',1],
 ['9166399965',1299,'05-stampede-three',1],
 ['9167530986',1629.6,'06-three-stuns',4],
 ['9167659908',2032.867,'07-shard-double-edge',2],
 ['9168709901',2791.7,'08-four-stuns',4],
 ['9168162408',1880.7,'09-empty-cart',4]
];
const stamp='centaur_stampede',stomp='centaur_hoof_stomp',edge='centaur_double_edge',mount='centaur_mount';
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
 const actor=data.heroNames.indexOf('centaur'),s=battle.at(time,side),p=battle.hero(actor,Math.round(time*1000),side);
 if(p&&z>1){const [x,y]=pos(...p);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap()}
 const badges=[...s.badges].flatMap(([j,ms])=>ms.filter(m=>m.detail?.startsWith('centaur-')).map(m=>[j,m]));
 const tile=document.querySelector('#mapTiles');
 return {badges,zoom,id:data.id,actor,p,areas:s.areas.filter(a=>a.key.startsWith('centaur_')),
  connections:s.connections.filter(c=>c.key==='centaur_mount'),hits:s.hits.filter(h=>h.key.startsWith('centaur_')),
  casts:s.casts.filter(c=>c.key.startsWith('centaur_')),width:document.documentElement.scrollWidth,
  tile:!!tile&&!tile.hidden,team:data.teams[actor]===2?'rad':'dire'};
},{time,side,z});
async function artReady(page){
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete)&&!!document.querySelector('.map-bg')?.naturalWidth&&
  (()=>{const c=document.querySelector('#mapTiles');if(!c||c.hidden)return true;
   const b=document.createElement('canvas');b.width=c.width;b.height=c.height;
   const ctx=b.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0);
   const pixels=ctx.getImageData(0,0,b.width,b.height).data;
   for(let x=8;x<b.width;x+=47)for(let y=8;y<b.height;y+=47)if(pixels[(y*b.width+x)*4+3]!==255)return false;
   return !!b.width;})(),null,{polling:120,timeout:25000});
}
async function clock(page,times){
 const n=await page.evaluate(times=>{
  const own=Object.getOwnPropertyDescriptor(performance,'now'),request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
  let now=0,cb=null,cases=0;
  const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify([Math.round(seekTime*1000),
   [...s.badges],s.areas,s.hits,s.casts,s.connections])};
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
 const badges=k=>s.badges.filter(([,r])=>r.detail==='centaur-'+k);
 if(stem.startsWith('01'))assert(s.areas.some(z=>z.key===stomp&&!z.impact&&z.radius>=325));
 if(stem.startsWith('02'))assert(s.areas.some(z=>z.key===stomp&&z.impact)&&badges('stun').length===2);
 if(stem.startsWith('03')||stem.startsWith('07')){
  assert(s.casts.some(z=>z.key===edge&&z.aim)&&s.hits.some(h=>h.key===edge));
  assert(s.hits.every(h=>h.key!==edge||h.target!==s.actor));assert(!s.areas.some(z=>z.key===edge));
 }
 if(stem.startsWith('04')||stem.startsWith('05'))assert.equal(badges('stampede').length,stem.startsWith('04')?5:3);
 if(stem.startsWith('06')||stem.startsWith('08'))assert.equal(badges('stun').length,stem.startsWith('06')?3:4);
 if(stem.startsWith('09'))assert.ok(badges('cart').length===1&&badges('stampede').length===0&&s.connections.length===0);
 if(stem.startsWith('10'))assert.ok(badges('passenger').length===1&&s.connections.length===1);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const rideId=process.env.CENTAUR_RIDE_ID,rideTime=Number(process.env.CENTAUR_RIDE_TIME);
  if(rideId&&Number.isFinite(rideTime))cases.push([rideId,rideTime,'10-confirmed-passenger',4]);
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
  page=await pageFor(browser,'9166399965');
  await visibility(page,112.867,'all',4);
  await page.locator('#mapLayers').tap();
  const toggle=page.locator('#quickLayers [data-layer="areas"]');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');await toggle.tap();
  assert.equal(await page.evaluate(()=>battle.at(seekTime,view).areas.filter(x=>x.key==='centaur_hoof_stomp').length),0);
  await toggle.tap();await page.locator('#mapLayers').tap();
  let matrix=0;
  for(const z of [2,4,8])for(const side of ['rad','dire','all']){
   const s=await visibility(page,113.1,side,z);
   assert.equal(s.zoom,z);assert.equal(s.width,393);
   if(side===s.team||side==='all')assert.ok(s.areas.some(r=>r.impact));
   await artReady(page);matrix++;
  }
  const clocks=await clock(page,[112.8,113.1,1299]);
  assert.deepEqual(errors,[]);
  console.log('Scopes × zoom:',matrix,'clock/rewind cases:',clocks);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({matrix,clocks,results},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
