'use strict';
const assert=require('node:assert/strict');
const key='witch_doctor_maledict';
const talent='special_bonus_unique_witch_doctor_maledict_spread';
function effect(r){
 if(r.type!==1)return;
 if(r.origin!=='position'||r.from||r.ability)return;
 if(r.particle==='witchdoctor_maledict_projectile'&&r.speed===1200)return key;
}
function observe(d,r,special){
 const {tick,ms}=r;
 const learned=d.skillUpgrades.find(u=>u[3]===talent&&u[4]>0);
 const check=special[key]??={first:ms,level:learned?.[0],seen:0,paired:0,bound:0,creeps:0,hits:0,
  before:0,missing:[],maxTime:0,maxPosition:0};
 check.seen++;
 if(!learned||tick<learned[0])check.before++;
}
function pair(d,b,k,r,f,track,special){
 const skill=key;
 assert.equal(k,skill,d.id+' launch '+r.tick);
 const row=special[skill];
 row.paired++;
 if(track)row.creeps++;
 row.maxTime=Math.max(row.maxTime,Math.abs(r.ms-f[0]));
 row.maxPosition=Math.max(row.maxPosition,Math.hypot(r.x-f[10],r.y-f[11]));
 assert.ok(row.level!=null&&r.tick>=row.level,d.id+' talent '+skill);
 assert.equal(f[6],-1,d.id+' attributed a passive bounce to a nearby cast');
 if(b.hits.some(h=>h[7]===r.tick&&b.names[h[1]]===k&&Math.hypot(h[5]-r.x,h[6]-r.y)<=2))row.hits++;
}
function verify(row){
 assert.equal(row.seen,row.paired+row.missing.length);
 assert.ok(row.maxTime<=70&&row.maxPosition<=1);
}
module.exports={key,effect,observe,pair,verify,untracked:true,origin:'position',rank:2,damage:true};
