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
    [...s.badges],s.cards,s.areas,s.moves,s.connections,s.hits,s.flights,s.casts,s.channels,s.globals,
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
async function record(page,client,tmp,at=1838,filename='battle-30m38.mp4'){
 // Preserve wall-clock frame spacing, including compositor stalls. No
 // synthetic animation, replacement layers or offline replay of seek calls.
 const frames=[];
 client.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  frames.push({data,t:metadata.timestamp});
 });
 await page.evaluate(t=>{stop();seek(t)},at);
 await client.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:1});
 await page.waitForTimeout(350);
 const start=await page.evaluate(()=>{const t=Date.now()/1000;play();return t});
 await page.waitForFunction(end=>seekTime>=end,at+20,{timeout:35000});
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
  path.join(out,filename)],{cwd:tmp});
 console.log('Recorded',filename,'at 1× from',live.length,'compositor frames');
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
async function testUnits(browser,tmp){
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
 if(process.env.UNIT_VIDEO==='1'){
  await frame('pull',441.5,21662,12675,5);
  await record(page,await page.context().newCDPSession(page),tmp,432,'units-07m12.mp4');
 }
 await page.close();
}
async function testObjects(browser){
 const shot=async(id,k,at,caption)=>{
  const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
  await page.goto(origin+'/replay.html?t='+at);
  await page.waitForSelector('#roster button',{timeout:90000});
  const labels=await page.evaluate(({at,k})=>{
   stop();setView('all');battle.p.overrides['skill:'+k]=true;
   seek(at);
   const s=battle.at(at,view);
   const unit=s.areas.find(x=>x.key===k&&x.unit);
   const move=s.moves.find(x=>x.key===k);
   const anchor=unit?.point??move?.origin;
   if(!anchor)throw Error('Missing '+k+' at '+at);
   setZoom(7.5);
   const [u,v]=pos(...anchor);
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   if(move&&(s.flights.some(f=>f.cast===move.cast)||Math.hypot(move.dest[0]-anchor[0],move.dest[1]-anchor[1])<100))
    throw Error('Expected direct self hop with a measured landing');
   return Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent);
  },{at,k});
  assert.ok(labels.some(s=>s.includes(caption)),JSON.stringify(labels));
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.locator('.map').screenshot({path:path.join(out,k+'.png')});
  await page.close();
 };
 await shot('9166599963','elder_titan_ancestral_spirit',95,'灵体游魂');
 await shot('9167449899','snapfire_firesnap_cookie',221.134,'龙炎饼干');
}
async function testProjectiles(browser){
 const shot=async(id,key,at,caption,count)=>{
  const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
  await page.goto(origin+'/replay.html?t='+at);
  await page.waitForSelector('#roster button',{timeout:90000});
  const labels=await page.evaluate(({key,at,count})=>{
   stop();setView('all');
   const selectable=[...battle.choices(at,view).groups.values()].some(g=>g.has(key));
   if(!selectable)throw Error('Missing skill preference '+key);
   const flights=()=>battle.at(at,view).flights.filter(x=>x.key===key);
   const units=()=>battle.unitsAt(Math.round(at*1000),flights());
   battle.p.overrides['skill:'+key]=false;
   if(flights().length)throw Error('Disabled '+key+' still visible');
   battle.p.overrides['skill:'+key]=true;
   seek(at);
   const visible=flights(),targets=units().filter(u=>u.targeted);
   if(targets.length!==count)throw Error(key+' targets '+targets.length);
   const positions=units().map(u=>[u.handle,u.x,u.y,u.hp]);
   for(const side of ['rad','dire']){
    setView(side);
    if(flights().length||units().some(x=>x.targeted))throw Error('Revealed '+key+' in '+side);
    if(JSON.stringify(positions)!==JSON.stringify(units().map(u=>[u.handle,u.x,u.y,u.hp])))
     throw Error('Changed units in '+side);
   }
   setView('all');seek(at+1);seek(at);
   if(JSON.stringify(visible)!==JSON.stringify(flights()))throw Error('Rewind '+key);
   const points=visible.map(f=>f.tail).concat(targets.map(u=>[u.x,u.y]));
   const center=i=>points.reduce((n,p)=>n+p[i],0)/points.length;
   setZoom(key==='kez_falcon_rush'?10:8);
   const [u,v]=pos(center(0),center(1));
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   if(targets.some(q=>project(q.x,q.y).some(x=>x<0||x>100)))throw Error('Off-screen target');
   return Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent);
  },{at,key,count});
  assert.ok(labels.some(s=>s.includes(caption)),JSON.stringify(labels));
  if(key==='witch_doctor_maledict')assert.ok(labels.includes('巫蛊咒术 ×8'),JSON.stringify(labels));
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.locator('.map').screenshot({path:path.join(out,key+'.png')});
  await page.close();
 };
 for(const [id,key,ms,caption,kinds] of require('./test-battle-targets.cjs').cases)
  await shot(id,key,ms/1000,caption,kinds.length);
}
async function testAim(browser){
 const page=await openPlayer(browser,path.resolve(samples,'9166249949.json'));
 await page.goto(origin+'/replay.html?t=114.8');
 await page.waitForSelector('#roster button',{timeout:90000});
 for(const [name,ms,hero,count,delay] of [
   ['unit',114600,0,1,220],['point',209600,-1,1,245],
   ['razor',2835500,4,3,334],['fan',2988367,-1,3,345]
 ]){
  const result=await page.evaluate(({ms,delay})=>{
   stop();setView('all');
   const key='lion_impale',b=data.battle;
   const id=b.casts.findIndex(c=>b.names[c[1]]===key&&c[0]===ms);
   if(id<0)throw Error('Missing cast '+ms);
   const row=b.casts[id],at=(ms+delay)/1000;
   battle.p.overrides['skill:'+key]=true;
   const read=()=>{
    const scene=battle.at(at,view);
    return {cast:scene.casts.find(x=>x.cast===id),paths:scene.flights.filter(x=>x.cast===id)};
   };
   seek(at);const {cast,paths}=read();
   if(!cast||!paths.length)throw Error('Missing paths '+ms);
   const positions=[cast.origin,...paths.map(f=>f.head)];
   const center=i=>(Math.min(...positions.map(p=>p[i]))+Math.max(...positions.map(p=>p[i])))/2;
   setZoom(10);const [u,v]=pos(center(0),center(1));
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   if(positions.some(p=>project(...p).some(x=>x<0||x>100)))throw Error('Off-screen path');
   const earlier=JSON.stringify(read());
   seek(at+1);seek(at);
   if(JSON.stringify(read())!==earlier)throw Error('Changed after rewind '+ms);
   return {order:row[11],aim:cast.aim,evidence:row[16],target:row[3],point:row.slice(17,19),
    handles:paths.map(p=>p.handle)};
  },{ms,delay});
  assert.equal(result.order,hero<0?5:6);
  assert.equal(result.evidence,hero<0?0:3);
  assert.equal(result.target,hero);
  assert.deepEqual(result.aim,hero<0?null:result.point);
  assert.equal(result.handles.length,count);
  assert.equal(new Set(result.handles).size,count);
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.locator('.map').screenshot({path:path.join(out,'lion-'+name+'.png')});
 }
 await page.close();
 // One ground order caught two heroes. Neither victim was selected.
 const mk=await openPlayer(browser,path.resolve(samples,'9168341861.json'));
 await mk.goto(origin+'/replay.html?t=104.4');
 await mk.waitForSelector('#roster button',{timeout:90000});
 const strike=await mk.evaluate(()=>{
  stop();setView('all');
  const key='monkey_king_boundless_strike',at=104.4;
  battle.p.overrides['skill:'+key]=true;
  seek(at);
  const scene=battle.at(at,view),cast=scene.casts.find(c=>c.key===key);
  const hits=scene.hits.filter(h=>h.key===key),row=data.battle.casts[cast.cast];
  const stroke=scene.areas.find(a=>a.cast===cast.cast&&a.impact&&a.axis);
  if(!stroke||stroke.radius!==150||Math.abs(Math.hypot(stroke.axis[0]-stroke.point[0],
    stroke.axis[1]-stroke.point[1])-1100)>.01)throw Error('Missing Boundless Strike geometry');
  const points=[cast.point,stroke.point,stroke.axis,...hits.map(h=>h.point)];
  const center=i=>(Math.min(...points.map(p=>p[i]))+Math.max(...points.map(p=>p[i])))/2;
  setZoom(10);const [u,v]=pos(center(0),center(1));
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  if(points.some(p=>project(...p).some(x=>x<0||x>100)))throw Error('Off-screen strike');
  return [row[0],row[11],row[3],cast.aim,hits.map(h=>data.heroNames[h.target]).sort()];
 });
 assert.deepEqual(strike,[104233,5,-1,null,['slark','spirit_breaker']]);
 await mk.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
 await mk.locator('.map').screenshot({path:path.join(out,'monkey-king-point.png')});
 await mk.close();
}
async function testBlocks(browser){
 const {id,time}=require('./test-battle-blocks.cjs');
 const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
 await page.goto(origin+'/replay.html?t='+time/1000);
 await page.waitForSelector('#roster button',{timeout:90000});
 const result=await page.evaluate(t=>{
  stop();setView('all');seek(t);
  const markers=()=>battle.at(t,view).actions.filter(x=>x.key==='item_sphere');
  const [block]=markers();
  if(!block||markers().length!==1||block.type!==2)throw Error('Linken marker');
  const owner=data.teams[block.actor]===2?'rad':'dire';
  setView(owner==='rad'?'dire':'rad');
  if(markers().length)throw Error('Private item');
  setView(owner);
  if(!markers().length)throw Error('Missing own block');
  setView('all');seek(t+2);seek(t);
  const {casts,connections}=battle.at(t,view),charge=casts.find(r=>r.key==='spirit_breaker_charge_of_darkness');
  if(!charge||connections.some(c=>c.cast===charge.cast))throw Error('Blocked charge');
  setZoom(3.5);
  const [u,v]=pos((block.point[0]+charge.point[0])/2,(block.point[1]+charge.point[1])/2);
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  return Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent);
 },time/1000);
 assert.ok(result.some(s=>s.includes('林肯法球')&&s.includes('抵挡')),JSON.stringify(result));
 assert.ok(result.some(s=>s.includes('暗影冲刺')),JSON.stringify(result));
 await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
 await page.locator('.map').screenshot({path:path.join(out,'item_sphere.png')});
 await page.close();
}
async function testConnections(browser){
 for(const [id,key,ms,handle,caption] of require('./test-battle-connections.cjs').scenes){
  const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
  const at=ms/1000;
  await page.goto(origin+'/replay.html?t='+at);
  await page.waitForSelector('#roster button',{timeout:90000});
  const labels=await page.evaluate(({key,at,handle})=>{
   stop();setView('all');seek(at);
   const links=()=>battle.at(at,view).connections.filter(c=>c.key===key);
   const [line]=links();
   if(!line||line.handle!==handle||links().length!==1)throw Error(key+' target');
   const owner=data.teams[line.actor]===2?'rad':'dire';
   for(const side of ['rad','dire']){
    setView(side);
    if(links().length!==+(side===owner))throw Error(key+' team view');
    if(!battle.unitsAt(Math.round(at*1000)).some(u=>u.handle===handle))throw Error(key+' missing unit');
   }
   setView('all');
   battle.p.overrides['skill:'+key]=false;
   if(links().length)throw Error(key+' hidden skill');
   delete battle.p.overrides['skill:'+key];
   seek(at+8);seek(at);
   if(JSON.stringify(links()[0])!==JSON.stringify(line))throw Error(key+' rewind');
   const [a,b]=[line.origin,line.dest];
   setZoom(key==='spirit_breaker_charge_of_darkness'?8:10);
   const [u,v]=pos((a[0]+b[0])/2,(a[1]+b[1])/2);
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   if([a,b].some(q=>project(...q).some(x=>x<0||x>100)))throw Error('Off-screen connection');
   const map=document.querySelector('.map').getBoundingClientRect(),from=project(...a),to=project(...b);
   return Array.from(document.querySelectorAll('.battleLabel'),e=>{
    const box=e.getBoundingClientRect();
    for(let i=0;i<=100;i++){
     const x=map.left+map.width*(from[0]+(to[0]-from[0])*i/100)/100;
     const y=map.top+map.height*(from[1]+(to[1]-from[1])*i/100)/100;
     if(x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)throw Error(key+' label on line '+e.textContent);
    }
    return e.textContent;
   });
  },{key,at,handle});
  assert.ok(labels.some(s=>s.includes(caption)),JSON.stringify(labels));
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await page.locator('.map').screenshot({path:path.join(out,key+'.png')});
  await page.close();
 }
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
  if(file==='--aim'){
   assert.ok(samples,'node scripts/capture-battle.cjs --aim out-dir exported-samples-dir');
   await testAim(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS Earth Spike single and triple launches, rewind and one ground strike hitting two heroes');
   return;
  }
  if(file==='--blocks'){
   assert.ok(samples,'node scripts/capture-battle.cjs --blocks out-dir exported-samples-dir');
   await testBlocks(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS Linken block, team privacy and backward seek');
   return;
  }
  if(file==='--connections'){
   assert.ok(samples,'node scripts/capture-battle.cjs --connections out-dir exported-samples-dir');
   await testConnections(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS moving creep endpoints, team privacy and backward seeks');
   return;
  }
  if(file==='--targets'){
   assert.ok(samples,'node scripts/capture-battle.cjs --targets out-dir exported-samples-dir');
   await testProjectiles(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS projectile choices, live targets, rewind and team visibility');
   return;
  }
  if(file==='--units'){
   assert.ok(samples,'node scripts/capture-battle.cjs --units out-dir exported-samples-dir');
   await testUnits(browser,tmp);
   await testObjects(browser);
   assert.deepEqual(errors,[]);
   console.log('PASS waves, pull, bounce targets, Spirit Bear, Ancestral Spirit and Firesnap Cookie');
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
