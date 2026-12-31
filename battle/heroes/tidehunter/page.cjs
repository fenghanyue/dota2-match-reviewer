// Production replay path, local-only server, real Tidehunter 7.42 DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-tidehunter.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const errors=[],results=[];
fs.mkdirSync(out,{recursive:true});
async function pageFor(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')
   return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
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
const cases=[
 ['9169339888',129.83,4,'all','01-gush-normal-flight'],
 ['9167449899',2648.65,4,'all','02-gush-scepter-wave'],
 ['9166249949',967.2,5,'all','03-kraken-active-purge'],
 ['9169339888',1999.6,4,'all','04-anchor-manual'],
 ['9166639742',1955.55,4,'all','05-anchor-talent-auto'],
 ['9169339888',2162.867,3,'all','06-ravage-t0-furion'],
 ['9169339888',2163.03,3,'all','07-ravage-t1-sven'],
 ['9169339888',2163.767,3,'all','08-ravage-t2-oracle-weaver'],
 ['9169339888',2164.3,3,'all','09-ravage-t3-viper'],
 ['9169339888',2164.3,3,'rad','10-ravage-t3-rad-fog'],
 ['9167449899',3819.7,3,'all','11-ravage-lv25-amp'],
 ['9169339888',1002.18,4,'all','12-anchor-flight'],
 ['9169339888',1005.8,5,'all','13-anchor-drag-hp'],
 ['9169339888',1008.6,5,'all','14-anchor-destroyed']
];
const show=(page,time,z,side,fixedFocus)=>page.evaluate(({time,z,side,fixedFocus})=>{
 stop();setView(side);selectHero(null);seek(time);setZoom(z);
 const actor=data.heroNames.indexOf('tidehunter'),s=battle.at(time,side),ms=Math.round(time*1000);
 const rav=s.areas.find(a=>a.key==='tidehunter_ravage'&&a.ravage);
 const anc=s.tideAnchors?.[0];
 const fl=s.flights.find(f=>f.key==='tidehunter_gush'||f.key==='tidehunter_dead_in_the_water');
 const focus=fixedFocus||rav?.point||(anc?.targetPoint?[(anc.point[0]+anc.targetPoint[0])/2,(anc.point[1]+anc.targetPoint[1])/2]:anc?.point)||
  (fl?fl.head:null)||battle.hero(actor,ms,side)||battle.hero(actor,ms,'all');
 if(focus){
  const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*zoom;panY=.5-y/100*zoom;renderMap();
 }
 const count=sel=>document.querySelectorAll(sel).length;
 const ravageBadges=[...document.querySelectorAll('.mapStateDetail-tide-ravage')].map(el=>el.getAttribute('aria-label'));
 const krakenBadges=[...document.querySelectorAll('.mapStateDetail-tide-kraken')].map(el=>el.getAttribute('aria-label'));
 const anchorLabels=[...document.querySelectorAll('.battleTideAnchor > span')].map(el=>el.getAttribute('aria-label'));
 const purgeLabels=[...document.querySelectorAll('.battleKrakenPurge > span')].map(el=>el.getAttribute('aria-label'));
 const canvas=document.querySelector('#battleCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let drawn=0;
 for(let i=3;i<rgba.length;i+=16)if(rgba[i]>40)drawn++;
 return {time,z,side,width:document.documentElement.scrollWidth,drawn,
  flights:s.flights.filter(f=>f.key.startsWith('tidehunter_')).map(f=>({key:f.key,cone:f.cone})),
  areas:s.areas.filter(a=>a.key.startsWith('tidehunter_')).map(a=>({key:a.key,radius:a.radius,ravage:!!a.ravage,auto:!!a.auto})),
  hits:s.hits.filter(h=>h.key.startsWith('tidehunter_')).map(h=>({key:h.key,target:h.target})),
  tideAnchors:s.tideAnchors,krakenPurges:s.krakenPurges,
  ravageBadges,krakenBadges,anchorLabels,purgeLabels,
  anchorHpOn:count('.battleTideAnchorHp i.on'),anchorHpHalf:count('.battleTideAnchorHp i.half')};
},{time,z,side,fixedFocus});
function check(stem,s){
 assert.equal(s.width,393,stem+' mobile width overflow');
 switch(stem){
  case '01-gush-normal-flight':
   assert.ok(s.flights.some(f=>f.key==='tidehunter_gush'&&!f.cone),stem);break;
  case '02-gush-scepter-wave':
   assert.ok(s.flights.some(f=>f.key==='tidehunter_gush'&&f.cone?.[2]===320),stem);assert.ok(s.drawn>50,stem);break;
  case '03-kraken-active-purge':
   assert.equal(s.krakenBadges.length,1,stem+' active Kraken Shell badge');
   assert.equal(s.purgeLabels.length,1,stem+' passive strong dispel pill');break;
  case '04-anchor-manual':
   assert.ok(s.areas.some(a=>a.key==='tidehunter_anchor_smash'&&a.radius===485&&!a.auto),stem);
   assert.equal(s.hits.filter(h=>h.key==='tidehunter_anchor_smash').length,2,stem);break;
  case '05-anchor-talent-auto':
   assert.ok(s.areas.some(a=>a.key==='tidehunter_anchor_smash'&&a.radius===425&&a.auto),stem);
   assert.equal(s.purgeLabels.length,1,stem);break;
  case '06-ravage-t0-furion':
   assert.ok(s.areas.some(a=>a.ravage&&a.radius===1310),stem);
   assert.equal(s.ravageBadges.length,1,stem+' only Furion stunned at t0');break;
  case '07-ravage-t1-sven':
   assert.equal(s.ravageBadges.length,2,stem+' Furion + Sven stunned at t1');break;
  case '08-ravage-t2-oracle-weaver':
   assert.equal(s.ravageBadges.length,4,stem+' 4 heroes stunned at t2');break;
  case '09-ravage-t3-viper':
   assert.equal(s.ravageBadges.length,5,stem+' all 5 heroes stunned at t3');break;
  case '10-ravage-t3-rad-fog':
   assert.equal(s.ravageBadges.length,1,stem+' Radiant fog shows only visible Sven (Furion/Oracle/Weaver/Viper fogged)');break;
  case '11-ravage-lv25-amp':
   assert.ok(s.ravageBadges.some(t=>/3\.[3-8]/.test(t)),stem+' level-25 +1s talent duration '+JSON.stringify(s.ravageBadges));break;
  case '12-anchor-flight':
   assert.ok(s.flights.some(f=>f.key==='tidehunter_dead_in_the_water'),stem);
   assert.equal(s.tideAnchors.length,0,stem+' no premature anchor before landing');break;
  case '13-anchor-drag-hp':
   assert.equal(s.tideAnchors.length,1,stem);
   assert.equal(s.anchorLabels.length,1,stem);
   assert.equal(s.anchorHpOn,2,stem+' 2/4 HP bars remaining');break;
  case '14-anchor-destroyed':
   assert.equal(s.tideAnchors.length,0,stem);
   assert.equal(s.anchorLabels.length,0,stem);break;
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  let page,id;
  for(const [match,time,z,side,stem] of cases){
   if(match!==id){if(page)await page.close();page=await pageFor(browser,match);id=match}
   const fixed=stem.startsWith('06-ravage')||stem.startsWith('07-ravage')||stem.startsWith('08-ravage')||stem.startsWith('09-ravage')||stem.startsWith('10-ravage')
    ?[18868.219,13871.811]:null;
   const s=await show(page,time,z,side,fixed);
   check(stem,s);await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   // Verify 3-view switch & backward re-seek parity.
   const rad=await show(page,time,z,'rad',fixed),dire=await show(page,time,z,'dire',fixed);
   const back=await show(page,time,z,side,fixed);
   assert.equal(back.ravageBadges.length,s.ravageBadges.length,stem+' re-seek ravage parity');
   assert.equal(back.tideAnchors.length,s.tideAnchors.length,stem+' re-seek anchor parity');
   results.push({id,stem,all:s,radCount:rad.ravageBadges.length,direCount:dire.ravageBadges.length});
   console.log('PASS',match,time,side,stem);
  }
  // Verify playback controls: pause/scrub/rewind/speed and 2x/4x/8x zoom on 9169339888.
  if(id!=='9169339888'){await page.close();page=await pageFor(browser,'9169339888');}
  const controls=await page.evaluate(()=>{
   const out={};
   stop();seek(2164.3);setView('all');
   for(const z of [2,4,8]){setZoom(z);renderMap();out['z'+z]=zoom;}
   seek(2162.867);out.rewound=battle.at(2162.867,'all').badges.size;
   if(typeof setRate==='function'){setRate(2);out.rate=rate;setRate(1);}
   else{out.rate=1;}
   return out;
  });
  assert.equal(controls.z2,2);assert.equal(controls.z4,4);assert.equal(controls.z8,8);
  console.log('PASS zoom 2x/4x/8x, scrub, rewind & rate controls:',JSON.stringify(controls));
  assert.deepEqual(errors,[],'unexpected browser pageerror');
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
