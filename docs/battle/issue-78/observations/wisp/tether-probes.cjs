'use strict';
const assert=require('node:assert/strict');
const {tetherTargets,checkTetherTarget}=require('../../../../../battle/heroes/wisp/tether-target.cjs');
const ids=['9167749591','9168079887','9168299964','9168562300','9168919860','9169789860','9169799865'];
function verify(d,{index,run,at}){
 const b=d.battle,points=tetherTargets(d),current=(t,i,side)=>at(t/1000,side).connections.filter(q=>q.cast===i);
 run('BattleIndex').select(index.p,'skill','all');
 const result={id:d.id,connections:points.size,units:0,checks:0,mutations:0,kinds:[0,0,0],evidence:[]};
 for(const [r,track]of points){
  const [from,end,i,handle,slot]=r;
  if(slot>=0)continue;
  const c=b.casts[i],team=d.teams[c[2]]===2?'rad':'dire';
  const tracks=d.creeps.tracks.filter(u=>u[0]===handle),occupant=t=>tracks.find(u=>u[5]<=t&&t<u[4]),unit=occupant(from);
  const label=d.id+' Io target '+handle;
  assert.ok(track&&track[6].length,label);
  result.units++;
  result.kinds[track[4]]++;
  const times=[from-1,from,from+1,(from+end-1)>>1,end-1,end,track[6][0]-1,track[6][0],track[6].at(-4)];
  const shown=[];
  for(const t of times.concat(times.slice().reverse())){
   const live=from<=t&&t<end;
   if(!live){
    for(const side of ['all','rad','dire']){
     assert.ok(current(t,i,side).every(q=>q.from!==from),label+' stale');
     result.checks++;
    }
    continue;
   }
   const creep=unit&&unit===occupant(t)&&index.unitsAt(t).find(u=>u.handle===handle);
   const seen=checkTetherTarget({t,team,actor:c[2],link:r,creep,track,index,current,label});
   result.checks+=creep?9:3;
   if(seen)shown.push(t);
  }
  result.evidence.push([i,handle,track[4],track[6].length/4,shown]);
  for(const [a,n,v] of [[r,3,handle+1],[track,4,(track[4]+1)%3],[track[6],0,track[6][0]+1],[track[6],1,track[6][1]+1],[track[6],3,track[6][3]^1]]){
   const saved=a[n];
   try{a[n]=v;assert.throws(()=>tetherTargets(d),/Io endpoint/)}
   finally{a[n]=saved}
   result.mutations++;
  }
 }
 return result;
}
module.exports={ids,verify};
