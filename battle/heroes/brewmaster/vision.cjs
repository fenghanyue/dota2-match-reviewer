'use strict';
const assert=require('node:assert/strict');
function begin({d,b,frameIndex,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const row of b.brewStates||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[11].length;j+=4)boundary(row[11][j]);
  }
 }
 function scene({s,t,team}){
  for(const m of s.brewStates?.values()??[]){
   if(!m.copy)assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden brew target');
   if(!m.handle)continue;
   const r=b.brewStates.find(r=>r[0]===m.from&&r[1]>t&&r[5]===m.handle&&r[2]===Number(m.burning));
   assert.ok(r&&r[0]<=t&&(d.teams[m.target]===team||visible(r[8],team)),d.id+' unverified brew mark');
   if(m.copy){
    let i=-1;for(let j=0;j<r[11].length&&r[11][j]<=t;j+=4)i=j;
    assert.ok(i>=0&&(d.teams[m.target]===team||visible(r[11][i+3],team)),d.id+' hidden brew clone');
    assert.deepEqual(Array.from(m.point),r[11].slice(i+1,i+3));
   }
  }
 }
 function nativeFlight(f,{t,team}){
  if(f.key==='brewmaster_earth_hurl_boulder'){
   const c=b.casts[f.cast],row=b.flights.find(r=>r[6]===f.cast&&r[9]===f.handle&&r[0]<=t&&t<r[1]);
   assert.ok(c&&row&&row[7]===c[5]&&row[8]===c[7]&&row[16]===c[6]&&c[3]===f.target&&
    d.teams[c[24]]===team&&visible(row[14],team)&&known(f.target,t,team),d.id+' hidden Brewling flight');
   for(let i=frameIndex(d.frames,row[0]/1000);i<=frameIndex(d.frames,t/1000);i++)
    assert.ok(d.teams[f.target]===team||visible(d.frames[i][2]?.[f.target]?.[7],team),d.id+' hidden boulder target');
   return true;
  }
 }
 function flight(f,{t,team,side}){
  if(f.key==='brewmaster_cinder_brew'){
   const flight=b.flights.find(r=>r[5]===2&&r[9]===f.handle&&r[3]===f.actor&&r[0]<=t&&t<r[1]);
   const own=flight&&b.names[flight[2]]===f.key&&
     b.names[b.casts[flight[6]]?.[1]]===f.key&&b.casts[flight[6]][2]===f.actor&&
     b.casts[flight[6]][5]===flight[7]&&b.casts[flight[6]][0]<=t;
   assert.ok(own&&d.teams[f.actor]===team&&f.target===-1&&!f.targetHandle&&flight,
     d.id+' observer trajectory in '+side);
   return true;
  }
 }
 function hit(h,{t,team}){
  if(h.target===-1&&h.key==='brewmaster_thunder_clap'){
   const mode=2;
   const row=b.brewStates?.find(r=>r[2]===mode&&r[4]===h.actor&&r[5]===h.handle&&
    !!r[10]&&Math.abs(r[0]-h.at)<=35);
   assert.ok(row&&h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team),d.id+' unconfirmed clone hit');
   if(d.teams[row[3]]!==team){
    let i=-1;for(let j=0;j<row[11].length&&row[11][j]<=t;j+=4)i=j;
    assert.ok(i>=0&&visible(row[8],team)&&visible(row[11][i+3],team),d.id+' hidden clone hit');
   }
   return true;
  }
 }
 return {scene,nativeFlight,flight,hit};
}
module.exports={begin,
 fields:["brewStates"],
 raw:["brewStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
