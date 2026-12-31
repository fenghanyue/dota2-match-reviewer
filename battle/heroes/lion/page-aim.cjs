'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const rank=1;
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out}){
 const page=await openPlayer(browser,path.resolve(samples,'9166249949.json'));
 await page.goto(origin+'/replay.html?t=114.8');
 await page.waitForSelector('#roster button',{timeout:90000});
 for(const [name,ms,hero,count,delay] of [
   ['unit',114600,0,1,220],['point',209600,-1,1,245],
   ['razor',2835500,4,3,334],['fan',2988367,-1,3,345]
 ]){
  const result=await page.evaluate(({ms,delay})=>{
   stop();setView('all');
   const key='lion_impale',b=data.battle;
   const id=b.casts.findIndex(c=>b.names[c[1]]===key&&c[0]===ms);
   if(id<0)throw Error('Missing cast '+ms);
   const row=b.casts[id],at=(ms+delay)/1000;
   battle.p.overrides['skill:'+key]=true;
   const read=()=>{
    const scene=battle.at(at,view);
    return {cast:scene.casts.find(x=>x.cast===id),paths:scene.flights.filter(x=>x.cast===id)};
   };
   seek(at);const {cast,paths}=read();
   if(!cast||!paths.length)throw Error('Missing paths '+ms);
   const positions=[cast.origin,...paths.map(f=>f.head)];
   const center=i=>(Math.min(...positions.map(p=>p[i]))+Math.max(...positions.map(p=>p[i])))/2;
   setZoom(8);const [u,v]=pos(center(0),center(1));
   manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
   if(positions.some(p=>project(...p).some(x=>x<0||x>100)))throw Error('Off-screen path');
   const earlier=JSON.stringify(read());
   seek(at+1);seek(at);
   if(JSON.stringify(read())!==earlier)throw Error('Changed after rewind '+ms);
   return {order:row[11],aim:cast.aim,evidence:row[16],target:row[3],point:row.slice(17,19),
    handles:paths.map(p=>p.handle)};
  },{ms,delay});
  assert.equal(result.order,hero<0?5:6);
  assert.equal(result.evidence,hero<0?0:3);
  assert.equal(result.target,hero);
  assert.deepEqual(result.aim,hero<0?null:result.point);
  assert.equal(result.handles.length,count);
  assert.equal(new Set(result.handles).size,count);
  await waitForArtwork(page);
  await page.locator('.map').screenshot({path:path.join(out,'lion-'+name+'.png')});
 }
 await page.close();
}
module.exports={rank,capture};
