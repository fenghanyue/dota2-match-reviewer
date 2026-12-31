// Node + Playwright + local Chromium. Run the same JS operations in each
// checkout. Each trial uses a new browsing context and cold asset cache.
'use strict';
const {chromium}=require('playwright');
const probes=require('./battle-tests/benchmarks.cjs').benchmarks();
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {once}=require('node:events'),assert=require('node:assert/strict');
const [oldWeb,oldJson,newWeb,newJson,rounds='3',start='2476',...coords]=process.argv.slice(2);
// BATTLE_ALL=1 selects every event group, including optional groups.
// Optional BATTLE_ZOOM changes the camera, BATTLE_RAW records every measured
// operation as JSONL. BATTLE_SINGLE records a baseline before a port begins.
const scale=Number(process.env.BATTLE_ZOOM||8);
assert.ok([2,4,8].includes(scale),'BATTLE_ZOOM must be 2, 4 or 8');
const focus=coords.map(Number),all=process.env.BATTLE_ALL==='1';
if(focus.length&&(focus.length!==2||focus.some(n=>!Number.isFinite(n)||n<0||n>32768)))
 throw Error('Expected two world coordinates for the camera');
if(!newJson||!Number.isInteger(+rounds)||+rounds<1||!Number.isFinite(+start))throw Error('node scripts/benchmark-battle.cjs old/web old.json web new.json [rounds] [startSeconds] [worldX worldY]');
const builds=[[oldWeb,oldJson],[newWeb,newJson]].map(([root,file])=>({root:fs.realpathSync(root),file:fs.realpathSync(file)}));
const mime={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml'};
const percentile=(values,q)=>[...values].sort((a,b)=>a-b)[Math.floor(q*values.length)];
async function measure(browser,url,seconds){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 try{
  await page.goto(url+'/replay.html?t='+seconds,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof data!=='undefined'&&data&&document.querySelector('#roster button'),null,{timeout:120000});
  const trial=async ({base,focus,all,scale},checks)=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const ready=performance.now(),drag=[],frames=[];
   if(all){
    for(const group of Object.keys(BattleIndex.groupKeys))BattleIndex.select(battle.p,group,'all');
    battle.p.layers.attacks=true;
   }
   // Force layout on each step. Exclude the wait between callbacks.
   const run=(cost,at)=>{
    const t=performance.now();
    seek(at);void document.body.offsetWidth;
    cost.push(performance.now()-t);
   };
   for(let i=1;i<=80;i++)run(drag,(i*767.28)%endTime());
   const t=Math.max(0,Math.min(base,endTime()-6));
   if(focus.length){
    seek(t);setZoom(scale);
    const [x,y]=pos(...focus);
    manualCamera=true;follow=false;panX=.5-x/100*zoom;panY=.5-y/100*zoom;renderMap();
    if(zoom!==scale)throw Error('Expected '+scale+'x zoom');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   }
   for(let i=0;i<180;i++)run(frames,t+i/30);
   const chosen=(category,key)=>BattleIndex.chosen(battle.p,category,key);
   const metrics=checks.map(check=>check({data,all,t,chosen}));
   // The real loop skips updates when a frame falls behind and also
   // checks for crossed events. Time its work separately from fixed seeks.
   const playback=[],draw=seek;
   seek(t);
   let framesDrawn=0,raf;
   const countFrame=()=>{framesDrawn++;raf=requestAnimationFrame(countFrame)};
   seek=(...args)=>{
    const before=performance.now();
    draw(...args);void document.body.offsetWidth;
    playback.push(performance.now()-before);
   };
   const began=performance.now();
   try{
    raf=requestAnimationFrame(countFrame);
    play();
    await new Promise(resolve=>setTimeout(resolve,6000));
   }finally{cancelAnimationFrame(raf);stop();seek=draw}
   const elapsed=(performance.now()-began)/1000;
   if(!playback.length)throw Error('Playback did not advance');
   return {id:data.id,ready,drag,frames,playback,base:t,metrics,
    modules:battle.modules?[...battle.modules].sort():null,updatesPerSecond:playback.length/elapsed,rafPerSecond:framesDrawn/elapsed,heap:performance.memory.usedJSHeapSize,
    roster:document.querySelectorAll('#roster button').length};
  };
  const {metrics,...stats}=await page.evaluate(probes.expression(trial,{base:seconds,focus,all,scale}));
  for(const [key,value] of Object.entries(probes.unpack(metrics))){
   assert(!(key in stats),'duplicate trial metric '+key);
   stats[key]=value;
  }
  if(all){
   // Measure retained heap after collection outside the timed loop. Repeat
   // a full match scan to detect accidental growth on successive seeks.
   stats.retained=[];
   for(let i=0;i<3;i++){
    await page.evaluate(async ([scan,t])=>{
     if(scan)for(let j=0;j<100;j++)seek(endTime()*j/100);
     seek(t);
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    },[i,stats.base]);
    await page.requestGC();
    stats.retained.push(await page.evaluate(()=>performance.memory.usedJSHeapSize));
   }
  }
  assert.deepEqual(errors,[]);assert.equal(stats.roster,10);
  return stats;
 }finally{await page.close()}
}
async function main(){
 const trials=[[],[]];
 let build=builds[0];
 const server=http.createServer((req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname;
  const file=p==='/data/replay.json'?build.file:path.resolve(build.root,'.'+p);
  if(!(file===build.file||file.startsWith(build.root+path.sep))||!fs.existsSync(file)||!fs.statSync(file).isFile()){
   res.writeHead(404);res.end();return;
  }
  const ext=path.extname(file).slice(1);
  res.setHeader('Content-Type',mime[ext]||'image/'+ext);
  res.setHeader('Cache-Control','no-store');
  fs.createReadStream(file).pipe(res);
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 let browser;
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,
    args:['--disable-dev-shm-usage','--enable-precise-memory-info']});
  for(let i=0;i<Number(rounds);i++){
   for(const j of process.env.BATTLE_SINGLE==='1'?[0]:i%2?[1,0]:[0,1]){
    build=builds[j];
    const s=await measure(browser,origin,Number(start));
    assert.equal(trials[0][0]?.id??s.id,s.id);
    trials[j].push(s);
    if(process.env.BATTLE_RAW)fs.appendFileSync(process.env.BATTLE_RAW,JSON.stringify({
     round:i+1,build:j?'new':'baseline',chromium:browser.version(),all,focus,zoom:focus.length?scale:1,...s
    })+'\n');
   }
  }
  const summarise=(list,i)=>{
   const q=(k,p)=>Number(percentile(list.flatMap(x=>x[k]),p).toFixed(2));
   const cost=k=>({p50:q(k,.5),p95:q(k,.95)});
   return {id:list[0].id,base:list[0].base,...(focus.length?{zoom:scale,focus}:{}),build:i?'new':'baseline',rounds:list.length,chromium:browser.version(),
    bytes:fs.statSync(builds[i].file).size,readyMs:q('ready',.5),seekMs:cost('drag'),stepMs:cost('frames'),
    playbackMs:cost('playback'),updates:list.map(x=>x.playback.length),
    ...(focus.length||all?{updatesPerSecond:q('updatesPerSecond',.5),rafPerSecond:q('rafPerSecond',.5)}:{}),
    ...(all?{all:true,...probes.fields(list[0]),retainedMiB:[0,1,2].map(j=>
     +(percentile(list.map(x=>x.retained[j]),.5)/1048576).toFixed(1))}:{}),
    maxHeapMiB:+(Math.max(...list.map(x=>x.heap))/1048576).toFixed(1)};
  };
  console.log(JSON.stringify(trials.filter(xs=>xs.length).map(summarise),null,2));
 }finally{
  if(browser)await browser.close();
  server.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
