'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const rank=213;
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out}){
 const [id,k,at,caption]=['9167449899','snapfire_firesnap_cookie',221.134,'龙炎饼干'];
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
 await waitForArtwork(page);
 await page.locator('.map').screenshot({path:path.join(out,k+'.png')});
 await page.close();
}
module.exports={rank,capture};
