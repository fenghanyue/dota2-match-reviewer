'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out}){
 const {id,time}=require('./checks.cjs');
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
 await waitForArtwork(page);
 await page.locator('.map').screenshot({path:path.join(out,'item_sphere.png')});
 await page.close();
}
module.exports={capture};
