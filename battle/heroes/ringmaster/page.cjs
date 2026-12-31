// Capture the actual production replay page, not a presentation mock-up.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const web=path.resolve(__dirname,'../../../web'),[src,dest]=process.argv.slice(2);
const assets=process.env.REPLAY_ASSET_ROOT&&path.resolve(process.env.REPLAY_ASSET_ROOT);
assert.ok(src&&dest,'Usage: node scripts/capture-ringmaster.cjs DATA_DIR SCREENSHOT_DIR');
const R='ringmaster_',box=R+'the_box',dagger=R+'impalement',wheel=R+'wheel',spot=R+'spotlight',whip=R+'tame_the_beasts';
const captures=[
 ['01-whip-charge','9166399881',108.31,'ringmaster',4,'whip'],
 ['02-whip-fear','9166399881',109.02,'silencer',4,'fear'],
 ['03-wheel-rolling','9166399881',518.52,'wheel',4,'roll'],
 ['04-wheel-ground','9166399881',519.12,'wheel',4,'ground'],
 ['05-wheel-charm','9166399881',796.30,'wheel',4,'charm'],
 ['06-wheel-explosion','9166399881',798.73,'wheel',4,'explode'],
 ['07-box-self','9166399881',528.78,'ringmaster',4,'box'],
 ['08-box-ally','9168299909',2478.3,'ursa',4,'box'],
 ['09-box-explosion','9168299909',2479.1,'box',4,'box-explode'],
 ['10-box-nine-daggers','9168299909',2686.63,'box',4,'nine'],
 ['11-spotlight','9166522850',2677.25,'spotlight',4,'spot'],
 ['12-tonic','9166399881',216.52,'tonic',4,'tonic'],
 ['13-cushion','9166399881',521.24,'ringmaster',4,'cushion'],
 ['14-unicycle','9166399881',430,'ringmaster',4,'ride'],
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  fs.mkdirSync(dest,{recursive:true});
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];let id;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());let file=path.resolve(web,'.'+url.pathname);
   if(url.origin!=='http://localhost'||!file.startsWith(web+path.sep))return route.abort();
   if(url.pathname==='/data/replay.json')return route.fulfill({path:path.resolve(src,id+'.json'),contentType:'application/json'});
   if(!fs.existsSync(file)&&assets&&url.pathname.startsWith('/assets/')){
    file=path.resolve(assets,'.'+url.pathname.slice('/assets'.length));
    if(!file.startsWith(assets+path.sep))return route.abort();
   }
   if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  async function draw(t,around,z,side='all'){
   return page.evaluate(({t,around,z,side,R,box,dagger,wheel,spot,whip})=>{
    stop();setView(side);seek(t);setZoom(z);
    const sc=battle.at(t,side),j=data.heroNames.indexOf(around),ms=Math.round(t*1000);
    const area=sc.areas.find(a=>a.key===R+around||around==='box'&&a.key===box||around==='spotlight'&&a.key===spot);
    const shot=sc.flights.find(a=>a.key===R+around||around==='tonic'&&a.key===R+'strongman_tonic');
    const center=battle.hero(j,ms,side)||area?.point||shot?.head;
    if(center&&z>1){const [u,v]=pos(...center);manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap()}
    const ring=x=>x.key?.startsWith(R);
    return {zoom,view,areas:sc.areas.filter(ring),flights:sc.flights.filter(ring),hits:sc.hits.filter(ring),
      moves:sc.moves.filter(ring),channels:sc.channels.filter(ring),badges:[...sc.badges.values()].flat().filter(x=>x.detail?.startsWith('rm-')),
      progress:[...document.querySelectorAll('[role="progressbar"]')].map(e=>e.getAttribute('aria-label'))};
   },{t,around,z,side,R,box,dagger,wheel,spot,whip});
  }
  const tests={
   whip:x=>x.channels.some(s=>s.key===whip)&&x.progress.some(s=>s?.endsWith('蓄力')),
   fear:x=>x.badges.some(s=>s.detail==='rm-fear'),roll:x=>x.flights.some(s=>s.key===wheel),
   ground:x=>x.areas.some(s=>s.key===wheel&&s.wheel&&s.remaining===0),
   charm:x=>x.badges.some(s=>s.detail==='rm-charm')&&x.areas.some(s=>s.key===wheel&&s.remaining>0),
   explode:x=>x.areas.some(s=>s.key===wheel&&s.impact)&&x.hits.some(s=>s.key===wheel),
   box:x=>x.badges.some(s=>s.detail==='rm-box'),
   'box-explode':x=>x.areas.some(s=>s.key===box&&s.impact&&s.radius===225)&&x.hits.some(s=>s.key===box),
   nine:x=>x.flights.filter(s=>s.boxDagger).length===8&&x.flights.filter(s=>s.key===dagger&&!s.boxDagger).length===1,
   spot:x=>x.areas.some(s=>s.key===spot&&s.spotlight&&s.radius===725),
   tonic:x=>x.flights.some(s=>s.key===R+'strongman_tonic'),
   cushion:x=>x.moves.some(s=>s.key===R+'whoopee_cushion'),
   ride:x=>x.badges.some(s=>s.detail==='rm-ride'),
  };
  for(const [key,match,t,around,z,check] of captures){
   if(id!==match){
    id=match;await page.goto('http://localhost/replay.html?t='+t);
    await page.waitForSelector('#roster button',{timeout:60000});
   }
   const report=await draw(t,around,z);
   assert.ok(tests[check](report),key+' '+JSON.stringify(report).slice(0,950));
   await page.waitForFunction(()=>{
    const c=document.querySelector('#mapTiles');
    if(!c||c.hidden)return false;
    const x=c.getContext('2d');
    return [...document.images].every(i=>i.complete)&&[.2,.5,.8].every(v=>x.getImageData(c.width*v,c.height*.5,1,1).data[3]===255);
   },null,{timeout:60000});
   await page.screenshot({path:path.resolve(dest,key+'.png')});
  }
  id='9166522850';
  await page.goto('http://localhost/replay.html?t=2677.25');
  await page.waitForSelector('#roster button',{timeout:60000});
  for(const side of ['all','rad','dire'])for(const z of [2,4,8]){
   const x=await draw(2677.25,'spotlight',z,side);
   assert.deepEqual([x.zoom,x.view],[z,side]);
   assert.equal(tests.spot(x),side!=='dire');
  }
  const playback=await page.evaluate(({R,spot})=>{
   stop();setView('all');
   const original=Object.getOwnPropertyDescriptor(performance,'now');
   let tick=0,next;
   const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
   const snapshot=()=>{const s=battle.at(seekTime,view);return JSON.stringify([s.areas,s.flights,[...s.badges]])};
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>tick});
    window.requestAnimationFrame=f=>(next=f,1);window.cancelAnimationFrame=()=>{next=null};
    for(const at of [2677.25,2681,3003.5])for(const rate of [.25,1,2]){
     seek(at);const expected=snapshot();seek(at-.5);speed=rate;play();
     if(!next)return 'clock not started';
     tick+=500/rate;next(tick);stop();
     if(snapshot()!==expected)return 'playback mismatch '+at+'/'+rate;
     seek(at+2);seek(at);
     if(next||snapshot()!==expected)return 'seek mismatch '+at;
    }
    battle.p.overrides['skill:'+spot]=false;
    if(battle.at(2677.25,'all').areas.some(a=>a.key===spot))return 'spotlight filter failed';
    return 'ok';
   }finally{
    delete battle.p.overrides['skill:'+spot];
    stop();window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
    if(original)Object.defineProperty(performance,'now',original);else delete performance.now;
   }
  },{R,spot});
  assert.equal(playback,'ok');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({captures:captures.length,playbackCases:9,perspectiveZoomCases:9}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
