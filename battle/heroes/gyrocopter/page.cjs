// Playwright screenshots of the production replay page; screenshots omit personal handles.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../web'),dest=process.argv[3],dir=process.argv[2];
assert.ok(dir&&dest,'pass a directory containing the two fresh replay exports and a screenshot folder');
let input=path.resolve(dir,'9166249995.json');
const M='gyrocopter_homing_missile',C='gyrocopter_call_down',F='gyrocopter_flak_cannon';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--js-flags=--expose-gc']});
 try{
  fs.mkdirSync(dest,{recursive:true});
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
   if(url.origin!=='http://localhost'||!file.startsWith(root+path.sep))return route.abort();
   if(url.pathname==='/data/replay.json')return route.fulfill({path:input,contentType:'application/json'});
   if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  await page.goto('http://localhost/replay.html?t=218.833');
  await page.waitForSelector('#roster button',{timeout:60000});
  const data=await page.evaluate(({C,M,F})=>{
   const b=data.battle,n=r=>b.names[r[1]],slot=data.heroNames.indexOf('gyrocopter');
   const cast=b.casts.findIndex(r=>n(r)===C&&r[0]===1159567);
   const zones=b.regions.filter(z=>z[2]===cast).sort((l,r)=>l[10]-r[10]);
   return {zones,team:data.teams[slot]===2?'rad':'dire'};
  },{C,M,F});
  assert.equal(data.zones.length,3);
  const center=data.zones.reduce((p,r)=>[p[0]+r[4]/3,p[1]+r[5]/3],[0,0]);
  const lens=async(t,z,side,around)=>{
   return page.evaluate(({t,z,side,around,M,C,F})=>{
    stop();setView(side);seek(t);setZoom(z);
    const scene=battle.at(t,view),who=data.heroNames.indexOf('gyrocopter');
    const m=scene.missiles.filter(e=>e.key===M);
    const p=around??m[0]?.point??battle.hero(who,Math.round(t*1000),side);
    if(z>1&&p){const [u,v]=pos(...p);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
    return JSON.parse(JSON.stringify({m,zoom,view,areas:scene.areas.filter(e=>e.key===C),hits:scene.hits.filter(e=>e.key===C||e.key===M),
     captions:[...document.querySelectorAll('.battleLabel')].map(e=>e.textContent),
     flak:scene.casts.filter(e=>e.key===F)}));
   },{t,z,side,around,M,C,F});
  };
  const shot=async(name,t,z=4,side='all',around)=>{
   const state=await lens(t,z,side,around);
   await page.waitForFunction(()=>{
    const c=document.querySelector('#mapTiles');
    if(!c||c.hidden)return false;
    const x=c.getContext('2d');
    return [...document.images].every(i=>i.complete)&&[.2,.5,.8].every(v=>x.getImageData(c.width*v,c.height*.5,1,1).data[3]===255);
   },null,{timeout:60000});
   await page.screenshot({path:path.join(dest,name+'.png')});
   return state;
  };
  const waiting=await shot('01-missile-waiting',221.25);
  assert.ok(waiting.m.some(x=>!x.moving&&x.dest));
  const moving=await shot('02-missile-chasing',222);
  assert.ok(moving.m.some(x=>x.moving&&x.dest));
  assert.notDeepEqual(moving.m[0].point,waiting.m[0].point);
  const hit=await shot('03-missile-hit',223.55,4,'all',moving.m[0].dest);
  assert.ok(hit.hits.some(x=>x.key===M));assert.ok(!hit.m.some(m=>m.handle===moving.m[0].handle));
  for(const [i,r] of data.zones.entries()){
   const state=await shot('0'+(6+i)+'-blast-'+(i+1),(r[10]+100)/1000,4,'all',center);
   assert.ok(state.areas.some(x=>x.cast===r[2]&&!x.warning&&x.radius===r[6]&&x.point[0]===r[4]));
   assert.ok(state.hits.some(x=>x.key===C),'each observed target flash is present after its own wave');
   if(!i)assert.equal(state.areas.filter(x=>x.cast===r[2]).length,3);
  }
  const flak=await shot('09-flak-release',1293.18,4);
  assert.ok(flak.flak.length&&flak.captions.some(s=>s.includes('高射火炮')));
  assert.ok(!(await lens(1294.1,4,'all')).flak.length);
  for(const side of ['all','rad','dire'])for(const zoom of [2,4,8]){
   const s=await lens(1161.7,zoom,side,center);assert.deepEqual([s.zoom,s.view],[zoom,side]);
   if(side==='all'||side===data.team)assert.equal(s.areas.filter(z=>z.cast===data.zones[0][2]).length,3);
   else assert.ok(!s.areas.some(z=>z.cast===data.zones[0][2]));
  }
  const controls=await page.evaluate(({C,M,F})=>{
   stop();setView('all');
   const snaps=()=>JSON.stringify([battle.at(seekTime,view).areas.filter(x=>x.key===C),
    battle.at(seekTime,view).missiles,battle.at(seekTime,view).hits.filter(x=>x.key===C||x.key===M)]);
   const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame,
    saved=Object.getOwnPropertyDescriptor(performance,'now');
   let clock=0,frame;
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
    window.requestAnimationFrame=f=>{frame=f;return 1};window.cancelAnimationFrame=()=>{frame=null};
    for(const t of [221.25,223.4,223.55,1161.7,1162.667,1163.667])for(const s of [.25,1,2]){
     seek(t);const expect=snaps();seek(t-.5);speed=s;play();if(!frame)return 'clock stopped early';
     clock+=500/s;frame(clock);stop();
     if(Math.abs(seekTime-t)>1e-6||snaps()!==expect)return 'speed mismatch '+t+'/'+s;
     clock+=700;if(frame||snaps()!==expect)return 'pause mismatch';
     seek(t+3);seek(t);if(snaps()!==expect)return 'rewind mismatch';
    }
    for(const [k,t,layer] of [[C,1161.7,'areas'],[F,1293.18,'casts'],[M,223.4,'missiles']]){
     seek(t);battle.p.overrides['skill:'+k]=false;
     if(battle.at(t,view)[layer].some(x=>x.key===k))return 'filter not applied '+k;
     delete battle.p.overrides['skill:'+k];
    }
    return 'ok';
   }finally{
    stop();window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
    if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;
   }
  },{C,M,F});
  assert.equal(controls,'ok');
  input=path.resolve(dir,'9168999782.json');
  await page.goto('http://localhost/replay.html?t=62.25');
  await page.waitForSelector('#roster button',{timeout:60000});
  // Raw HomingMissileAudit finds that an enemy kills this unit at 62.333.
  const dead=await page.evaluate(()=>data.battle.regions.find(z=>z[3]===7227206&&z[1]===62333));
  assert.ok(dead,'raw DEM destruction sample');
  const p=dead[11].length?dead[11].slice(-3,-1):dead.slice(4,6);
  const before=await shot('04-missile-before-destruction',62.28,4,'all',p);
  const after=await shot('05-missile-destroyed',62.41,4,'all',p);
  assert.ok(before.m.some(m=>m.handle===dead[3]));assert.ok(!after.m.some(m=>m.handle===dead[3]));
  assert.ok(!after.hits.some(h=>h.key===M&&h.at>=dead[1]));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({match:9166249995,destroyed:dead[1],impact:data.zones.map(z=>z[10]),viewZoomSamples:9,clockCases:18}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
