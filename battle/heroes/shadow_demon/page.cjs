// Playwright screenshots of the production replay page from fresh DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../../web'),dir=process.argv[2],dest=process.argv[3];
assert.ok(dir&&dest,'pass a replay export directory and a screenshot folder');
let id='9165034472';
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
  const lens=(t,z=4,side='all',around)=>page.evaluate(({t,z,side,around})=>{
   stop();setView(side);seek(t);setZoom(z);
   const scene=battle.at(t,view),j=data.heroNames.indexOf(around),ms=Math.round(t*1000);
   const point=battle.hero(j,ms,side)??scene.hits.find(h=>h.target===j)?.point;
   if(z>1&&point){const [u,v]=pos(...point);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
   const dom=document.querySelector('#dots [data-pick="'+j+'"]');
   return {zoom,view,screen:dom?.className,marks:scene.badges.get(j)?.filter(v=>v.detail?.startsWith('sd-'))??[],
    hits:scene.hits.filter(h=>h.key.startsWith('shadow_demon_')),details:statusIcons(j)};
  },{t,z,side,around});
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
  await open('9165034472',1.4);
  const prison=await shot('01-disruption-enemy',1.4,4,'all','dragon_knight');
  assert.match(prison.screen,/battleDisruption/);
  assert.ok(!(await lens(4.2,4,'all','dragon_knight')).screen?.includes('battleDisruption'));
  const both=await shot('02-disruption-plus-poison',71.8,4,'all','dragon_knight');
  assert.ok(both.marks.some(m=>m.detail==='sd-poison'&&m.count===1));
  assert.ok(both.marks.some(m=>m.detail==='sd-disrupt'));
  assert.match((await lens(224,4,'all','shadow_demon')).screen,/battleDisruption/);
  assert.match((await shot('03-disruption-ally',640,4,'all','sniper')).screen,/battleDisruption/);
  const burst=await shot('04-multi-target-release',705.05,2,'all','invoker');
  assert.equal(burst.hits.filter(h=>h.key==='shadow_demon_shadow_poison_release').length,2);
  assert.ok(!(await lens(704.9,4,'all','invoker')).hits.some(h=>h.key.endsWith('_release')));
  assert.ok((await lens(704.9,4,'all','invoker')).marks.some(x=>x.count===2));
  const purge=await shot('05-demonic-purge',644.25,4,'all','windrunner');
  assert.match(purge.details,/邪恶净化/);assert.match(purge.details,/statusIcon bad/);
  const cleanse=await shot('06-demonic-cleanse',1041.7,4,'all','faceless_void');
  assert.match(cleanse.details,/邪恶净愈/);assert.doesNotMatch(cleanse.details,/邪恶净化/);
  const heal=await shot('07-cleanse-heal',1045.83,4,'all','faceless_void');
  assert.ok(heal.hits.some(h=>h.key==='shadow_demon_demonic_cleanse'));
  const expiry=await shot('08-natural-expiration',100.75,4,'all','dragon_knight');
  assert.ok(expiry.hits.some(h=>h.key.endsWith('_release')));
  const aghs=await shot('09-purge-break',2653,4,'all','techies');
  assert.ok(aghs.marks.some(m=>m.detail==='sd-break'));
  for(const side of ['all','rad','dire'])for(const scale of [2,4,8]){
   const result=await lens(71.8,scale,side,'dragon_knight');
   assert.deepEqual([result.zoom,result.view],[scale,side]);
  }
  const clock=await page.evaluate(()=>{
   stop();setView('all');
   const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
   const saved=Object.getOwnPropertyDescriptor(performance,'now');
   let t=0,frame;
   const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify([[...s.badges],s.hits])};
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>t});
    window.requestAnimationFrame=f=>{frame=f;return 1};window.cancelAnimationFrame=()=>{frame=null};
    for(const at of [71.8,705.05,1041.7,1045.83,2653])for(const rate of [.25,1,2]){
     seek(at);const expected=snap();seek(at-.5);speed=rate;play();if(!frame)return 'clock not started';
     t+=500/rate;frame(t);stop();if(snap()!==expected)return 'playback mismatch '+at+'/'+rate;
     seek(at+4);seek(at);if(snap()!==expected||frame)return 'seek/pause mismatch '+at;
    }
    seek(71.8);battle.p.layers.states=false;
    if(battle.at(71.8,view).badges.size)return 'state filter';
    battle.p.layers.states=true;
    seek(705.05);battle.p.overrides['skill:shadow_demon_shadow_poison_release']=false;
    if(battle.at(705.05,view).hits.some(h=>h.key==='shadow_demon_shadow_poison_release'))return 'skill filter';
    return 'ok';
   }finally{
    delete battle.p.overrides['skill:shadow_demon_shadow_poison_release'];
    battle.p.layers.states=true;stop();window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
    if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;
   }
  });
  assert.equal(clock,'ok');
  let screenshots=9;
  await lens(1041.7,4,'all','faceless_void');
  await page.evaluate(()=>selectHero(data.heroNames.indexOf('faceless_void')));
  const detail=page.getByRole('button',{name:/邪恶净愈/});
  await detail.first().click();
  await page.screenshot({path:path.join(dest,'10-cleanse-detail.png')});screenshots++;
  if(fs.existsSync(path.join(dir,'9166909862.json'))){
   await open('9166909862',581.6);
   const six=await shot('11-six-stacks',581.6,4,'all','phantom_lancer');
   assert.ok(six.marks.some(m=>m.detail==='sd-poison'&&m.count===6));
   const lethal=await shot('12-lethal-expiry',591.65,4,'all','phantom_lancer');
   assert.ok(lethal.hits.some(h=>h.key==='shadow_demon_shadow_poison_release'));
   screenshots+=2;
  }
  if(fs.existsSync(path.join(dir,'9169499873.json'))){
   await open('9169499873',1625.58);
   const multi=await shot('13-four-target-burst',1625.58,2,'all','clinkz');
   assert.equal(multi.hits.filter(h=>h.key==='shadow_demon_shadow_poison_release').length,4);
   const close=await shot('14-scepter-final-damage',3203.8,4,'all','legion_commander');
   assert.ok(close.hits.some(h=>h.key==='shadow_demon_demonic_purge'));
   screenshots+=2;
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({screenshots,viewZoomCases:9,playbackCases:15}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
