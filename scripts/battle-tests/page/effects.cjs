'use strict';
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out},rules){
 const overrides=rules.flatMap(rule=>rule.overrides||[]);
 async function replay(id,t){
  const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
  await page.goto(origin+'/replay.html?t='+t);
  await page.waitForSelector('#roster button');
  return page;
 }
 async function frame(page,t,side,x,y,name){
  const state=await page.evaluate(({t,side,x,y,overrides})=>{
   stop();setView(side);seek(t);setZoom(7.2);
   for(const k of overrides)battle.p.overrides['skill:'+k]=true;
   const scene=battle.at(t,view);
   const [u,v]=pos(x,y);
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   const captions=[...document.querySelectorAll('.battleLabel')].flatMap(el=>
    [...el.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(n=>n.textContent));
   return {captions,areas:scene.areas};
  },{t,side,x,y,overrides});
  if(name){
   await waitForArtwork(page);
   await page.locator('.map').screenshot({path:path.join(out,name+'.png')});
  }
  return state;
 }
 const frames=rules.flatMap(({match,start,frames})=>frames.map(([order,args,verify])=>({match,start,order,args,verify})));
 let page,active;
 const captured=new Map();
 for(const {match,start,args,verify} of frames.sort((a,b)=>a.order-b.order)){
  if(active!==match){
   await page?.close();
   page=await replay(match,start);
   active=match;
  }
  const key=JSON.stringify([match,...args]);
  if(!captured.has(key))captured.set(key,await frame(page,...args));
  verify(captured.get(key));
 }
 await page?.close();
}
module.exports={capture};
