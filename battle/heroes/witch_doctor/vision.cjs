'use strict';
const assert=require('node:assert/strict');
function begin({d,b,visible,known,boundary,boundaries}){
 if(boundaries){
  for(const r of b.deathWards||[]){
   boundary(r[0]);boundary(r[1]);
   if(Array.isArray(r[10]))for(let i=0;i<r[10].length;i+=4)boundary(r[10][i]);
  }
 }
 function beforeCast(item,c,t,team){
  if(c&&item.key==='witch_doctor_death_ward'&&c[0]-t<=70&&item.elapsed!=null&&
     d.heroNames[c[2]]==='witch_doctor'&&(team==null||d.teams[c[2]]===team))
   return b.channels.some(r=>r[2]===item.cast&&r[0]<=t&&t<r[1]&&t-r[0]===item.elapsed);
 }
 function scene({s,t,team}){
  const wardTrack=r=>{
   let i=-4;
   for(let j=0;j<r[10].length&&r[10][j]<=t;j+=4)i=j;
   return i<0?[r[5],r[6],r[8]]:r[10].slice(i+1,i+4);
  };
  for(const w of s.deathWards||[]){
   const row=(b.deathWards||[]).find(r=>r[4]===w.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row,d.id+' ward without active entity '+t);
   const [x,y,mask]=wardTrack(row),actor=row[3];
   const own=d.teams[actor]===team;
   assert.ok(own||visible(mask,team),d.id+' hidden active ward');
   assert.deepEqual(Array.from(w.point),[x,y],d.id+' ward point mismatch');
   if(w.actor===-1)assert.ok(!w.form&&w.remaining===0&&w.key==='witch_doctor_death_ward');
   else assert.ok(w.actor===actor&&(own||visible(row[9],team)&&known(actor,row[0],team)),d.id+' hidden ward owner');
  }
  for(const [slot,form] of s.wardForms||[]){
   if(!form.point){
    assert.deepEqual([form.enabled,form.key,form.handle,form.remaining],[false,null,0,0],d.id+' hidden transformation details');
    continue;
   }
   const row=(b.deathWards||[]).find(r=>r[2]===1&&r[3]===slot&&r[4]===form.handle&&r[0]<=t&&t<r[1]);
   assert.ok(row,d.id+' Shard form without exact ward');
   const [x,y,mask]=wardTrack(row);
   assert.ok(d.teams[slot]===team||visible(mask,team)&&visible(row[9],team)&&known(slot,row[0],team),
    d.id+' hidden transform');
   assert.deepEqual(Array.from(form.point),[x,y],d.id+' wrong transformed position');
   assert.ok(!s.deathWards.some(x=>x.handle===form.handle),d.id+' duplicate transformed ward');
  }
 }
 function burst(h){
  if(h.burst)assert.ok(b.hits.some(r=>r[0]===h.at&&r[2]===h.actor&&r[3]===h.target&&
   b.names[r[1]]==='witch_doctor_maledict'&&(r[12]&2048)!==0),d.id+' unproven curse burst');
 }
 return {beforeCast,scene,burst};
}
module.exports={begin,
 fields:["deathWards","wardForms"],
 flags:{"burst":["burst"]},
 raw:["deathWards"]
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
