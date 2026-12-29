// Production replay path, local-only server, real DEM exports.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir)throw Error('Pass the directory with exported replays');
const web=path.resolve(__dirname,'../web'),origin='http://localhost';
const errors=[];
async function pageFor(browser,id,time){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id+(time==null?'':'&t='+time));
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
   s],(_,value)=>value instanceof Map||value instanceof Set?[...value]:value)};
  const tick=d=>{const f=cb;cb=null;now+=d;if(!f)throw Error('missing frame');f(now)};
  // Cancel pending native tile paints before replacing cancelAnimationFrame.
  stop();setView('all');setZoom(1);
  try{
   Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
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
  stop();setView(side);seek(time);setZoom(z);
  const t=Math.round(time*1000),names=Array.isArray(focus)?focus:[focus];
  const points=typeof names[0]==='number'?(side==='all'?[names]:[]):
   names.map(name=>battle.hero(data.heroNames.indexOf(name),t,side)).filter(Boolean);
  if(points.length){
   const mean=i=>points.reduce((sum,p)=>sum+p[i],0)/points.length;
   const [x,y]=pos(mean(0),mean(1));
   manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  if(side==='all'&&!points.length)throw Error('Missing focus '+focus+' at '+time);
  if(zoom!==z||view!==side||Math.abs(seekTime-time)>.001)throw Error('View mismatch');
 },{time,side,z,focus});
}
module.exports=async function capture(cases){
 if(!out)throw Error('Pass the output directory for screenshots');
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  let page,id,clocks=0,views=0;
  for(const [match,t,stem,z,focus,perspective] of cases){
   if(id!==match){
    if(page)await page.close();
    page=await pageFor(browser,match);id=match;
   }
   await observe(page,t,'all',z,focus);
   if(perspective)await page.evaluate(side=>setView(side),perspective);
   await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.jpg'),quality:90,animations:'disabled'});
   clocks+=await clock(page,[t]);
   for(const side of ['rad','dire','all'])for(const level of [2,4,8]){
    await observe(page,t,side,level,focus);views++;
   }
   await page.evaluate(()=>{
    for(const g of ['state','item','skill'])BattleIndex.select(battle.p,g,'all');
    renderMap();
    for(const l of ['areas','states','flights','items']){
     battle.p.layers[l]=false;renderMap();battle.p.layers[l]=true;
    }
    for(const g of ['state','item','skill'])BattleIndex.select(battle.p,g,'default');
    renderMap();
   });
   console.log(match,t,stem,'ok');
  }
  assert.deepEqual(errors,[]);
  console.log('Zoom/views:',views,'pause/rates/reverse:',clocks);
 }finally{await browser.close()}
};
module.exports.pageFor=pageFor;
