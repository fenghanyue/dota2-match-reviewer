'use strict';
// Exercise the same controls as the WebView, including the empty selection.
// Compare a paused direct seek with playback and a seek back from another view.
async function controls(page,t,key){
 return page.evaluate(({t,key})=>{
  const check=(ok,msg)=>{if(!ok)throw Error(key+' '+t+': '+msg)};
  const scene=()=>battle.at(seekTime,view);
  const snap=()=>JSON.stringify(scene(),(_,x)=>x instanceof Map||x instanceof Set?[...x]:x);
  const click=selector=>{
   const button=document.querySelector(selector);check(button,selector+' missing');button.click();
  };
  const units=()=>JSON.stringify(battle.unitsAt(Math.round(t*1000),scene().flights)
    .map(({handle,x,y,hp})=>[handle,x,y,hp]));
  const initial=snap(),baseUnits=units();
  for(const z of [2,4,6,8])for(const side of ['all','rad','dire']){
   setView(side);setZoom(z);
   check(zoom===z&&view===side,'view or scale');
   check(baseUnits===units(),'creep visibility changed');
   const seen=snap();seek(t+.5);seek(t);check(seen===snap(),'seek order affected '+side);
  }
  setView('all');setZoom(1);
  click('#mapLayers');click('#quickLayers [data-a="mapOptions"]');click('.mapPrefs [data-group="skill"]');
  const mode=m=>click('.mapModes [data-mode="'+m+'"]');
  const choice='.mapChoices [data-choice="'+key+'"]';
  check(document.querySelector(choice)?.getAttribute('aria-pressed')==='true','not recommended');
  mode('none');const empty=snap();
  click(choice);check(snap()!==empty,'single skill missing');
  mode('all');check(snap()!==empty,'all skills missing');
  mode('default');review.closeSheet();
  click('#mapLayers');
  const state='#quickLayers [data-layer="states"]';
  click(state);check(!battle.p.layers.states,'status switch');
  click(state);click('#mapLayers');check(initial===snap(),'preferences not restored');
  const own=Object.getOwnPropertyDescriptor(performance,'now'),request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
  let now=0,cb=null;
  const tick=delta=>{const f=cb;cb=null;now+=delta;check(f,'missing frame');f(now)};
  try{
   Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
   window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
   for(const rate of [.25,1,2]){
    speed=rate;seek(t-.25);play();tick(150/rate);stop();
    const paused=snap();now+=350;check(!cb&&snap()===paused,'pause');
    play();tick((t-seekTime)*1000/rate);stop();
    check(Math.abs(t-seekTime)<1e-6&&snap()===initial,'playback at '+rate);
    seek(t+3);seek(t);check(snap()===initial,'reverse');
   }
  }finally{
   stop();speed=1;
   if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
   window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;
  }
  return {skill:key,viewZoom:12,playback:3};
 },{t,key});
}
module.exports={controls};
