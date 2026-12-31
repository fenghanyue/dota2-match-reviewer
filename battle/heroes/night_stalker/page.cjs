// Playwright screenshots of the production replay page from fresh DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../web'),dir=process.argv[2],dest=process.argv[3];
assert.ok(dir&&dest,'pass a replay export directory and a screenshot folder');
const K={fear:'night_stalker_crippling_fear',dark:'night_stalker_darkness',voidSkill:'night_stalker_void',feast:'night_stalker_midnight_feast'};
let id='9165679734';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  fs.mkdirSync(dest,{recursive:true});
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
   if(url.origin!=='http://localhost'||!file.startsWith(root+path.sep))return route.abort();
   if(url.pathname==='/data/replay.json')return route.fulfill({path:path.resolve(dir,id+'.json'),contentType:'application/json'});
   if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  const open=async (match,t)=>{
   id=match;await page.goto('http://localhost/replay.html?t='+t);
   await page.waitForSelector('#roster button',{timeout:60000});
  };
  const lens=(t,z=4,side='all',around)=>page.evaluate(({t,z,side,around,K})=>{
   stop();setView(side);seek(t);setZoom(z);
   const scene=battle.at(t,view),actor=data.heroNames.indexOf('night_stalker'),target=around==null?-1:data.heroNames.indexOf(around);
   const areas=scene.areas.filter(x=>x.key===K.fear||x.key===K.voidSkill);
   const point=(target>=0?battle.hero(target,Math.round(t*1000),side):null)??areas[0]?.point??battle.hero(actor,Math.round(t*1000),side);
   if(z>1&&point){const [u,v]=pos(...point);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
   return {actor,team:data.teams[actor]===2?'rad':'dire',areas,zoom,view,alive:battle.alive(actor,Math.round(t*1000)),
    casts:scene.casts.filter(x=>Object.values(K).includes(x.key)),hits:scene.hits.filter(x=>x.key===K.voidSkill),
    silence:[...document.querySelectorAll('.mapStateDetail-night-silence')].map(o=>o.getAttribute('aria-label')),
    dark:[...document.querySelectorAll('.mapStateDetail-night-darkness')].map(o=>o.getAttribute('aria-label')),
    captions:[...document.querySelectorAll('.battleLabel')].map(o=>o.textContent)};
  },{t,z,side,around,K});
  const shot=async(name,t,z=4,side='all',around)=>{
   const report=await lens(t,z,side,around);
   await page.waitForFunction(()=>{
    const c=document.querySelector('#mapTiles');
    if(!c||c.hidden)return false;
    const x=c.getContext('2d');
    return [...document.images].every(i=>i.complete)&&[.2,.5,.8].every(v=>x.getImageData(c.width*v,c.height*.5,1,1).data[3]===255);
   },null,{timeout:60000});
   await page.screenshot({path:path.join(dest,name+'.png')});
   return report;
  };
  await open('9165679734',56.35);
  const normal=await shot('01-void-normal',56.35,4,'all','lion');
  assert.ok(normal.hits.length);assert.equal(normal.areas.filter(a=>a.key===K.voidSkill).length,0);
  const fear=await shot('02-fear-following-circle',233.1);
  assert.ok(fear.areas.some(a=>a.key===K.fear));assert.ok(fear.silence.length);
  const linger=await shot('03-fear-lingering-silence',234.75,4,'all','muerta');
  assert.ok(!linger.areas.some(a=>a.key===K.fear));assert.ok(linger.silence.length);
  assert.ok(!(await lens(235.1)).silence.length);
  const feast=await shot('04-midnight-feast',332.56);
  assert.ok(feast.casts.some(x=>x.key===K.feast&&!x.aim));assert.ok(feast.captions.some(s=>s.includes('午夜盛宴')));
  const dark=await shot('05-darkness-countdown',690);
  assert.ok(dark.dark[0]?.includes('剩余'));
  assert.ok(!(await lens(718.7)).dark.length);
  for(const side of ['all','rad','dire'])for(const zoom of [2,4,8]){
   const result=await lens(232.9,zoom,side);
   assert.deepEqual([result.zoom,result.view],[zoom,side]);
   if(side==='all'||side===result.team)assert.ok(result.areas.some(a=>a.key===K.fear));
  }
  if(process.argv.includes('--first')){
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({samples:[9165679734],viewZoomCases:9,screenshots:5}));
   return;
  }
  await open('9166399977',1309.47);
  const lethal=await shot('06-void-shard-lethal-primary',1309.5);
  assert.equal(lethal.areas.filter(z=>z.key===K.voidSkill).length,1);
  assert.ok(lethal.hits.length>=2);
  const two=await shot('07-void-shard-night-team-hit',1504.44);
  assert.ok(two.areas.some(z=>z.key===K.voidSkill));assert.ok(two.hits.length>=2);
  const before=await shot('08-darkness-before-death',1515.94);
  assert.ok(before.dark.length);
  const dead=await shot('09-darkness-ended-on-death',1516.12,4);
  assert.ok(!dead.alive);assert.equal(dead.dark.length,0);
  const clock=await page.evaluate(({K})=>{
   stop();setView('all');
   const snaps=()=>{const {areas,badges,hits}=battle.at(seekTime,view);
    return JSON.stringify([areas.filter(x=>x.key===K.voidSkill),[...badges],hits.filter(x=>x.key===K.voidSkill)])};
   const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame,
    saved=Object.getOwnPropertyDescriptor(performance,'now');
   let clock=0,frame;
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
    window.requestAnimationFrame=f=>{frame=f;return 1};window.cancelAnimationFrame=()=>{frame=null};
    for(const t of [1309.5,1504.44,1515.94,1516.12])for(const s of [.25,1,2]){
     seek(t);const expect=snaps();seek(t-.5);speed=s;play();if(!frame)return 'clock stopped early';
     clock+=500/s;frame(clock);stop();
     if(Math.abs(seekTime-t)>1e-6||snaps()!==expect)return 'speed mismatch '+t+'/'+s;
     clock+=700;if(frame||snaps()!==expect)return 'pause mismatch';
     seek(t+3);seek(t);if(snaps()!==expect)return 'rewind mismatch';
    }
    seek(1504.44);battle.p.overrides['skill:'+K.voidSkill]=false;
    if(battle.at(seekTime,view).areas.some(x=>x.key===K.voidSkill))return 'filter did not hide Shard';
    delete battle.p.overrides['skill:'+K.voidSkill];
    return 'ok';
   }finally{
    stop();window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
    if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;
   }
  },{K});
  assert.equal(clock,'ok');
  await open('9166399977',1719.35);
  const beforeImmune=await shot('10-marci-before-bkb',1719.35,4,'all','marci');
  const immune=await shot('11-marci-during-bkb',1720.133,4,'all','marci');
  for(const [time,suppressed] of [[1719.35,false],[1720.133,true]]){
   const effect=await page.evaluate(t=>{const slot=data.heroNames.indexOf('marci');
    return !!battle.at(t,'all').badges.get(slot)?.some(m=>m.detail==='night-silence')},time);
   assert.equal(effect,!suppressed);
  }
  assert.ok(beforeImmune.areas.some(a=>a.key===K.fear)&&immune.areas.some(a=>a.key===K.fear));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({samples:[9165679734,9166399977],viewZoomCases:9,clockCases:12,screenshots:11}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
