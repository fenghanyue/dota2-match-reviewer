// Exercise #58 through the production portrait replay page, with local assets.
'use strict';
require('./build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [input,out]=process.argv.slice(2);
if(!input||!out)throw Error('Usage: node scripts/capture-battle-58.cjs <DEM exports> <screenshots>');
const web=path.resolve(__dirname,'../web'),origin='http://localhost';
const {specialists}=require('./battle-tests/specialists.cjs');
const {install}=require('./battle-tests/page/observers.cjs');
const {byId}=specialists('page-58');
const groups=[...byId.values()].sort((a,b)=>a.rank-b.rank);
const cases=groups.flatMap(g=>g.cases);
const fields=groups.map(g=>g.fieldOrder);
const errors=[];
fs.mkdirSync(out,{recursive:true});
async function open(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await install(page,groups.map(group=>group.observe));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(input,id+'.json'),contentType:'application/json'});
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
async function inspect(page,seconds,focus,capture){
 return page.evaluate(({seconds,focus,capture,fields})=>{
  const t=Math.round(seconds*1000),slot=data.heroNames.indexOf(focus), prefix=focus+'_';
  const observers=window.battlePageObservers.map(init=>init());
  const privateLayers=new Set(observers.flatMap(o=>o.layers));
  const list=['casts','areas','moves','hits','flights','projectiles',...privateLayers];
  const select=(s,k)=>Array.isArray(s[k])?s[k].filter(q=>q.key?.startsWith(prefix)||(privateLayers.has(k)&&!q.key)):
    s[k] instanceof Map?[...s[k]]:s[k]??null;
  const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify(list.map(k=>select(s,k)));};
  const arrange=(side,z)=>{
   setView(side);seek(seconds);setZoom(z);
   const s=battle.at(seconds,side);
   const anchors=Object.assign({},...observers.map(o=>o.camera?.(s,slot,prefix)));
   const p=anchors.first??s.areas.find(a=>a.key?.startsWith(prefix))?.point??anchors.middle??
     s.casts.find(a=>a.key?.startsWith(prefix))?.point??anchors.last??battle.hero(slot,t,side);
   if(p){const [x,y]=pos(...p);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();}
   if(zoom!==z)throw Error('unexpected zoom '+zoom);
  };
  stop();selectHero(null);
  let combinations=0,speeds=0;
  if(capture){
   for(const side of ['all','rad','dire'])for(const z of [2,4,8]){arrange(side,z);combinations++;}
   const own=Object.getOwnPropertyDescriptor(performance,'now'),raf=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
   let now=0,cb;
   const tick=d=>{const f=cb;cb=null;if(!f)throw Error('missing animation frame');f(now+=d);};
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
    window.requestAnimationFrame=f=>{cb=f;return 1;};window.cancelAnimationFrame=()=>{cb=null;};
    arrange('all',4);const expected=snap();
    for(const rate of [.25,1,2]){
     speed=rate;seek(seconds-.3);play();tick(180/rate);stop();
     const paused=snap();now+=300;if(cb||snap()!==paused)throw Error('pause changed scene');
     play();tick((seconds-seekTime)*1000/rate);stop();
     if(Math.abs(seconds-seekTime)>1e-6||snap()!==expected)throw Error('playback differs from seeking '+seconds+' @ '+rate);
     seek(seconds+1);setView('rad');setView('all');seek(seconds);
     if(snap()!==expected)throw Error('rewind differs from seeking');speeds++;
    }
   }finally{
    stop();speed=1;
    if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
    window.requestAnimationFrame=raf;window.cancelAnimationFrame=cancel;
   }
  }
  arrange('all',5);
  const details=observers.map((o,i)=>[fields[i],o.fields()]).sort(([a],[b])=>a-b);
  return {combinations,speeds,scene:JSON.parse(snap()),focus:slot,...Object.assign({},...details.map(([,row])=>row))};
 },{seconds,focus,capture,fields});
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
  let p,active;
  for(const [id,sec,label,hero] of cases){
   if(process.env.MATCH58&&process.env.MATCH58!==id)continue;
   if(id!==active){if(p)await p.close();p=await open(br,id);active=id;}
   {
    const info=await inspect(p,sec,hero,true);assert.ok(info.focus>=0,hero+' not in '+id);
    if(!process.env.BASELINE58)byId.get(hero).verify(label,info);
    await p.waitForFunction(()=>!!document.querySelector('.map-bg')?.naturalWidth&&[...document.images].every(i=>i.complete),null,{timeout:30000});
    await p.screenshot({path:path.join(out,label+'.png'),animations:'disabled'});
    results.push({id,sec,label,...info});console.log('PASS',id,sec,label,info.combinations,info.speeds);
   }
  }
  if(p)await p.close();
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
