'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,boundary,boundaries}){
 if(boundaries){
  // Test both sides of every effect lifetime plus each recorded change of
  // visibility. Positions are audited against the raw row at each sample.
  for(const row of b.phoenixCues||[]){
   boundary(row[0]);boundary(row[1]);
   let prior=-1;
   for(let j=0;j<row[10].length;j+=6){
    const mask=row[10][j+3];if(mask!==prior)boundary(row[10][j]);prior=mask;
   }
  }
 }
 function observer(all,t){
  for(const f of all.phoenixCues||[])assert.ok(f.from<=t,d.id+' future Phoenix cue');
 }
 function scene({s,t,team}){
  for(const cue of s.phoenixCues||[]){
   if(cue.kind===6){assert.ok(known(cue.target,t,team),d.id+' hidden supernova stun');continue;}
   const row=(b.phoenixCues||[]).find(r=>r[0]===cue.from&&r[2]===cue.kind&&r[4]===cue.actor&&r[5]===cue.handle&&r[3]===cue.cast);
   assert.ok(row&&row[0]<=t,d.id+' unbound Phoenix cue');
   const track=row[10],ally=d.teams[cue.actor]===team;
   let i=-6;while(i+6<track.length&&track[i+6]<=t)i+=6;
   assert.ok(i>=0&&(ally||visible(track[i+3],team)),d.id+' Phoenix effect through fog');
   assert.deepEqual(Array.from(cue.point),track.slice(i+1,i+3));
   if(cue.kind===3)assert.ok(ally,d.id+' observer-only fire impact shared');
   if(cue.kind===0){
    if(t<row[1])assert.equal(cue.result,-1);
    let first=0;if(!ally)for(let j=0;j<=i;j+=6)if(!visible(track[j+3],team))first=j+6;
    const trail=[];
    for(let j=first;j<=i;j+=6){
     const point=track.slice(j+1,j+3);
     if(!trail.length||point.some((v,k)=>v!==trail.at(-1)[k]))trail.push(point);
    }
    assert.deepEqual(Array.from(cue.points,p=>Array.from(p)),trail,d.id+' Phoenix trail crossed hidden interval');
   }
   if(cue.passenger>=0)assert.ok(cue.passenger===row[8]&&(ally||known(cue.passenger,row[0],team)),
    d.id+' hidden egg passenger');
  }
 }
 return {observer,scene};
}
module.exports={begin,
 fields:["phoenixCues"],
 raw:["phoenixCues"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
