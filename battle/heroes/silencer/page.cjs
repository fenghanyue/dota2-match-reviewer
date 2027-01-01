// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-silencer.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const last='silencer_last_word',ult='silencer_global_silence',curse='silencer_curse_of_the_silent';
const cases=[
 ['9165149911',155.48,'01-curse',4,curse],
 ['9165149911',427.08,'02-last-word-wait',4,'phantom_assassin'],
 ['9165149911',430.84,'03-last-word-silence',4,'phantom_assassin'],
 ['9165149911',1865.79,'04-global-overlap',4,'rattletrap'],
 ['9165149911',1866.27,'05-global-dispel',4,'axe'],
 ['9169499955',2824.060,'06-area-five-meepos',8,last],
 ['9169499955',2824.18,'07-meepo-independent',8,last],
 ['9168599941',2716.79,'08-scepter-global-curse',2,'dragon_knight']
];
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
   [...s.silencerStates],s.spellAlerts,s.hits,s.casts,s.areas])};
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
async function observe(page,time,side,z,focus){
 return page.evaluate(({time,side,z,focus})=>{
  stop();setView(side);selectHero(null);seek(time);setZoom(z);
  const t=Math.round(time*1000),s=battle.at(time,side);
  const point=s.areas.find(a=>a.key===focus)?.point??battle.hero(data.heroNames.indexOf(focus),t,side);
  if(point){
   const [x,y]=pos(...point);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  const spans=Array.from(document.querySelectorAll('.silencerTimer [aria-label]'),e=>({
   text:e.getAttribute('aria-label'),digit:e.querySelector('b')?.textContent||null,
   image:e.querySelector('img')?.getAttribute('src')||null
  }));
  let overlap;
  if(t===1865790&&focus==='rattletrap'){
   const map=document.querySelector('.map').getBoundingClientRect();
   const boxes=selector=>Array.from(document.querySelectorAll(selector),e=>{
    const r=e.getBoundingClientRect(),css=getComputedStyle(e);
    return [r.left-map.left,r.top-map.top,r.width,r.height,css.visibility,css.opacity];
   });
   overlap={
    banner:boxes('.battleSpellAlert'),timers:boxes('.silencerTimer'),
    sources:data.battle.silencerStates.filter(r=>r[0]<=t&&t<r[1]&&r[3]===7&&(r[2]===1||r[2]===2))
     .map(r=>[r[0],r[1],r[2],r[3],r[4],r[7],r[8],r[9]])
   };
  }
  return {z:zoom,width:innerWidth,spans,alerts:s.spellAlerts,overlap,
   banner:document.querySelector('.battleSpellAlert')?.getBoundingClientRect().top??null,
   map:document.querySelector('.map').getBoundingClientRect().top,
   area:s.areas.filter(a=>a.key.startsWith('silencer_')), hits:s.hits.filter(a=>a.key.startsWith('silencer_')),
   marks:[...s.silencerStates.values()]};
 },{time,side,z,focus});
}
// At 1865.790 both effects are on slot 7. In the original crowded 4x
// view no candidate rectangle fits Last Word. At 8x both timers fit.
// Keep the original scene and verify the rendered labels in each view.
function checkOverlap(v,side,z){
 assert.equal(v.width,393);
 assert.equal(v.z,z);
 assert.ok(v.banner!=null&&v.banner-v.map<24);
 assert.equal(v.banner-v.map,8);
 assert.deepEqual(v.alerts,[{key:ult,at:1865633}]);
 assert.deepEqual(v.overlap.banner,[[114,8,130,29,'visible','1']]);
 assert.deepEqual(v.overlap.sources,[
  [1863367,1869367,1,7,0,6000,15,15],
  [1865633,1870900,2,7,0,5250,15,15]
 ]);
 const targets=side==='rad'?[5,8,6,7]:[5,8,6,9,7];
 assert.deepEqual(v.marks.filter(m=>m.mode===2).map(m=>[m.target,m.key,m.from,m.remaining]),
  targets.map(j=>[j,ult,1865633,5093]));
 const pair=v.marks.filter(m=>m.target===7);
 assert.deepEqual(pair.map(m=>[m.mode,m.key,m.from,m.remaining,m.label]),[
  [1,last,1863367,3577,'遗言沉默'],[2,ult,1865633,5093,'全领域静默']
 ]);
 assert.deepEqual(pair[0].point,[18160,10083]);
 assert.deepEqual(pair[1].point,pair[0].point);
 assert.equal(v.marks.length,targets.length+1);

 const coords=z===2?[[178,161],[237,234],[90,177],...(side==='rad'?[]:[[232,56]])]:
  z===4?[[178,77],[236,114],[127,97]]:
  [[206,75],[272,107],[158,120],[103,79],[158,194]];
 assert.deepEqual(v.overlap.timers,coords.map(([x,y])=>[x,y,42,18,'visible','1']));
 assert.deepEqual(v.spans,coords.flatMap((_,i)=>{
  const word=z===8&&i===2,digit=word?'3.6':'5.1',image='assets/catalog/spell-'+(word?last:ult)+'.webp';
  return [{text:(word?'遗言沉默 ':'全领域静默 ')+digit+'秒',digit,image},
   {text:word?'遗言':'全领域静默',digit:null,image}];
 }));
 if(z===8)assert.ok(v.banner-v.map<24&&v.spans.some(s=>s.text.startsWith('遗言沉默'))&&v.spans.some(s=>s.text.startsWith('全领域静默')));
}
function rejectBadOverlap(v,side,z){
 const mutations=[
  s=>s.banner=null,
  s=>s.banner=s.map+24,
  s=>s.overlap.banner[0][1]++,
  s=>s.overlap.sources[0][6]^=1,
  s=>s.overlap.timers[0][0]++,
  s=>s.marks.find(m=>m.mode===1).remaining--,
  s=>s.marks.splice(s.marks.findIndex(m=>m.mode===1),1),
  s=>s.marks.find(m=>m.mode===2&&m.target===7).target=9,
  s=>s.spans[0].image=null,
  s=>s.spans[0].digit='5.0',
  s=>s.spans.push(s.spans[0])
 ];
 if(z===8)mutations.push(s=>s.spans.splice(4,2),s=>s.spans[4].text='遗言沉默 3.5秒');
 if(side==='rad')mutations.push(s=>s.marks.push({...s.marks[0],target:9}));
 for(const mutate of mutations){
  const broken=structuredClone(v);
  mutate(broken);
  assert.throws(()=>checkOverlap(broken,side,z),assert.AssertionError);
 }
 return mutations.length;
}
function check(i,v){
 assert.equal(v.width,393);
 if(i===0)assert.ok(v.area.some(r=>r.key===curse&&r.radius===350)&&v.hits.some(r=>r.key===curse)&&v.spans.length===0);
 if(i===1)assert.ok(v.spans.some(s=>s.text.startsWith('遗言 · 等待触发')&&s.digit&&s.image));
 if(i===2)assert.ok(v.hits.some(r=>r.key===last)&&v.spans.some(s=>s.text.startsWith('遗言沉默')&&s.digit&&s.image));
 if(i===3)checkOverlap(v,'all',4);
 if(i===4)assert.equal(v.marks.filter(m=>m.mode===2).length,4);
 if(i===5)assert.ok(v.area.some(r=>r.key===last&&r.radius===250)&&v.marks.filter(m=>m.mode===0).length===5&&v.spans.filter(s=>s.text.includes('米波分身')).length>=2);
 if(i===6)assert.ok(v.marks.some(m=>m.copy&&m.mode===1)&&v.marks.some(m=>m.mode===0)&&v.hits.some(h=>h.key===last&&h.target===-1));
 if(i===7)assert.ok(v.banner-v.map<24&&v.hits.filter(r=>r.key===curse).length===5&&!v.area.some(r=>r.key===curse));
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  let page,id;
  for(const [i,[match,t,stem,z,focus]] of cases.entries()){
   if(id!==match){if(page)await page.close();page=await pageFor(browser,match);id=match;}
   const v=await observe(page,t,'all',z,focus);check(i,v);await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   results.push({id,t,stem,v});console.log(stem,'ok',v.spans.map(s=>s.text));
  }
  await page.close();page=await pageFor(browser,'9165149911');
  const overlapChecks=[];
  let matrix=0,rejected=0;
  for(const z of [2,4,8])for(const side of ['all','rad','dire']){
   const v=await observe(page,1865.79,side,z,'rattletrap');assert.equal(v.z,z);
   assert.ok(v.banner!=null&&v.banner-v.map<24);
   checkOverlap(v,side,z);
   const mutations=rejectBadOverlap(v,side,z);
   overlapChecks.push({side,z,mutations,v});rejected+=mutations;
   await artReady(page);matrix++;
   if(z===8&&side==='all'){
    await page.screenshot({path:path.join(out,'04b-global-overlap-8x.png'),animations:'disabled'});
   }
  }
  assert.equal(rejected,108);
  console.log('Rejected overlap counterexamples:',rejected);
  await page.locator('#mapLayers').tap();
  const flag=page.locator('#quickLayers [data-layer="states"]');assert.equal(await flag.getAttribute('aria-pressed'),'true');
  await flag.tap();assert.equal(await page.locator('.silencerTimer').count(),0);
  assert.equal(await page.locator('.battleSpellAlert').count(),1);await flag.tap();
  await page.locator('#mapLayers').tap();
  const clocks=await clock(page,[427.08,430.84,1865.79,1959.3]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({matrix,clocks,results,overlapChecks,rejected},null,2));
  console.log('Zoom/views:',matrix,'pause/rates/reverse:',clocks);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
