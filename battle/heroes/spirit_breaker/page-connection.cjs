'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out},[id,key,ms,handle,caption]){
 const page=await openPlayer(browser,path.resolve(samples,id+'.json'));
 const at=ms/1000;
 await page.goto(origin+'/replay.html?t='+at);
 await page.waitForSelector('#roster button',{timeout:90000});
 const labels=await page.evaluate(({key,at,handle})=>{
  stop();setView('all');seek(at);
  const links=()=>battle.at(at,view).connections.filter(c=>c.key===key);
  const [line]=links();
  if(!line||line.handle!==handle||links().length!==1)throw Error(key+' target');
  const owner=data.teams[line.actor]===2?'rad':'dire';
  for(const side of ['rad','dire']){
   setView(side);
   if(links().length!==+(side===owner))throw Error(key+' team view');
   if(!battle.unitsAt(Math.round(at*1000)).some(u=>u.handle===handle))throw Error(key+' missing unit');
  }
  setView('all');
  battle.p.overrides['skill:'+key]=false;
  if(links().length)throw Error(key+' hidden skill');
  delete battle.p.overrides['skill:'+key];
  seek(at+8);seek(at);
  if(JSON.stringify(links()[0])!==JSON.stringify(line))throw Error(key+' rewind');
  const [a,b]=[line.origin,line.dest];
  setZoom(8);
  const [u,v]=pos((a[0]+b[0])/2,(a[1]+b[1])/2);
  manualCamera=true;follow=false;panX=.5-u/100*zoom;panY=.5-v/100*zoom;renderMap();
  if([a,b].some(q=>project(...q).some(x=>x<0||x>100)))throw Error('Off-screen connection');
  const map=document.querySelector('.map').getBoundingClientRect(),from=project(...a),to=project(...b);
  return Array.from(document.querySelectorAll('.battleLabel'),e=>{
   const box=e.getBoundingClientRect();
   for(let i=0;i<=100;i++){
    const x=map.left+map.width*(from[0]+(to[0]-from[0])*i/100)/100;
    const y=map.top+map.height*(from[1]+(to[1]-from[1])*i/100)/100;
    if(x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)throw Error(key+' label on line '+e.textContent);
   }
   return e.textContent;
  });
 },{key,at,handle});
 assert.ok(labels.some(s=>s.includes(caption)),JSON.stringify(labels));
 await waitForArtwork(page);
 await page.locator('.map').screenshot({path:path.join(out,key+'.png')});
 await page.close();
}
module.exports={capture};
