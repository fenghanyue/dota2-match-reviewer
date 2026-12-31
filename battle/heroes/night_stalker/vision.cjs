'use strict';
const assert=require('node:assert/strict');
function begin({d,b,index,visible,known}){
 function area(z,{t,team,side}){
  if(z.key==='night_stalker_void'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&(r[9]&2056)===2056);
   assert.ok(row&&z.radius===400&&z.impact&&z.from<=t&&t<z.from+275,d.id+' no confirmed Shard impact');
   if(d.teams[z.actor]!==team){
    const target=b.casts[z.cast][3];
    assert.ok(visible(row[8],team)&&known(target,z.from,team)&&known(target,t,team),
     d.id+' hidden Void primary target');
   }
  }else if(z.key==='night_stalker_crippling_fear'){
   const row=b.regions.find(r=>r[2]===z.cast&&r[0]===z.from&&(r[9]&8)&&r[0]<=t&&t<r[1]);
   assert.ok(row,d.id+' no live Fear modifier region');
   assert.deepEqual(Array.from(z.point),Array.from(index.hero(z.actor,t,side)),d.id+' displaced Fear region');
   if(d.teams[z.actor]!==team){
    let mask=row[8];for(let i=0;i<row[11].length&&row[11][i]<=t;i+=4)mask=row[11][i+3];
    assert.ok(visible(row[8],team)&&visible(mask,team),d.id+' hidden Fear aura');
   }
  }
 }
 return {area};
}
module.exports={begin
};
module.exports.boundaries={
 cast:start=>start+760,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
