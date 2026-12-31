'use strict';
const player=require('../player-source.cjs');
const vm=require('node:vm');

function createLoader(){
 const saved=new Map(),localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 const ctx=vm.createContext({console,URLSearchParams,location:{search:''},localStorage,fetch:()=>new Promise(()=>{})});
 const run=code=>vm.runInContext(code,ctx);
 for(const file of player.files('battle'))vm.runInContext(player.source(file),ctx,{filename:file});
 return fixture=>{
  saved.clear();ctx.fixture=fixture;
  const index=run('view="all";seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);frames=data.frames;events=data.events;packState();'+
   'highlights=Review.events(data);battle=BattleIndex.create(data,statuses,highlights,towers,typeof battleSupplement==="function"?battleSupplement:invocations?.byCast);battle');
  return {index,run,at:(t,side='all')=>index.at(t,side),slot:k=>fixture.heroNames.indexOf(k)};
 };
}
const load=createLoader();
module.exports={load,createLoader};
