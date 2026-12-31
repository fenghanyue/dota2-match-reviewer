// Optional acceptance capture. Requires Playwright, Chromium and ffmpeg.
// Only this fixture driver knows the sample camera and clock.
'use strict';
require('./build-player.cjs').ensure();
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const [file='data/replay.json',dir='artifacts',samples]=process.argv.slice(2);
const out=path.resolve(dir),web=path.resolve(__dirname,'../web');
const origin='http://localhost';
const errors=[];
const {specialists}=require('./battle-tests/specialists.cjs');
const {testGestures}=require('./battle-tests/page/touch.cjs');
const video=require('./battle-tests/page/video.cjs');
const record=(page,client,tmp,at,name)=>video.record(page,client,tmp,at,name,out);
// WebP tiles are decoded asynchronously outside document.images.
async function waitForArtwork(page){
 await page.waitForFunction(()=>{
  if(![...document.images].every(i=>i.complete))return false;
  const c=document.querySelector('#mapTiles');
  if(!c||c.hidden)return true;
  const copy=document.createElement('canvas');
  copy.width=c.width;copy.height=c.height;
  const g=copy.getContext('2d',{willReadFrequently:true});
  g.drawImage(c,0,0);
  return g.getImageData(0,0,c.width,c.height).data.every((v,i)=>i%4!==3||v===255);
 },null,{polling:100});
}
async function openPlayer(browser,input){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),target=path.resolve(web,'.'+url.pathname);
   if(url.origin!==origin||!target.startsWith(web+path.sep))return route.abort();
   if(url.pathname==='/data/replay.json')return route.fulfill({path:input,contentType:'application/json'});
   if(!fs.existsSync(target))return route.fulfill({status:404});
   return route.fulfill({path:target});
  });
  return page;
}
function group(name){
 const {byId}=specialists('page-'+name);
 assert.ok(byId.size,'missing page tests '+name);
 return [...byId.values()].sort((a,b)=>(a.rank||0)-(b.rank||0));
}
async function run(name,context){
 for(const test of group(name))await test.capture(context);
}
async function samplesFor(name,context,rows){
 const {byKey,byId}=specialists('page-'+name);
 for(const row of rows){
  const test=byId.get(byKey.get(row[1]));
  assert.ok(test,'missing page test '+name+' '+row[1]);
  await test.capture(context,row);
 }
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'battle-'));
 const context={browser,samples,openPlayer,origin,waitForArtwork,out,file,tmp,testGestures,record,errors};
 try{
  if(file==='--aim'){
   assert.ok(samples,'node scripts/capture-battle.cjs --aim out-dir exported-samples-dir');
   await run('aim',context);
   assert.deepEqual(errors,[]);
   console.log('PASS Earth Spike single and triple launches, rewind and one ground strike hitting two heroes');
   return;
  }
  if(file==='--blocks'){
   assert.ok(samples,'node scripts/capture-battle.cjs --blocks out-dir exported-samples-dir');
   await run('blocks',context);
   assert.deepEqual(errors,[]);
   console.log('PASS Linken block, team privacy and backward seek');
   return;
  }
  if(file==='--connections'){
   assert.ok(samples,'node scripts/capture-battle.cjs --connections out-dir exported-samples-dir');
   await samplesFor('connection',context,require('./test-battle-connections.cjs').scenes);
   assert.deepEqual(errors,[]);
   console.log('PASS moving creep endpoints, team privacy and backward seeks');
   return;
  }
  if(file==='--targets'){
   assert.ok(samples,'node scripts/capture-battle.cjs --targets out-dir exported-samples-dir');
   await samplesFor('target',context,require('./test-battle-targets.cjs').cases);
   assert.deepEqual(errors,[]);
   console.log('PASS projectile choices, live targets, rewind and team visibility');
   return;
  }
  if(file==='--units'){
   assert.ok(samples,'node scripts/capture-battle.cjs --units out-dir exported-samples-dir');
   const units=group('units');
   await require('./battle-tests/page/units.cjs').capture(context,units.find(rule=>rule.landscape),units.filter(rule=>rule.capture));
   await run('objects',context);
   assert.deepEqual(errors,[]);
   console.log('PASS waves, pull, bounce targets, Spirit Bear, Ancestral Spirit and Firesnap Cookie');
   return;
  }
  if(file==='--innates'){
   assert.ok(samples,'node scripts/capture-battle.cjs --innates out-dir exported-samples-dir');
   await run('innates',context);
   assert.deepEqual(errors,[]);
   console.log('PASS innate counters, reverse seek, team privacy and detail sheet');
   return;
  }
  if(file==='--effects'){
   assert.ok(samples,'node scripts/capture-battle.cjs --effects out-dir exported-samples-dir');
   await require('./battle-tests/page/effects.cjs').capture(context,group('effects'));
   assert.deepEqual(errors,[]);
   console.log('PASS separate casts, shared area/caster captions, overlapping radii and fog');
   return;
  }
  await run('prototype',context);
 }finally{
  await browser.close();
  fs.rmSync(tmp,{force:true,recursive:true});
 }
}
main().catch(err=>{console.error(err);process.exitCode=1});
