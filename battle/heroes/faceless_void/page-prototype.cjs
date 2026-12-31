'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out,file,tmp,testGestures,record,errors}){
 const page=await openPlayer(browser,file);
 await page.goto(origin+'/replay.html?t=1848.565');
 await page.waitForSelector('#roster button');
 const client=await page.context().newCDPSession(page);
 await testGestures(page,client);
 await testClock(page);
 await page.evaluate(()=>{
  stop();seek(1848.565);setZoom(18322*(2400/2259)/2540);
  const [u,v]=pos(14282,18125);
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
 });
 assert.equal(await page.locator('.mapState.state0').count(),5);
 assert.equal(await page.locator('#decimal').textContent(),'30:48.565');
 await waitForArtwork(page);
 await page.screenshot({path:path.join(out,'battle-30m48.png')});
 await page.locator('.map').screenshot({path:path.join(out,'battle-30m48-map.png')});
 if(!process.env.STILL_ONLY)await record(page,client,tmp,1838,'battle-30m38.mp4');
 assert.deepEqual(errors,[]);
 console.log('PASS native pinch, pan, camera retention, reset and five badges');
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
module.exports={capture};
