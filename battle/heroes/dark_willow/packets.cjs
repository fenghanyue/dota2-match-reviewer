'use strict';
const assert=require('node:assert/strict');
const key='dark_willow_bedlam';
const bedlamShots=new Set(['dark_willow_willowisp_base_attack','dw_2021_willow_wisp_bedlam_projectile']);
function watch({particle},{wisps}){
 if(bedlamShots.has(particle))wisps.seen++;
}
function paired(d,r,f,track,{wisps}){
 const tag=d.id+' Bedlam '+r.tick;
 assert.ok(bedlamShots.has(r.particle),tag);
 assert.ok(r.type===1&&r.ability>0&&r.from>0&&r.speed===1500,tag);
 assert.deepEqual([f[0],f[10],f[11]],[r.ms,r.x,r.y],tag);
 wisps.paired++;
 if(track)wisps.creeps++;
 if(r.origin==='removed'){
  assert.equal(f[6],-1,tag+' unproven owner');
  wisps.removed.push([r.tick,r.ms,r.id,r.from,r.to,r.ability,r.x,r.y,f[1],f[15],+!!track,r.particle]);
 }else assert.equal(r.origin,'entity',tag);
}
function finish(d,{wisps}){
 assert.equal(wisps.paired,wisps.seen,d.id+' Bedlam packets');
}
const initialize=()=>({wisps:{seen:0,paired:0,creeps:0,removed:[]}});
module.exports={key,initialize,watch,paired,finish,untracked:true,rank:5};
