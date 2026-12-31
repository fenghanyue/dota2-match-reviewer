'use strict';
const path=require('node:path');
async function capture(context,landscape,owners){
 const {browser,samples,openPlayer,origin,waitForArtwork,out,tmp,record}=context;
 const page=await openPlayer(browser,path.resolve(samples,landscape.file));
 await page.goto(origin+'/replay.html?t='+landscape.at);
 await page.waitForSelector('#roster button',{timeout:90000});
 const frame=async(name,t,x,y,z=7.5,preference,tracked)=>{
  const state=await page.evaluate(({t,x,y,z,preference,tracked})=>{
   stop();setView('all');
   if(preference)battle.p.overrides[preference]=true;
   seek(t);setZoom(z);
   if(z>1){
    const [u,v]=pos(x,y);
    manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   }
   const scene=battle.at(t,view),ms=Math.round(t*1000);
   const visible=battle.unitsAt(ms,scene.flights).filter(u=>project(u.x,u.y).every(v=>v>=0&&v<=100));
   return {types:[...new Set(visible.map(u=>u.kind))],targeted:visible.filter(u=>u.targeted).length,
    labels:Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent),
    flights:scene.flights.filter(f=>f.key===tracked).length};
  },{t,x,y,z,preference,tracked});
  await waitForArtwork(page);
  await page.locator('.map').screenshot({path:path.join(out,'units-'+name+'.png')});
  return state;
 };
 await landscape.landscape(frame);
 for(const check of owners)await check.capture(context,frame);
 if(process.env.UNIT_VIDEO==='1'){
  await frame('pull',441.5,21662,12675,5);
  await record(page,await page.context().newCDPSession(page),tmp,432,'units-07m12.mp4');
 }
 await page.close();
}
module.exports={capture};
