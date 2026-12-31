'use strict';
require('./build-player.cjs').ensure();
// The same imported replay route used by the Android WebView.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out,batch='all']=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-alchemist-breaker-dragon.cjs <exports> <screenshots> [ga|sb|dk]');
const web=path.resolve(__dirname,'../web'),origin='http://localhost',errors=[];
const {specialists}=require('./battle-tests/specialists.cjs');
const groups=[...specialists('page-trio').byId.values()].sort((a,b)=>a.rank-b.rank);
const cases=groups.flatMap(test=>test.cases).filter(r=>batch==='all'||batch===r[0]);
const report=[];
fs.mkdirSync(out,{recursive:true});
async function open(browser,id){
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
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
const scene=(page,opts)=>page.evaluate(({time,side,z,champ,key,field})=>{
 stop();setView(side);selectHero(null);seek(time);setZoom(z);
 const s=battle.at(time,side),actor=data.heroNames.indexOf(champ),set=s[field],rows=[...(set.values())].filter(r=>r.key===key);
 const focus=rows[0]?.point??rows[0]?.head??rows[0]?.origin??battle.hero(actor,Math.round(time*1000),side);
 if(focus&&z>1){const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap()}
 return {rows,actor,team:data.teams[actor],width:document.documentElement.scrollWidth};
},opts);
const testClock=(page,args)=>page.evaluate(({time,field,key})=>{
 const own=Object.getOwnPropertyDescriptor(performance,'now'),raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
 let clock=0,cb=null;
 const snap=()=>JSON.stringify([...battle.at(seekTime,view)[field].values()].filter(r=>r.key===key));
 const tick=d=>{const f=cb;cb=null;clock+=d;if(!f)throw Error('playback did not request frame');f(clock)};
 try{
  Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
  window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
  stop();setView('all');seek(time);const direct=snap();
  for(const rate of [.25,1,2]){
   speed=rate;seek(time-.18);play();tick(100/rate);stop();
   const paused=snap();clock+=120;
   if(cb||paused!==snap())throw Error('paused scene moved '+time);
   play();tick((time-seekTime)*1000/rate+.00001);stop();
   if(Math.abs(time-seekTime)>1e-6||snap()!==direct)throw Error('playback diverged '+time+' '+rate);
   setView('rad');seek(time+.7);setView('dire');setView('all');seek(time);
   if(snap()!==direct)throw Error('back-seek diverged '+time);
  }
 }finally{
  stop();speed=1;
  if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
  window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
 }
},args);
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 try{
  let page,last;
  for(const [hero,id,time,champ,name,key,field] of cases){
   if(last!==id){await page?.close();page=await open(browser,id);last=id;}
   let r;
   for(const side of ['rad','dire','all'])for(const z of [2,4,8]){
    r=await scene(page,{time,side,z,champ,key,field});
    assert.ok(r.width<=393,'portrait overflow');
   }
   assert.ok(r.rows.length,id+' '+time+' '+field+' '+key);
   await scene(page,{time:time+.8,side:'all',z:4,champ,key,field});
   const before=await scene(page,{time,side:'all',z:4,champ,key,field});
   assert.deepEqual(before.rows,r.rows,'seek changed effect');
   await testClock(page,{time,field,key});
   await page.waitForFunction(()=>document.querySelector('.map-bg')?.naturalWidth>0,null,{timeout:30000});
   await page.waitForTimeout(230);
   await page.screenshot({path:path.join(out,hero+'-'+name+'.png')});
   report.push({id,time,name,zoom:4,views:3,checks:9,playbackCases:3});
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,batch+'-capture.json'),JSON.stringify(report,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
