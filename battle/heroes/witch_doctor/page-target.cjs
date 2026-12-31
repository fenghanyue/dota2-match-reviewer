'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out},[id,key,ms,caption,kinds]){
 const at=ms/1000,count=kinds.length;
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
  setZoom(8);
  const [u,v]=pos(center(0),center(1));
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  if(targets.some(q=>project(q.x,q.y).some(x=>x<0||x>100)))throw Error('Off-screen target');
  return Array.from(document.querySelectorAll('.battleLabel'),e=>e.textContent);
 },{at,key,count});
 assert.ok(labels.some(s=>s.includes(caption)),JSON.stringify(labels));
 assert.ok(labels.includes('巫蛊咒术 ×8'),JSON.stringify(labels));
 await waitForArtwork(page);
 await page.locator('.map').screenshot({path:path.join(out,key+'.png')});
 await page.close();
}
module.exports={capture};
