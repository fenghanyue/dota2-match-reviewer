'use strict';
const {specialists}=require('../specialists.cjs');
const registry=specialists('measure');
const rulesFor=key=>registry.byId.get(registry.byKey.get(key));
const legacy=require('../../fixtures/battle/coverage-13d3fb0.json');
const historical=new Set(legacy.explicit);
const controlled=new Set();
const flightFlags=new Map();
for(const [owner,rule] of registry.byId){
 for(const kind of rule.controlled||[])controlled.add(kind);
 if(rule.linearFlag)flightFlags.set(rule.linearFlag,owner);
}

function bind(context){
 const {forKey,forOwner,requireStep}=registry.bind(context);
 function observations(names){
  const seen=new Set();
  for(const k of names){
   const owner=registry.byKey.get(k);
   if(!owner||seen.has(owner))continue;
   seen.add(owner);
   forOwner(owner).observations?.();
  }
 }
 function flight(row){
  if(row[5]===2)for(const [flag,owner] of flightFlags)if(row[20]&flag)return forOwner(owner).flight;
 }
 return {forKey,requireStep,observations,flight};
}
module.exports={bind,controlled,rulesFor,legacy,historical};
