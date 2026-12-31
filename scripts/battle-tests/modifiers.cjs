'use strict';
const assert=require('node:assert/strict');
const {specialists}=require('./specialists.cjs');
const switchKinds=new Set();
for(const {switches,kind} of specialists('auras').byId.values()){
 for(const k of Object.keys(switches||{}))switchKinds.add(kind(k));
}
function readRaw(raw){
 const bySerial=new Map(),starts=new Map(),changes=new Set();
 for(const line of raw.trim().split(/\r?\n/)){
  const [tick,op,ms,slot,kind,serial,parent,caster,button,aura]=line.split(' ');
  if(op==='on'||op==='off'||op==='lost'){
   changes.add(tick+'/'+op+'/'+ms);
   continue;
  }
  if(op==='-'){
   const row=bySerial.get(+serial);
   if(row)row.end=+ms;
   continue;
  }
  assert.equal(op,'+');assert.ok(!bySerial.has(+serial),line);
  const row={tick:+tick,from:+ms,slot:+slot,kind,serial:+serial,parent:+parent,caster:+caster,
   button:+button,aura:+aura,end:null};
  bySerial.set(+serial,row);
  if(parent===caster&&aura==='0'&&switchKinds.has(kind)){
   const key=[tick,slot,button,kind].join('/');
   assert.ok(!starts.has(key),line);
   starts.set(key,row);
  }
 }
 return {bySerial,starts,changes};
}
module.exports={readRaw};
