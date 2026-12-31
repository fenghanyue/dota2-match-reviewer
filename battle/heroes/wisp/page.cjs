// Production replay viewport screenshots; requires actual original DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [repo='/tmp/io',dir='/tmp/io-release',out='/tmp/io-relocate-images',mode='verify']=process.argv.slice(2);
let origin;const key='wisp_relocate',web=path.resolve(repo,'web'),errors=[],frames=[];
fs.mkdirSync(out,{recursive:true});
const types={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
function serve(){
 const local=http.createServer((req,res)=>{
  let p;
  try{p=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{res.writeHead(400).end();return}
  const imported=p.match(/^\/import\/(\d+)\/replay\.json$/);
  const f=imported?path.resolve(dir,imported[1]+'.json'):path.resolve(web,'.'+p);
  if(!imported&&!f.startsWith(web+path.sep)){res.writeHead(403).end();return}
  fs.stat(f,(err,st)=>{
   if(err||!st.isFile()){res.writeHead(404).end();return}
   res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Content-Length':st.size});
   const file=fs.createReadStream(f);res.on('close',()=>file.destroy());file.on('error',()=>res.destroy());file.pipe(res);
  });
 });
 return new Promise((resolve,reject)=>local.once('error',reject).listen(0,'127.0.0.1',()=>{origin='http://127.0.0.1:'+local.address().port;resolve(local)}));
}
async function load(browser,id){
 const input=path.join(dir,id+'.json');
 assert(fs.statSync(input).size>1_000_000,'real replay export '+id);
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('录像读取失败'))errors.push(m.text());});
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id&&document.querySelectorAll('#roster button').length>=10,id,{timeout:55000});
 return page;
}
async function ready(page){
 await page.waitForFunction(()=>{
  if(![...document.images].every(i=>i.complete))return false;
  const bg=document.querySelector('.map-bg'),src=document.querySelector('#mapTiles');
  if(!bg?.naturalWidth||!src)return false;
  if(src.hidden)return zoom<1.5||zoom*devicePixelRatio*document.querySelector('.map').clientWidth<=1100;
  if(!src.width||!src.height)return false;
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data;
  for(let y=3;y<c.height-3;y+=37)for(let x=3;x<c.width-3;x+=37)if(rgba[4*(y*c.width+x)+3]!==255)return false;
  return true;
 },null,{polling:120,timeout:25000});
}
async function meta(page){
 return page.evaluate(()=>{
  const actor=data.heroNames.indexOf('wisp'),team=data.teams[actor]===2?'rad':'dire';
  return {id:data.id,actor,team,names:data.heroNames,rows:data.battle?.relocates??[]};
 });
}
const rowNear=(p,phase,ms,window=160)=>p.rows.find(r=>r[3]===phase&&r[4]===p.actor&&Math.abs(r[0]-ms)<=window);
async function pose(page,ms,side='all',z=1,focus='io'){
 return page.evaluate(({ms,side,z,focus})=>{
  stop();setView(side);selectHero(null);seek(ms/1000);setZoom(z);
  const j=data.heroNames.indexOf('wisp'),s=battle.at(ms/1000,side),c=s.channels.find(x=>x.key==='wisp_relocate');
  const rel=s.relocates??[],io=battle.hero(j,ms,side);
  const anchor=Array.isArray(focus)?focus:focus==='return'?rel.find(x=>x.phase===2)?.origin:
   focus==='dest'?c?.dest:focus==='arrival'?rel.find(x=>x.phase===3||x.phase===1)?.dest:io;
  if(z>1&&anchor){const [u,v]=pos(...anchor);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
  const labels=[...document.querySelectorAll('#battleLabels .battleLabel')].map(e=>[e.textContent,e.getAttribute('style')]);
  const bars=[...document.querySelectorAll('.battleRelocatePrep [role="progressbar"]')].map(e=>[e.getAttribute('aria-label'),e.getAttribute('aria-valuenow')]);
  return {ms,id:data.id,side,z:zoom,viewport:[document.documentElement.clientWidth,document.documentElement.scrollWidth],c,rel,io,labels,bars,
    casts:s.casts.filter(x=>x.key==='wisp_relocate'),tethers:s.connections.filter(x=>x.key==='wisp_tether'),
    spirits:[...(s.spirits??s.ioSpirits??[])],overcharge:s.ioOvercharge instanceof Map?[...s.ioOvercharge.values()]:s.ioOvercharge};
 },{ms,side,z,focus});
}
async function grab(page,stem,ms,z=1,focus){
 await page.bringToFront();
 const state=await pose(page,ms,'all',z,focus);assert.deepEqual(state.viewport,[393,393]);assert.equal(state.z,z);
 await ready(page);await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
 frames.push({stem,state});console.log(stem,ms,state.bars,state.rel.map(x=>[x.phase,x.passenger,x.remaining]),state.labels.filter(x=>/返回|目的地|传送到达|过载/.test(x[0])));
 return state;
}
async function touch(page,ms){
 await page.bringToFront();await pose(page,ms);
 const box=await page.locator('.map').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 const client=await page.context().newCDPSession(page);
 const touch=(type,...dist)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:dist.map((dx,id)=>({x:x+dx,y,id:id+1}))});
 await touch('touchStart',-12,12);
 for(const d of [24,48,96]){await touch('touchMove',-d,d);await page.waitForFunction(z=>Math.abs(zoom-z)<.05,d/12,{timeout:4000})}
 await touch('touchEnd');await page.locator('#zoomMap').tap();assert.equal(await page.evaluate(()=>zoom),1);
 await page.locator('#seek').evaluate((e,t)=>{e.value=String(t/1000);e.dispatchEvent(new Event('input',{bubbles:true}));},ms);
 assert(Math.abs((await page.evaluate(()=>seekTime))*1000-ms)<51);
 await page.locator('#speed').tap();await page.getByRole('button',{name:'0.25×',exact:true}).tap();
 await page.locator('#play').tap();await page.waitForFunction(t=>1000*seekTime>t+15,ms,{timeout:5000});await page.locator('#play').tap();
 const paused=await page.evaluate(()=>seekTime);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>seekTime),paused);
 await client.detach();
}
async function filter(page,ms){
 await page.bringToFront();await pose(page,ms,'all',2,'return');
 const gets=()=>page.evaluate(()=>battle.at(seekTime,view).relocates.some(x=>x.phase===2));
 assert(await gets());
 await page.locator('#mapLayers').tap();
 const toggle=page.locator('#quickLayers [data-layer="areas"]');
 assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 await toggle.tap();assert.equal(await toggle.getAttribute('aria-pressed'),'false');
 assert(!await gets(),'return location overlay must follow the area setting');
 await toggle.tap();assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 await page.locator('#mapLayers').tap();assert(await gets());
}
async function rewind(page,times){
 const check=await page.evaluate(times=>{
  const backup=[performance.now,window.requestAnimationFrame,window.cancelAnimationFrame];
  const own=Object.getOwnPropertyDescriptor(performance,'now');let now=0,cb=null,cases=0;
  const stable=()=>{
   const s=battle.at(seekTime,view);
   return JSON.stringify([Math.round(seekTime*1000),s.relocates,s.channels.filter(x=>x.key==='wisp_relocate'),
    [...document.querySelectorAll('#battleLabels .battleRelocatePrep,#battleLabels .battleLabel')].map(x=>x.textContent).sort()]);
  };
  const tick=dt=>{const f=cb;cb=null;if(!f)throw Error('missing frame');now+=dt;f(now)};
  try{
   stop();setView('all');selectHero(null);setZoom(1);
   Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
   for(const end of times.map(x=>x/1000)){
    seek(end);const fixed=stable();
    for(const rate of [.25,1,2]){
     speed=rate;seek(end-.5);play();tick(250/rate);stop();
     const pause=stable();now+=300;
     if(cb||pause!==stable()||seekTime<=end-.5||seekTime>end-.25+1e-6)throw Error('pause changed '+end);
     const from=seekTime;play();tick((end-from)*1000/rate);stop();
     if(seekTime<=from||seekTime>end+1e-6)throw Error('resume clock '+end);
     const reached=seekTime,played=stable();seek(reached);if(stable()!==played)throw Error('same clock differs');
     setView('rad');seek(end+1);setView('dire');setView('all');seek(end);
     if(stable()!==fixed)throw Error('rewind differs '+end);
     cases++;
    }
   }
  }finally{
   stop();speed=1;window.requestAnimationFrame=backup[1];window.cancelAnimationFrame=backup[2];
   if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
  }
  return cases;
 },times);
 assert.equal(check,times.length*3);
}
async function main(){
 const executablePath=process.env.CHROME_BIN;
 const server=await serve();
 let browser;
 try{browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],headless:true});}catch(e){server.close();throw e;}
 try{
  const A=await load(browser,'9168079887'),a=await meta(A);
  assert(a.actor>=0&&a.rows.length);
  if(mode==='scan'){console.log(JSON.stringify(a));return;}
  const solo=rowNear(a,1,632433);assert(solo&&solo[5]===-1);
  const channel=a.rows.find(r=>r[3]===0&&r[2]===solo[2]);assert(channel);
  const before=await grab(A,'01-prep',channel[0]+Math.floor((channel[1]-channel[0])*.62),1);
  assert(before.c&&before.bars.length,'preparation bar visible');
  if(before.c.dest){
   await grab(A,'02-observed-destination',before.ms,4,'dest');
  }else{
   const confirmed=a.rows.find(r=>r[3]===0&&r[8]>0&&r[9]>0&&r[1]-r[0]>70);
   if(confirmed)await grab(A,'02-observed-destination',confirmed[0]+Math.floor((confirmed[1]-confirmed[0])*.7),4,'dest');
  }
  const outbound=await grab(A,'03-solo-outbound',solo[0]+160,2,'arrival');
  assert(outbound.rel.some(x=>x.phase===1&&x.passenger===null)&&!outbound.c);
  const home=await grab(A,'04-fixed-return-countdown',solo[0]+4000,4,'return');
  assert(home.rel.some(x=>x.phase===2&&x.remaining>0));
  const release=rowNear(a,3,644433);assert(release);
  const homeEnd=await grab(A,'05-return',release[0]+180,4,'arrival');
  assert(homeEnd.rel.some(x=>x.phase===3)&&!homeEnd.rel.some(x=>x.phase===2&&x.cast===homeEnd.rel.find(x=>x.phase===3).cast));
  const interrupted=rowNear(a,0,1537633,320);assert(interrupted);
  const lifting=await grab(A,'07-before-interruption',interrupted[1]-110,4,'io');
  assert(lifting.c&&lifting.bars.length);
  const stopped=await grab(A,'08-after-interruption',interrupted[1]+140,4,'io');
  assert(!stopped.c&&!stopped.rel.some(x=>x.cast===interrupted[2]));
  const deathAway=a.rows.find(r=>r[3]===2&&Math.abs(r[0]-1298900)<110);
  assert(deathAway&&Math.abs(deathAway[1]-1302433)<160);
  await grab(A,'09a-return-point-before-death',deathAway[1]-220,4,deathAway.slice(6,8));
  const away=await grab(A,'09-death-clears-return',deathAway[1]+120,4,deathAway.slice(6,8));
  assert(!away.rel.some(x=>x.phase===2),'death clears return point');
  const chen=rowNear(a,1,2080867);if(chen)await grab(A,'10-chen-outbound-8x',chen[0]+155,8,'arrival');
  async function views(page,m,when){
   for(const side of ['rad','dire','all']){
    const seen=await pose(page,when,side);
    if(side==='all'||side===m.team)assert(seen.rel.length);
    else assert.equal(seen.rel.length,0,'enemy view revealed coordinates or passenger');
   }
  }
  await views(A,a,solo[0]+165);
  await filter(A,solo[0]+4000);
  await touch(A,before.ms);
  await rewind(A,[before.ms,solo[0]+165,release[0]+165,interrupted[1]+100]);
  await A.close();
  const B=await load(browser,'9168919860'),b=await meta(B);
  assert(b.actor>=0&&b.rows.length);
  const kunkka=rowNear(b,3,2369633);assert(kunkka&&b.names[kunkka[5]]==='kunkka');
  const rider=await grab(B,'06-kunkka-on-return',kunkka[0]+165,4,'arrival');
  assert(rider.rel.some(x=>x.phase===3&&x.passenger===kunkka[5]));
  assert(rider.labels.some(([t])=>t.includes('返回')),'return label visible');
  await views(B,b,kunkka[0]+165);
  await rewind(B,[kunkka[0]+165]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'evidence.json'),JSON.stringify(frames.sort((a,b)=>a.stem.localeCompare(b.stem)),null,2));
  console.log('PASS real Io Relocate viewport, three views, touches 2/4/8, .25/1/2 and reverse');
 }finally{try{await browser.close()}finally{server.close()}}
}
main().catch(e=>{console.error(e,errors);process.exitCode=1;});
