// The same mobile replay.html loaded by the Android WebView.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../web'),dir=process.argv[2],dest=process.argv[3];
assert.ok(dir&&dest);
(async()=>{
 let current='9165199984';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  fs.mkdirSync(dest,{recursive:true});
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
   if(url.origin!=='http://localhost'||!file.startsWith(root+path.sep))return route.abort();
   if(url.pathname==='/data/replay.json')return route.fulfill({path:path.resolve(dir,current+'.json'),contentType:'application/json'});
   if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  const open=async(id,t)=>{current=id;await page.goto('http://localhost/replay.html?t='+t);await page.waitForSelector('#roster button',{timeout:60000})};
  const lens=(t,around,z=4,side='all')=>page.evaluate(({t,around,z,side})=>{
   stop();setView(side);seek(t);setZoom(z);
   const j=data.heroNames.indexOf(around),scene=battle.at(t,view);
   const q=around==='jar'?(scene.areas.find(a=>a.key==='shadow_shaman_urnaconda'&&a.unit)?.point??
    scene.flights.find(f=>f.key==='shadow_shaman_urnaconda')?.head):battle.hero(j,Math.round(t*1000),side);
   if(q&&z>1){const [u,v]=pos(...q);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
   return {j,view,zoom,marks:[...scene.badges],channels:scene.channels,hits:scene.hits,areas:scene.areas,flights:scene.flights};
  },{t,around,z,side});
  const shot=async(name,t,a,z,side)=>{
   const result=await lens(t,a,z,side);
   await page.waitForFunction(()=>{const c=document.querySelector('#mapTiles');return c&&!c.hidden&&
    [...document.images].every(i=>i.complete)&&c.getContext('2d').getImageData(c.width*.5,c.height*.5,1,1).data[3]===255});
   await page.screenshot({path:path.join(dest,name+'.png')});return result;
  };
  await open('9165199984',83.36);
  await shot('01-fowl-play',84.5,'shadow_shaman');
  await shot('02-shackles-oracle',132.6,'oracle');
  await shot('03-serpent-wards',789,'shadow_shaman');
  await shot('04-hex-monkey-king',828.5,'monkey_king');
  await shot('05-ether-shock',1142.88,'shadow_shaman');
  await open('9165249190',1775.6);
  await shot('06-allied-invoker-shackles',1775.65,'invoker');
  await shot('07-enemy-riki-shackles',1742.2,'riki');
  for(const side of ['all','rad','dire'])for(const z of [2,4,8]){
   const s=await lens(1775.65,'invoker',z,side);assert.deepEqual([s.view,s.zoom],[side,z]);
  }
  await open('9166399965',1976.4);
  await shot('08-urn-flight',1976.45,'jar');
  await shot('09-urn-impact-and-wards',1976.9,'jar');
  const test=await page.evaluate(()=>{
   stop();setView('all');
   const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
   const saved=Object.getOwnPropertyDescriptor(performance,'now');let t=0,frame;
   const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify([s.areas,s.flights,s.channels,[...s.badges]])};
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>t});
    window.requestAnimationFrame=f=>{frame=f;return 1};window.cancelAnimationFrame=()=>{frame=null};
    for(const now of [1976.45,1976.9,1977.2])for(const rate of [.25,1,2]){
     seek(now);const expected=snap();seek(now-.5);speed=rate;play();if(!frame)return 'clock not started';
     t+=500/rate;frame(t);stop();if(snap()!==expected)return 'clock '+now+'/'+rate;
     seek(now+4);seek(now);if(snap()!==expected||frame)return 'pause or seek '+now;
    }
    seek(1976.45);battle.p.overrides['skill:shadow_shaman_urnaconda']=false;
    if(battle.at(1976.45,view).flights.some(x=>x.key==='shadow_shaman_urnaconda'))return 'shard filter';
    delete battle.p.overrides['skill:shadow_shaman_urnaconda'];return 'OK';
   }finally{window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
    if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;}
  });
  assert.equal(test,'OK');
  await open('9169499873',4271.3);
  await shot('10-ward-shackles-shock',4271.3,'disruptor');
  assert.deepEqual(errors,[]);console.log('PASS mobile, 10 production screenshots, three views × three zooms and 9 playback variants');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
