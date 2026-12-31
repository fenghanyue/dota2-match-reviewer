'use strict';
const assert=require('node:assert/strict');
const key='arc_warden_spark_wraith';
function effect(r){
 if(r.type!==1)return;
 if(r.origin==='removed'&&r.ability>0&&/^arc_warden_.*wraith_prj$/.test(r.particle))return key;
}
function observe(d,r,special){
 const {tick,ms}=r;
 const learned=undefined;
 const check=special[key]??={first:ms,level:learned?.[0],seen:0,paired:0,bound:0,creeps:0,hits:0,
  before:0,missing:[],maxTime:0,maxPosition:0};
 check.seen++;
}
function pair(d,b,k,r,f,track,special){
 const skill=key;
 assert.equal(k,skill,d.id+' launch '+r.tick);
 const row=special[skill];
 row.paired++;
 if(track)row.creeps++;
 row.maxTime=Math.max(row.maxTime,Math.abs(r.ms-f[0]));
 row.maxPosition=Math.max(row.maxPosition,Math.hypot(r.x-f[10],r.y-f[11]));
 if(f[6]>=0){
  const zones=b.regions.filter(z=>z[2]===f[6]&&z[3]===r.from&&Math.abs(z[1]-r.ms)<=70);
  assert.equal(zones.length,1,d.id+' spark source '+r.tick);
  assert.equal(b.casts[f[6]][6],r.ability);
  assert.ok(Math.hypot(zones[0][4]-r.x,zones[0][5]-r.y)<=1);
  row.bound++;
 }
}
function verify(row){
 assert.equal(row.seen,row.paired+row.missing.length);
 assert.ok(row.maxTime<=70&&row.maxPosition<=1);
}
module.exports={key,effect,observe,pair,verify,untracked:true,origin:'removed',rank:3,damage:true};
