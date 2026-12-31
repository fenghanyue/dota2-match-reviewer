'use strict';
const assert=require('node:assert/strict');
const {specialists}=require('../specialists.cjs');
const {pooled}=require('./timeline.cjs');
const registry=specialists('vision');
const detailOwners=new Map(),fieldOwners=new Map(),flags=new Map();
for(const [id,test] of registry.byId){
 for(const [namespace,keys] of Object.entries(test.flags||{})){
  if(!flags.has(namespace))flags.set(namespace,new Map());
  for(const key of keys){
   assert(!flags.get(namespace).has(key),'duplicate visibility marker '+key);
   flags.get(namespace).set(key,id);
  }
 }
 for(const key of test.details||[]){
  assert(!detailOwners.has(key),'duplicate badge detail '+key);
  detailOwners.set(key,id);
 }
 for(const key of test.fields||[]){
  assert(!fieldOwners.has(key),'duplicate scene field '+key);
  fieldOwners.set(key,id);
 }
}
const present=value=>Array.isArray(value)?value.length>0:value?.size!=null?value.size>0:!!value;
function subscribe(context){
 const {d,b}=context;
 const {forOwner,forKey}=registry.bind(context);
 const ids=new Set(d.heroNames);
 for(const k of b.names){
  if(registry.byKey.has(k))ids.add(registry.byKey.get(k));
  // Starting modifiers and non-roster units need not have a cast row.
  let name=k?.replace(/^(modifier_|npc_dota_)/,'');
  while(name){
   if(registry.byId.has(name)){
    ids.add(name);
    break;
   }
   const end=name.lastIndexOf('_');
   if(end===-1)break;
   name=name.slice(0,end);
  }
 }
 for(const [id,test] of registry.byId)if(test.raw?.some(key=>present(b[key])))ids.add(id);
 const scenes=new Map(),observers=[],restrictions=[];
 for(const id of ids){
  const session=forOwner(id);
  if(session?.scene)scenes.set(id,session.scene);
  if(session?.observer)observers.push(session.observer);
  if(session?.conceals)restrictions.push(session.conceals);
 }
 pooled(registry,forOwner,context);
 function scene(view){
  for(const callback of scenes.values())callback(view);
  // A forged output with no corresponding raw record still needs scrutiny.
  for(const field in view.s){
   const id=fieldOwners.get(field);
   if(id&&!scenes.has(id)&&present(view.s[field])){
    const callback=forOwner(id).scene;
    scenes.set(id,callback);
    callback(view);
   }
  }
 }
 function observer(all,t){for(const callback of observers)callback(all,t)}
 function flagged(type,value){
  for(const [key,id] of flags.get(type)||[])if(value[key])return forOwner(id);
 }
 const detail=tag=>forOwner(detailOwners.get(tag));
 const observed=(item,t,team)=>flagged('observed',item)?.observed(item,t,team)||
  forKey(item.key)?.observed?.(item,t,team);
 return {forOwner,forKey,scene,observer,flagged,detail,observed,restrictions};
}
module.exports={subscribe};
