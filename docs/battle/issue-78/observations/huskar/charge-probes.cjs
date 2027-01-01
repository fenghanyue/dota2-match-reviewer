'use strict';
const assert=require('node:assert/strict');
const {chargeClocks}=require('../../../../../battle/heroes/huskar/charge-clock.cjs');
const ids=['9166249949','9167119976','9168299909','9168299964','9168772455','9168899930','9169051896'];
function verify(d,model){
 const id=d.id;
 const clocks=chargeClocks(d);

 const endTimes=[...clocks.entries()].map(([r,removed])=>[r[0],r[1],removed]);
 const row={id,n:clocks.size,checks:0,mutations:0};
 const {at,run,index}=model;
 run('BattleIndex').select(index.p,'skill','all');
 for(const [r,removed]of clocks){
  const [from,end,i,handle,slot]=r;
  const c=d.battle.casts[i],team=d.teams[c[2]]===2?'rad':'dire';
  const current=(t,side)=>at(t/1000,side).connections.filter(x=>x.cast===i);
  const tracks=d.creeps.tracks.filter(u=>u[0]===handle),occupant=t=>tracks.find(u=>u[5]<=t&&t<u[4]),unit=occupant(from);
  const times=[from-1,from,from+1,(from+end-1)>>1,end-1,end,removed-1,removed,removed+1];
  for(const t of [...times,...times.slice().reverse()]){
   const hero=index.hero(c[2],t,'all'),creep=unit&&unit===occupant(t)&&index.unitsAt(t).find(u=>u.handle===handle);
   const to=slot>=0?index.hero(slot,t,'all'):creep?[creep.x,creep.y]:null;
   const seen=from<=t&&t<removed&&!!hero&&!!to;
   const all=current(t,'all');
   assert.equal(all.length,+seen,id+' '+t);
   assert.equal(current(t,team==='rad'?'dire':'rad').length,0);
   const friendly=current(t,team);
   if(!seen||creep)assert.equal(friendly.length,+seen);
   if(seen){
    assert.equal(all[0].handle,handle);
    assert.deepEqual([...all[0].origin],[...hero]);assert.deepEqual([...all[0].dest],[...to]);
   }
   row.checks+=3;
  }
 }
 const first=[...clocks.keys()][0],c=d.battle.casts[first[2]],e=d.events.find(e=>e[5]==='modifier_huskar_life_break_charge'&&e[2]==='modifier_add'&&e[0]===first[7]);
 for(const [a,n,v] of [[e,0,-1],[e,3,'rubick'],[e,4,'rubick'],[e,9,'other'],[first,1,first[1]+1],[first,3,first[3]+1],[first,5,first[5]+1],[c,7,c[7]+1]]){
  const saved=a[n]; a[n]=v;
  assert.throws(()=>chargeClocks(d),/charge/);
  a[n]=saved;row.mutations++;
 }
 row.endTimes=endTimes;
 return row;
}
module.exports={ids,verify};
