'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known,boundary,boundaries}){
 const missiles=new Map();
 for(const r of b.regions)if((r[9]&17)===17&&b.names[b.casts[r[2]]?.[1]]==='gyrocopter_homing_missile')
  (missiles.get(r[3])??missiles.set(r[3],[]).get(r[3])).push(r);
 if(boundaries){
  for(const rows of missiles.values())for(const r of rows)boundary(r[22]);
 }
 function scene({s,t,team,side}){
  for(const m of s.missiles??[]){
   const r=missiles.get(m.handle)?.find(r=>t>=Math.max(r[0],r[14],r[22]??0)&&t<r[1]);
   assert.ok(r,d.id+' missile without an active observed handle');
   let x=r[4],y=r[5],mask=r[8];
   for(let i=0;i<r[11].length&&r[11][i]<=t;i+=4)[x,y,mask]=r[11].slice(i+1,i+4);
   const cast=b.casts[r[2]],own=d.teams[cast[2]]===team;
   assert.ok(own||visible(mask,team),d.id+' hidden missile unit');
   assert.deepEqual(Array.from(m.point),[x,y],d.id+' missile is not at current observed position');
   if(!own)assert.equal(m.tail,null,d.id+' unseen enemy flight tail');
   if(m.cast!==null)assert.ok(m.cast===r[2]&&(own||visible(cast[4],team)&&
    known(cast[2],cast[0],team)&&known(cast[2],t,team)),d.id+' inferred enemy missile caster');
   if(m.dest){
    assert.ok(m.cast===r[2]&&known(cast[3],t,team)&&(own||known(cast[3],cast[0],team)),d.id+' hidden missile endpoint');
    assert.deepEqual(Array.from(m.dest),Array.from(index.hero(cast[3],t,side)),d.id+' wrong missile target');
   }
  }
 }
 return {scene};
}
module.exports={begin,
 fields:["missiles"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
