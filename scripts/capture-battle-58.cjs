// Exercise #58 through the production portrait replay page, with local assets.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [input,out]=process.argv.slice(2);
if(!input||!out)throw Error('Usage: node scripts/capture-battle-58.cjs <DEM exports> <screenshots>');
const web=path.resolve(__dirname,'../web'),origin='http://localhost';
const cases=[
 ['9167099869',25.90,'phoenix-fire-spirit-impact','phoenix'],
 ['9167099869',63.35,'phoenix-dive','phoenix'],
 ['9167099869',834.26,'phoenix-rebirth','phoenix'],
 ['9167099869',551.0,'phoenix-sun-ray','phoenix'],
 ['9167099869',2161.68,'phoenix-egg','phoenix'],
 ['9167099869',2162.60,'phoenix-egg-ray','phoenix'],
 ['9167099869',2163.80,'phoenix-egg-broken','phoenix'],
 ['9165559999',2469.40,'axe-call','axe'],
 ['9165559999',626.55,'axe-grave','axe'],
 ['9167659854',1163.76,'axe-blink-call','axe'],
 ['9167659854',1435.39,'axe-first-execute','axe'],
 ['9167659854',1436.80,'axe-second-execute','axe'],
 ['9165149911',2327.70,'axe-range-talent','axe'],
 ['9166159915',1720.45,'venge-missile-bounce','vengefulspirit'],
 ['9166159915',1720.81,'venge-missile-two-stuns','vengefulspirit'],
 ['9167069905',1835.15,'venge-illusion-wave','vengefulspirit'],
 ['9167069905',1836.00,'venge-illusion-swap','vengefulspirit'],
];
const errors=[];
fs.mkdirSync(out,{recursive:true});
async function open(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(input,id+'.json'),contentType:'application/json'});
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
async function inspect(page,seconds,focus,capture){
 return page.evaluate(({seconds,focus,capture})=>{
  const t=Math.round(seconds*1000),slot=data.heroNames.indexOf(focus), prefix=focus+'_';
  const select=(s,k)=>Array.isArray(s[k])?s[k].filter(q=>q.key?.startsWith(prefix)||((k.startsWith('phoenix')||k.startsWith('axe')||k.startsWith('venge'))&&(!q.key||q.key.startsWith(prefix)))):s[k] instanceof Map?[...s[k]]:s[k]??null;
  const list=['casts','areas','moves','hits','flights','projectiles','phoenixCues','phoenixEggForms','axeCalls','axeExecutes','vengeIllusions','vengeSwaps'];
  const snap=()=>{const s=battle.at(seekTime,view);return JSON.stringify(list.map(k=>select(s,k)));};
  const arrange=(side,z)=>{
   setView(side);seek(seconds);setZoom(z);
   const s=battle.at(seconds,side);
   const move=s.moves.find(a=>a.key===prefix+'nether_swap');
   const cast=s.casts.find(a=>a.key?.startsWith(prefix));
   const p=s.phoenixCues?.find(a=>a.kind===2)?.point??s.areas.find(a=>a.key?.startsWith(prefix))?.point??(move?[Math.round((move.origin[0]+move.dest[0])/2),Math.round((move.origin[1]+move.dest[1])/2)]:null)??cast?.point??s.replicas?.find(a=>a.owner===slot&&a.key?.includes('vengefulspirit'))?.point??battle.hero(slot,t,side);
   if(p){const [x,y]=pos(...p);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();}
   if(zoom!==z)throw Error('unexpected zoom '+zoom);
  };
  stop();selectHero(null);
  let combinations=0,speeds=0;
  if(capture){
   for(const side of ['all','rad','dire'])for(const z of [2,4,8]){arrange(side,z);combinations++;}
   const own=Object.getOwnPropertyDescriptor(performance,'now'),raf=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
   let now=0,cb;
   const tick=d=>{const f=cb;cb=null;if(!f)throw Error('missing animation frame');f(now+=d);};
   try{
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
    window.requestAnimationFrame=f=>{cb=f;return 1;};window.cancelAnimationFrame=()=>{cb=null;};
    arrange('all',4);const expected=snap();
    for(const rate of [.25,1,2]){
     speed=rate;seek(seconds-.3);play();tick(180/rate);stop();
     const paused=snap();now+=300;if(cb||snap()!==paused)throw Error('pause changed scene');
     play();tick((seconds-seekTime)*1000/rate);stop();
     if(Math.abs(seconds-seekTime)>1e-6||snap()!==expected)throw Error('playback differs from seeking '+seconds+' @ '+rate);
     seek(seconds+1);setView('rad');setView('all');seek(seconds);
     if(snap()!==expected)throw Error('rewind differs from seeking');speeds++;
    }
   }finally{
    stop();speed=1;
    if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
    window.requestAnimationFrame=raf;window.cancelAnimationFrame=cancel;
   }
  }
  arrange('all',5);
  return {combinations,speeds,scene:JSON.parse(snap()),focus:slot,callCounts:[...document.querySelectorAll('.axe-call-count')].map(x=>x.textContent),executes:[...document.querySelectorAll('.axe-execute')].map(x=>x.textContent),illusions:document.querySelectorAll('[aria-label*=神杖幻象]').length,eggs:document.querySelectorAll('.phoenixEggTimer').length};
 },{seconds,focus,capture});
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[];
 try{
  let p,active;
  for(const [id,sec,label,hero] of cases){
   if(process.env.MATCH58&&process.env.MATCH58!==id)continue;
   if(id!==active){if(p)await p.close();p=await open(br,id);active=id;}
   {
    const info=await inspect(p,sec,hero,true);assert.ok(info.focus>=0,hero+' not in '+id);
    const cues=info.scene[6], moves=info.scene[2];
    if(!process.env.BASELINE58){
     if(label==='phoenix-egg')assert.ok(info.eggs===1&&cues.some(x=>x.kind===2));
     if(label==='phoenix-egg-ray')assert.ok(info.eggs===1&&cues.some(x=>x.kind===1));
     if(label==='phoenix-egg-broken')assert.ok(info.eggs===0&&cues.some(x=>x.kind===5)&&!cues.some(x=>x.kind===4));
     if(label==='phoenix-dive')assert.ok(cues.some(x=>x.kind===0&&x.points.length>1));
     if(label==='phoenix-sun-ray')assert.ok(cues.some(x=>x.kind===1));
     if(label==='phoenix-fire-spirit-impact')assert.ok(cues.some(x=>x.kind===3));
     if(label==='phoenix-rebirth')assert.ok(cues.some(x=>x.kind===4));
     if(label==='axe-call')assert.ok(info.callCounts.some(t=>t.includes('4')),JSON.stringify(info.callCounts));
     if(label==='axe-grave'||label==='axe-first-execute'||label==='axe-second-execute')assert.equal(info.executes.length,1);
     if(label==='venge-illusion-swap')assert.ok(moves.filter(x=>x.key==='vengefulspirit_nether_swap').length===2);
    }
    await p.waitForFunction(()=>!!document.querySelector('.map-bg')?.naturalWidth&&[...document.images].every(i=>i.complete),null,{timeout:30000});
    await p.screenshot({path:path.join(out,label+'.png'),animations:'disabled'});
    results.push({id,sec,label,...info});console.log('PASS',id,sec,label,info.combinations,info.speeds);
   }
  }
  if(p)await p.close();
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
