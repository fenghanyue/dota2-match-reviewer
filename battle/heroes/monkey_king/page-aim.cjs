'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const rank=2;
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out}){
 // One ground order caught two heroes. Neither victim was selected.
 const mk=await openPlayer(browser,path.resolve(samples,'9168341861.json'));
 await mk.goto(origin+'/replay.html?t=104.4');
 await mk.waitForSelector('#roster button',{timeout:90000});
 const strike=await mk.evaluate(()=>{
  stop();setView('all');
  const key='monkey_king_boundless_strike',at=104.4;
  battle.p.overrides['skill:'+key]=true;
  seek(at);
  const scene=battle.at(at,view),cast=scene.casts.find(c=>c.key===key);
  const hits=scene.hits.filter(h=>h.key===key),row=data.battle.casts[cast.cast];
  const stroke=scene.areas.find(a=>a.cast===cast.cast&&a.impact&&a.axis);
  if(!stroke||stroke.radius!==150||Math.abs(Math.hypot(stroke.axis[0]-stroke.point[0],
    stroke.axis[1]-stroke.point[1])-1100)>.01)throw Error('Missing Boundless Strike geometry');
  const points=[cast.point,stroke.point,stroke.axis,...hits.map(h=>h.point)];
  const center=i=>(Math.min(...points.map(p=>p[i]))+Math.max(...points.map(p=>p[i])))/2;
  setZoom(8);const [u,v]=pos(center(0),center(1));
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  if(points.some(p=>project(...p).some(x=>x<0||x>100)))throw Error('Off-screen strike');
  return [row[0],row[11],row[3],cast.aim,hits.map(h=>data.heroNames[h.target]).sort()];
 });
 assert.deepEqual(strike,[104233,5,-1,null,['slark','spirit_breaker']]);
 await waitForArtwork(mk);
 await mk.locator('.map').screenshot({path:path.join(out,'monkey-king-point.png')});
 await mk.close();
}
module.exports={rank,capture};
