// Optional acceptance capture. Requires Playwright, Chromium and ffmpeg.
// Only this fixture driver knows the sample camera and clock.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const [file='data/replay.json',dir='artifacts',samples]=process.argv.slice(2);
const out=path.resolve(dir),web=path.resolve(__dirname,'../web');
const origin='http://localhost';
const errors=[];
async function testGestures(page,client){
 const box=await page.locator('.map').boundingBox();
 const cx=box.x+box.width/2,cy=box.y+box.height/2;
 const touch=(type,...offsets)=>client.send('Input.dispatchTouchEvent',{
  type,touchPoints:offsets.map((dx,id)=>({x:cx+dx,y:cy,id:id+1}))
 });
 const state=()=>page.evaluate(()=>[zoom,panX,panY,manualCamera,detail]);
 await touch('touchStart',-25,25);
 for(const d of [44,72,100])await touch('touchMove',-d,d);
 await touch('touchEnd');
 const a=await state();
 assert(Math.abs(a[0]-4)<.05&&Math.abs(a[1]+1.5)<.05&&a[3]&&!a[4],String(a));
 await touch('touchStart',-70);
 await touch('touchMove',-45);
 await touch('touchMove',-10);
 await touch('touchEnd');
 const b=await state();
 assert(b[1]>a[1]+.1&&!b[4],String(b));
 await page.evaluate(()=>{setView('rad');selectHero(3);seek(1848);selectHero(null);setView('all')});
 assert.deepEqual(await state(),b,'the player must retain manual framing');
 await page.locator('#zoomMap').tap();
 assert.deepEqual(await state(),[1,0,0,false,false]);
}
async function testClock(page){
 // Drive the page's real animation callback at exact wall times. The
 // recording below always runs on the unmodified browser clock.
 const result=await page.evaluate(()=>{
  const raf=window.requestAnimationFrame,cancel=window.cancelAnimationFrame,
   saved=Object.getOwnPropertyDescriptor(performance,'now');
  let time=0,callback=null;
  const snapshot=()=>{
   const s=battle.at(seekTime,view);
   return JSON.stringify([document.querySelector('#decimal').textContent,
    [...s.badges],s.cards,s.areas,s.moves,s.hits,s.flights,s.casts,s.channels,s.globals,
    battle.unitsAt(Math.floor(seekTime*1000+.000001),s.flights),
    [...document.querySelectorAll('.mapState,.battleCard,.battleLabel')].map(x=>{
     const pin=x.closest('[data-pick]');
     return [pin?.dataset.pick,x.textContent,(pin||x).style.cssText].join('/');
    }).sort()]);
  };
  const cases=[];
  try{
   stop();setView('all');
   Object.defineProperty(performance,'now',{configurable:true,value:()=>time});
   window.requestAnimationFrame=f=>{callback=f;return 1};
   window.cancelAnimationFrame=()=>{callback=null};
   const step=ms=>{time+=ms;const f=callback;callback=null;f(time)};
   for(const target of [1845.867,1848.565,1849.167,1850.7,1851.3]){
    seek(target);const direct=snapshot();
    for(const rate of [.25,1,2]){
     speed=rate;seek(target-.5);play();step(250/rate);
     stop();const paused=snapshot();time+=500;
     if(callback||paused!==snapshot())throw Error('pause advanced');
     play();step(250/rate);stop();
     if(Math.abs(seekTime-target)>1e-6||snapshot()!==direct)
      throw Error('playback mismatch at '+target+' × '+rate);
     setView('rad');seek(target+1);setView('dire');setView('all');seek(target);
     if(snapshot()!==direct){
      const current=JSON.parse(snapshot()),desired=JSON.parse(direct);
      const pos=current.findIndex((r,i)=>JSON.stringify(r)!==JSON.stringify(desired[i]));
      throw Error('backward seek mismatch at '+target+' field '+pos+' '+JSON.stringify([desired[pos],current[pos]]).slice(0,800));
     }
     cases.push([rate,target]);
    }
   }
   seek(1845.833);frameStep(1);
   if(document.querySelectorAll('.mapState.state0').length!==5)throw Error('step into control');
   frameStep(-1);
   if(document.querySelectorAll('.mapState.state0').length!==0)throw Error('step out of control');
   return cases;
  }finally{
   stop();speed=1;
   if(saved)Object.defineProperty(performance,'now',saved);else delete performance.now;
   window.requestAnimationFrame=raf;window.cancelAnimationFrame=cancel;
  }
 });
 assert.equal(result.length,15);
 console.log('PASS direct seek, pause, resume and reverse at 0.25×, 1×, 2× plus exact tick step');
}
async function record(page,client,tmp){
 // Preserve wall-clock frame spacing, including compositor stalls. No
 // synthetic animation, replacement layers or offline replay of seek calls.
 const frames=[];
 client.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  frames.push({data,t:metadata.timestamp});
 });
 await page.evaluate(()=>{stop();seek(1838)});
 await client.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:1});
 await page.waitForTimeout(350);
 const start=await page.evaluate(()=>{const t=Date.now()/1000;play();return t});
 await page.waitForFunction(()=>seekTime>=1858,null,{timeout:35000});
 await page.evaluate(()=>stop());
 await client.send('Page.stopScreencast');
 const first=Math.max(0,frames.findIndex(f=>f.t>start)-1);
 const live=frames.slice(first).filter(f=>f.t<=start+20);
 assert(live.length>100,'too few captured frames '+live.length);
 assert(live[0].t<start+.25&&live.at(-1).t>start+19.75);
 const list=[];
 for(const [i,f] of live.entries()){
  fs.writeFileSync(path.join(tmp,i+'.jpg'),Buffer.from(f.data,'base64'));
  list.push("file '"+i+".jpg'",'duration '+Math.max(.001,(live[i+1]?.t??start+20)-Math.max(start,f.t)));
 }
 list.push("file '"+(live.length-1)+".jpg'");
 fs.writeFileSync(path.join(tmp,'frames.txt'),list.join('\n'));
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-i','frames.txt','-t','20',
  '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,fps=25','-pix_fmt','yuv420p','-c:v','libx264','-crf','21','-movflags','+faststart',
  path.join(out,'battle-30m38.mp4')],{cwd:tmp});
 console.log('Recorded 30:38–30:58 at 1× from',live.length,'compositor frames');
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
async function testUnits(browser){
 const page=await openPlayer(browser,path.resolve(samples,'9165559999.json'));
 await page.goto(origin+'/replay.html?t=95');
 await page.waitForSelector('#roster button',{timeout:90000});
 const frame=async(name,t,x,y,z=7.5)=>{
  const state=await page.evaluate(({name,t,x,y,z})=>{
   stop();setView('all');
   if(name==='glaives')battle.p.overrides['skill:luna_moon_glaive']=true;
   if(name==='bear')battle.p.overrides['state:modifier_item_phase_boots_active']=true;
   seek(t);setZoom(z);
   if(z>1){
    zoom=z;const [u,v]=pos(x,y);
    manualCamera=true;follow=false;panX=.5-u/100*z;panY=.5-v/100*z;renderMap();
   }
   const scene=battle.at(t,view),ms=Math.round(t*1000);
   const visible=battle.unitsAt(ms,scene.flights).filter(u=>project(u.x,u.y).every(v=>v>=0&&v<=100));
   return {types:[...new Set(visible.map(u=>u.kind))],targeted:visible.filter(u=>u.targeted).length,
    labels:Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent),
    flights:scene.flights.filter(f=>f.key==='luna_moon_glaive').length};
  },{name,t,x,y,z});
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.locator('.map').screenshot({path:path.join(out,'units-'+name+'.png')});
  return state;
 };
 const map=await frame('world',95,0,0,1);
 for(const kind of [0,1,4,5,6])assert.ok(map.types.includes(kind));
 const siege=await frame('lane',1863.5,10208,21240);
 for(const kind of [0,1,2,3])assert.ok(siege.types.includes(kind));
 const pull=await frame('camp',441.5,21662,12675);
 assert.ok(pull.types.includes(4)&&pull.types.includes(0));
 const bounce=await frame('glaives',1408.683,17254,20550);
 assert.ok(bounce.targeted>=2&&bounce.flights>=3);
 assert.ok(bounce.labels.some(x=>/^月刃 ×[2-9]/.test(x)),JSON.stringify(bounce));
 const spirit=await frame('bear',1072.567,16042,15842,8.5);
 assert.ok(spirit.labels.some(x=>x.includes('熊灵')),JSON.stringify(spirit));
 await page.close();
}
async function testInnates(browser){
 const page=await openPlayer(browser,path.resolve(samples,'9166189874.json'));
 await page.goto(origin+'/replay.html?t=105.4');
 await page.waitForSelector('#roster button');
 const status=async(t,side)=>page.evaluate(({t,side})=>{
  stop();setView(side);seek(t);
  selectHero(data.heroNames.indexOf('alchemist'));
  const button=document.querySelector('#card .statusIcon.innate');
  return button?JSON.parse(button.dataset.status):null;
 },{t,side});
 assert.equal((await status(105.399,'all')).count,2);
 assert.equal((await status(105.4,'rad')).count,4);
 assert.equal((await status(106.667,'all')).count,6);
 assert.equal(await status(105.4,'dire'),null);
 const back=await status(105.4,'all');
 assert.equal(back.count,4);
 assert.equal(back.from,105.4);
 const button=page.locator('#card .statusIcon.innate');
 await button.scrollIntoViewIfNeeded();
 await page.screenshot({path:path.join(out,'innate-hero.png')});
 await button.tap();
 await page.waitForSelector('#sheet h2');
 const sheet=await page.locator('#sheet').innerText();
 assert.ok(sheet.includes('贪魔的贪婪')&&sheet.includes('状态计数')&&sheet.includes('4'),sheet);
 await page.screenshot({path:path.join(out,'innate-detail.png')});
 await page.close();
}
// Optional cross-match checks use the same full exports as measure-battle.
async function testEffects(browser){
 async function replay(id,t){
  const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
  await page.goto(origin+'/replay.html?t='+t);
  await page.waitForSelector('#roster button');
  return page;
 }
 async function frame(page,t,side,x,y,name){
  const state=await page.evaluate(({t,side,x,y})=>{
   stop();setView(side);seek(t);setZoom(2.6);
   for(const k of ['tiny_avalanche','crystal_maiden_crystal_nova'])battle.p.overrides['skill:'+k]=true;
   const scene=battle.at(t,view);
   zoom=7.2;
   const [u,v]=pos(x,y);
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   const captions=[...document.querySelectorAll('.battleLabel')].flatMap(el=>
    [...el.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(n=>n.textContent));
   const radius=k=>scene.areas.find(a=>a.key===k&&a.impact)?.radius;
   return {captions,threads:scene.areas.filter(a=>a.thread&&a.axis).length,
    avalanche:radius('tiny_avalanche'),nova:radius('crystal_maiden_crystal_nova')};
  },{t,side,x,y});
  if(name){
   await page.waitForFunction(()=>[...document.images].every(i=>i.complete));
   await page.locator('.map').screenshot({path:path.join(out,name+'.png')});
  }
  return state;
 }
 const snare=await replay('9165539324',4760.95);
 assert.equal((await frame(snare,4765.15,'all',20400,19582,'snare-all')).threads,1);
 assert.equal((await frame(snare,4765.15,'dire',20400,19582,'snare-dire')).threads,0);
 const two=await frame(snare,4704.4,'all',22980,18900);
 assert.equal(two.threads,2);
 assert.equal(two.captions.filter(s=>s==='蛛纱陷阱').length,2,'different casts need separate labels');
 await snare.close();
 const area=await replay('9165841397',1481.965);
 const impact=await frame(area,1481.965,'all',10089.031,13603.363,'radius-after');
 assert.equal(impact.avalanche,370);
 assert.equal(impact.nova,425);
 for(const caption of ['山崩','冰霜新星','烟幕'])
  assert.equal(impact.captions.filter(s=>s===caption).length,1,caption+' cast and area share one label');
 assert.equal((await frame(area,492.965,'rad',9949.922,18976.87)).nova,425);
 assert.equal((await frame(area,492.965,'dire',9949.922,18976.87)).nova,undefined);
 await area.close();
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'battle-'));
 try{
  if(file==='--units'){
   assert.ok(samples,'node scripts/capture-battle.cjs --units out-dir exported-samples-dir');
   await testUnits(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS public units, siege wave, pull, simultaneous bounce targets and Spirit Bear');
   return;
  }
  if(file==='--innates'){
   assert.ok(samples,'node scripts/capture-battle.cjs --innates out-dir exported-samples-dir');
   await testInnates(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS innate counters, reverse seek, team privacy and detail sheet');
   return;
  }
  if(file==='--effects'){
   assert.ok(samples,'node scripts/capture-battle.cjs --effects out-dir exported-samples-dir');
   await testEffects(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS separate casts, shared area/caster captions, overlapping radii and fog');
   return;
  }
  const page=await openPlayer(browser,file);
  await page.goto(origin+'/replay.html?t=1848.565');
  await page.waitForSelector('#roster button');
  const client=await page.context().newCDPSession(page);
  await testGestures(page,client);
  await testClock(page);
  await page.evaluate(()=>{
   stop();seek(1848.565);setZoom(2.6);
   zoom=18322*(2400/2259)/2540;
   const [u,v]=pos(14282,18125);
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  });
  assert.equal(await page.locator('.mapState.state0').count(),5);
  assert.equal(await page.locator('#decimal').textContent(),'30:48.565');
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.screenshot({path:path.join(out,'battle-30m48.png')});
  await page.locator('.map').screenshot({path:path.join(out,'battle-30m48-map.png')});
  if(!process.env.STILL_ONLY)await record(page,client,tmp);
  assert.deepEqual(errors,[]);
  console.log('PASS native pinch, pan, camera retention, reset and five badges');
 }finally{
  await browser.close();
  fs.rmSync(tmp,{force:true,recursive:true});
 }
}
main().catch(err=>{console.error(err);process.exitCode=1});
