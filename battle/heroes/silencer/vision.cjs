'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const row of b.silencerStates||[]){
   boundary(row[0]);boundary(row[1]);
   for(let j=0;j<row[11].length;j+=4)boundary(row[11][j]);
  }
 }
 function hit(h,{t,team}){
  if(h.target===-1&&['silencer_last_word','silencer_curse_of_the_silent'].includes(h.key)){
   const mode=h.key==='silencer_last_word'?1:3;
   const row=b.silencerStates?.find(r=>r[2]===mode&&r[4]===h.actor&&r[5]===h.handle&&
    !!r[10]&&Math.abs(r[0]-h.at)<=35);
   assert.ok(row&&h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team),d.id+' unconfirmed clone hit');
   if(d.teams[row[3]]!==team){
    let i=-1;for(let j=0;j<row[11].length&&row[11][j]<=t;j+=4)i=j;
    assert.ok(i>=0&&visible(row[8],team)&&visible(row[11][i+3],team),d.id+' hidden clone hit');
   }
   return true;
  }
 }
 return {hit};
}
module.exports={begin,
 raw:["silencerStates"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
