// Exercise only transport, registration, ordering and lifecycle. No real
// character's effects or timing assertions belong in this harness.
'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const {escapeLabels,compactScript}=require('./bundle-labels.cjs');
const {same,requireProfile}=require('./compare-battle-index.cjs');

const {addManifest}=require('./bundle-battle-index.cjs');

function manifests(){
 const common='special_bonus_shared',native='special_bonus_unique_alpha';
 const alpha={id:'alpha',skills:['alpha_skill'],talents:[native,common]};
 const beta={id:'beta',skills:['beta_skill'],talents:[common]};
 const add=(spec,keys=Object.create(null),family='heroes')=>{
  addManifest(keys,family,spec.id,spec);
  return keys;
 };
 const keys=add(alpha);
 assert.equal(keys[native],'alpha');
 assert.equal(keys[common],undefined);
 add({...beta,eventTalents:[common]},keys);
 assert.equal(keys[common],'beta');
 assert.equal(keys.beta_skill,'beta');
 const direct={id:'item_tool',skills:['item_tool']};
 assert.equal(add(direct,undefined,'items').item_tool,'item_tool');
 for(const eventTalents of [null,common,[common,common],['special_bonus_other'],[4]])
  assert.throws(()=>add({...alpha,eventTalents}),/eventTalents/);
 assert.throws(()=>add({...alpha,eventTalents:[common]},undefined,'units'),/eventTalents/);
 assert.throws(()=>add({...alpha,skills:[native]}),/Duplicate combat key/);
 const already=add({...alpha,eventTalents:[common]});
 assert.throws(()=>add({...beta,eventTalents:[common]},already),/Multiple owners/);
 assert.throws(()=>add({...beta,skills:['alpha_skill']},keys),/Multiple owners/);
}

function labels(){
 const input=`['状态', "计时", '路径/显示', 'emoji 💡', '引号\\\'测试']`;
 const result=escapeLabels(input);
 assert.doesNotMatch(result,/[^\x00-\xff]/);
 assert.deepEqual(Array.from(vm.runInNewContext(result)),Array.from(vm.runInNewContext(input)));
 assert.equal(escapeLabels(result),result);
 for(const original of ['String.raw`标签`',"/'正则'/u.source",'const 状态 = 1;',"'\\转义'"])
  assert.equal(escapeLabels(original),original);
}

function comparisons(){
 const value={meta:new Map([[1,new Set([3,4])]]),path:new Int32Array([7,8])};
 same(value,structuredClone(value),'identical');
 for(const [left,right] of [
  [0,-0], [1,1+Number.EPSILON], [{a:undefined},{}], [[,],[undefined]],
  [new Set([1,2]),new Set([2,1])],
  [new Map([[1,0],[2,1]]),new Map([[2,1],[1,0]])],
  [{first:true,second:false},{second:false,first:true}],
  [new Int32Array([1]),new Uint32Array([1])]
 ])assert.throws(()=>same(left,right,'mismatch'),/mismatch/);
 const groups={heroes:['alpha'],items:['item_tool'],events:['events_other'],units:['unit']};
 const expected={scenes:3,playbackQueries:4,choices:2};
 const modules=['create','input','references','routing','dispatch','settings'].map(name=>({name:'index.'+name,calls:1}));
 modules.push({name:'index.scene',calls:3},{name:'index.timeline',calls:3},
  {name:'index.playback',calls:4},{name:'index.choices',calls:2});
 for(const origin of ['hero.alpha','item.item_tool','event.events_other','unit.unit'])modules.push({name:origin+'.index',calls:1});
 requireProfile({modules},groups,expected);
 for(const missing of modules)
  assert.throws(()=>requireProfile({modules:modules.filter(m=>m!==missing)},groups,expected),/profile/i);
 assert.throws(()=>requireProfile({modules:modules.concat(modules[0])},groups,expected),/duplicate profile/i);
 assert.throws(()=>requireProfile({modules},groups,{...expected,scenes:4}),/index.scene/);
 assert.throws(()=>requireProfile({modules},groups,{...expected,playbackQueries:3}),/index.playback/);
}

function indentation(){
 const source="  [\n \t'  label',\n    /  x/.test('  x'),\r\n  ]";
 const output=compactScript(source);
 assert.equal(output,"[\n'  label',\n/  x/.test('  x'),\r\n]");
 assert.deepEqual(Array.from(vm.runInNewContext(output)),Array.from(vm.runInNewContext(source)));
 assert.equal(compactScript("  '状态'"),escapeLabels("'状态'"));
 assert.equal(compactScript(output),output);
 for(const text of [
  '  String.raw`a\n   b`',"  'a\\\n   b'","  'a\\\r\n   b'","  'a\u2028   b'","  'a\u2029   b'"
 ])assert.equal(compactScript(text),text);
}

function profileCatalog(){
 // Index-only events have no manifest or corresponding presentation bundle.
 // Publishing the static catalog must not load even one definition factory.
 const registry=fs.readFileSync(path.join(__dirname,'../web/battle/registry.js'),'utf8');
 const modules=new Map([['events_only',{make:()=>assert.fail('unexpected lazy factory')}]]);
 for(const globals of [{},{ReplayProfile:{enabled:false}}]){
  const build=vm.runInNewContext(registry+'\nbuildBattleSources;',globals);
  assert.ok(build(modules,{}).registered('events_only'));
 }
 const context=vm.createContext({performance,URLSearchParams,location:{search:''}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/replay-profile.js'),'utf8'),context);
 vm.runInContext(registry,context);
 vm.runInContext('buildBattleSources',context)(modules,{});
 const profile=vm.runInContext('ReplayProfile',context);
 assert.deepEqual([...profile.snapshot().inactive],['events_only']);
 profile.start();
 profile.leave(profile.owner('events_only','index'));
 assert.deepEqual([...profile.stop().active],['events_only']);
 assert.deepEqual([...profile.snapshot().inactive],[]);
 profile.start();
 assert.deepEqual([...profile.stop().inactive],['events_only']);

 // Check the actual script set against the independently listed files.
 const expected=[];
 for(const kind of ['events','heroes','items','units']){
  const dir=path.join(__dirname,'../battle',kind);
  for(const id of fs.readdirSync(dir)){
   const owner=path.join(dir,id);
   if(fs.statSync(owner).isDirectory()&&fs.readdirSync(owner).some(name=>name==='manifest.json'||name.endsWith('.js')))
    expected.push(id);
  }
 }
 expected.sort();
 const player=require('./player-source.cjs');
 const page=vm.createContext({
  console,performance,URLSearchParams,location:{search:''},localStorage:{getItem:()=>null},
  fetch:()=>new Promise(()=>{})
 });
 for(const file of player.files('all')){
  if(file!=='map-tiles.js')vm.runInContext(player.source(file),page,{filename:file});
 }
 const actual=vm.runInContext('ReplayProfile',page);
 assert.deepEqual([...actual.snapshot().inactive],expected);
 actual.start();
 const raw=vm.runInContext('BattleSources.descriptors()',page);
 const indexed=[...raw].map(row=>row.id).sort();
 for(const id of indexed)actual.leave(actual.owner(id,'index'));
 const result=actual.stop();
 assert.deepEqual([...result.active],indexed);
 assert.deepEqual([...result.active,...result.inactive].sort(),expected);
 actual.start();
 assert.deepEqual([...actual.stop().inactive],expected);
 console.log('PASS profile catalog before playback, during playback and after restart:',expected.length,'sources');
}

function scenario(includeUnrelated,tracing){
 const calls=[],inputs=[],frames=[];
 const modules=new Map();
 const bindings={alpha_key:'alpha',foreign_action:'foreign',item_tool:'item_tool',item_start:'item_start'};
 const declare=(id,metadata={})=>{
  modules.set(id,{id,...metadata,make(){
   calls.push('load.'+id);
   return {
    validateChannel:id==='foreign'?(key,row,i,refs)=>{
     assert.equal(key,'foreign_action');
     assert.equal(row,refs.raw.channels[i]);
    }:undefined,
    open({rows,index,facts,refine,registerEffect}){
     calls.push('open.'+id);
     assert.ok(Object.isFrozen(rows));
     assert.ok(Object.values(rows).every(Object.isFrozen));
     let count=0;
     if(id==='foreign'){
      assert.deepEqual(Array.from(rows.castEntries,pair=>pair[0]),[0,2]);
      assert.equal(rows.hits.length,1);
      assert.equal(rows.links.length,1);
      assert.throws(()=>refine.append(0,{skill:'alpha_key'}),/归属/);
      assert.throws(()=>registerEffect(1,'test',['label','alpha_key']),/归属/);
     }
     const receive=(name,row,i)=>{
      assert.ok(Object.isFrozen(facts));
      inputs.push([id,name,i]);
      if(name==='casts'){
       count++;
       assert.equal(facts.readOnly(),true);
       index.add('row',row,row[0],row[0]+10,i);
      }else if(name==='channels')index.add('short',row,row[0],row[1]);
     };
     const on={};
     for(const name of ['statuses','casts','channels','hits','publicEvents'])
      on[name]=(r,i)=>receive(name,r,i);
     return {
      on,
      hideButton:id==='foreign'?(key,row)=>rows.castEntries[1][1]===row:undefined,
      queries:id==='foreign'?{readOnly:()=>true}:undefined,
      missed:{short:()=>true},
      after(frame){frame.used.push(id+'.after')},
      finish(frame){frame.used.push(id+'.finish')},
      summary(area,frame){frame.used.push(id+'.'+area.key)},
      paint:{
       row(e,frame){
        frame.out.events.push([id,count,e.extra,e.row[2]]);
        if(id!=='foreign')return;
        assert.throws(()=>index.request(frame,'missing'),/未注册/);
        for(const phase of ['finish','after','summary'])index.request(frame,phase);
       },
       short(e,frame){frame.out.events.push([id,'short'])}
      }
     };
    }
   };
  }});
 };
 declare('alpha');
 declare('foreign',{aliases:['modifier_alias']});
 declare('item_tool',{objectiveFlag:'attached'});
 const observations=['item_start','item_paid','item_artifact','item_enchant','item_scroll',
  'item_frozen','item_seen','learnt','pulse'];
 for(const id of observations)declare(id);
 if(includeUnrelated)declare('unused',{fields:['unobserved']});
 const ctx=vm.createContext({
  modules,bindings,Replay:{key:k=>k,frameIndex:()=>0},performance,
  location:{search:tracing?'?profile=1':''},URLSearchParams
 });
 const read=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/'+name+'.js'),'utf8'),ctx,{filename:name+'.js'});
 read('replay-profile');
 read('battle/registry');
 const register=vm.runInContext('buildBattleSources',ctx);
 for(const spec of [
  {aliases:['alias']},{fields:['stream']},{globals:[1]},{regionWidths:[3]},
  {objectives:['message']},{objectiveFlag:'flag'},{capabilities:{hasPacket:'column'}}
 ])assert.throws(()=>register(new Map([['alpha',spec],['foreign',spec]]),{}),/重复注册/);
 assert.throws(()=>register(modules,{modifier_alias:'alpha'}),/重复注册/);
 vm.runInContext('const BattleSources=buildBattleSources(modules,bindings);',ctx);
 read('battle/timeline');
 read('battle/visibility');
 read('battle/validation');
 read('battle/dispatch');
 read('battle/scene');
 const {BattleSources,BattleTimeline,BattleDispatch,ReplayProfile}=vm.runInContext('({BattleSources,BattleTimeline,BattleDispatch,ReplayProfile})',ctx);
 const {BattleVisibility,BattleEvidence,BattleScene}=vm.runInContext('({BattleVisibility,BattleEvidence,BattleScene})',ctx);
 assert.equal(BattleSources.owner('modifier_foreign_action_suffix'),'foreign');
 assert.equal(BattleSources.owner('modifier_alias'),'foreign');
 assert.equal(BattleSources.owner('missing_key'),null);
 assert.equal(BattleSources.owner({}),null);
 assert.deepEqual(calls,[]);
 BattleEvidence.validate({
  names:['foreign_action'],casts:[[100,0,...Array(14).fill(0)]],paths:[[]],life:[[0,1]],
  channels:[[100,101,0,400,91,0,0]],regions:[],moves:[],flights:[],hits:[],globals:[],links:[]
 },1,1);
 function mount(){
  const b={
   names:['alpha_key','foreign_action','item_tool'],
   casts:[[100,1,0],[100,0,0],[100,1,1],[100,2,-1]],hits:[[101,1]],
   links:[[100,0,-1,0,0,0,0,0,1]],channels:[[200,206,1]],unobserved:[]
  };
  b.diagnostics={unassigned:[['unresolvedCaster','unused']]};
  const first=[0,0,0,0,0,0,0,0,['start']];
  first[18]=[null,[1,2,['seen'],[null,'frozen']]];
  first[19]=['artifact','enchant'];
  first[20]=['scroll',1];
  const data={heroNames:['alpha','other'],frames:[[0,0,[first]]],battle:b,
   purchases:[[1,0,0,'paid'],[1,0,1,'item_paid']],skillUpgrades:[[2,0,0,'learnt']],
   extraDamage:[[3,0,0,1,'pulse']]};
  b.life=[[0,1],[0,1]];
  const visibility=BattleVisibility.open({data,b});
  const rules=visibility.policy('alpha');
  rules.marker(()=>[3,5]);
  rules.status(()=>false);
  rules.caster(()=>true);
  rules.source(()=>true);
  assert.deepEqual([...visibility.hero(0,100,'all')],[3,5]);
  assert.equal(visibility.stateAllowed({skill:'alpha_key'},'dire',100),false);
  assert.equal(visibility.showCast({0:100,24:0},'dire',100),true);
  assert.equal(visibility.sourceKnown({actor:'alpha',skill:'alpha_key'},'dire',100),true);
  const cfg=n=>b.names[n],castKey=c=>cfg(c?.[1]);
  const statuses=[[{sourceKey:'foreign_action',skill:'alpha_key'},{kind:'modifier_alias'}]];
  const timeline=new BattleTimeline.Intervals();
  const dispatch=BattleDispatch.open({data,b,publicEvents:[{attached:true}],statuses,cfg,castKey,timeline});
  dispatch.run(Object.freeze({policy:()=>Object.freeze({})}));
  assert.equal(dispatch.hideButton('foreign_action',b.casts[0]),false);
  assert.equal(dispatch.hideButton('foreign_action',b.casts[2]),true);
  assert.equal(dispatch.hideButton('alpha_key',b.casts[2]),false);
  assert.equal(dispatch.hideButton('unused',b.casts[2]),false);
  dispatch.attach({},new Map());
  assert.equal(timeline.missed(199,208,'all'),200);
  assert.equal(timeline.missed(210,199,'all'),null);
  const {playbackTime}=BattleScene.open({timeline});
  assert.equal(playbackTime(0.199,0.208,'all'),0.2);
  assert.equal(playbackTime(0.2,0.208,'all'),0.208);
  assert.equal(playbackTime(0.21,0.199,'all'),0.199);
  assert.ok(!dispatch.modules.has('unused'));
  for(const id of observations)assert.ok(dispatch.modules.has(id),id);
  return t=>{
   const out={events:[],areas:[{key:'alpha_key'},{key:'foreign_action'}]};
   const frame={t,out,side:'all',used:[]};
   dispatch.scene(frame);
   dispatch.after(frame);
   dispatch.summarize(frame);
   dispatch.last(frame);
   // Multiple requests in a single frame collapse. Other owners and
   // unrelated frames cannot inherit the requested completion phases.
   assert.deepEqual(frame.used,t===100?['foreign.after','foreign.foreign_action','foreign.finish']:[]);
   return out.events;
  };
 }
 const first=mount();
 assert.deepEqual(inputs,[
  ['foreign','statuses',0],['foreign','statuses',0],['item_tool','publicEvents',0],
  ['foreign','casts',0],['alpha','casts',1],['foreign','casts',2],['item_tool','casts',3],
  ['alpha','channels',0],['foreign','hits',0]
 ]);
 const expected=[['foreign',2,0,0],['alpha',1,1,0],['foreign',2,2,1],['item_tool',1,3,-1]];
 assert.deepEqual(first(99),[]);
 assert.deepEqual(first(100),expected);
 assert.deepEqual(first(110),[]);
 const second=mount();
 for(const read of [first,second,first]){
  assert.deepEqual(read(203),[['alpha','short']]);
  frames.push(read(100));
 }
 assert.ok(calls.every(s=>!s.endsWith('.unused')));
 assert.equal(calls.filter(s=>s==='load.foreign').length,1);
 assert.equal(calls.filter(s=>s==='open.foreign').length,2);
 for(const id of observations)assert.equal(calls.filter(s=>s==='open.'+id).length,2);
 const profile=ReplayProfile.stop();
 if(tracing){
  assert.ok(profile.modules.some(m=>m.name==='index.timeline'&&m.calls>0));
  assert.ok(profile.modules.some(m=>m.name==='item.item_tool.scene'&&m.calls===4));
  assert.equal(profile.modules.find(m=>m.name==='unit.foreign.validate').calls,1);
  assert.equal(profile.modules.find(m=>m.name==='unit.foreign.query').calls,12);
  assert.equal(profile.modules.find(m=>m.name==='unit.alpha.visibility').calls,8);
  assert.equal(profile.modules.find(m=>m.name==='index.playback').calls,6);
  assert.equal(profile.modules.find(m=>m.name==='unit.alpha.playback').calls,2);
  assert.ok(profile.modules.every(m=>!m.name.includes('.unused.')));
  for(const id of observations)assert.ok(profile.modules.every(m=>!m.name.endsWith('.'+id+'.scene')));
 }else assert.equal(profile.modules.length,0);
 const raw=value=>value;
 const api=Object.defineProperty({},'read',BattleSources.callback('alpha','query',raw));
 assert.equal(api.read,raw);
 ReplayProfile.start();
 assert.equal(api.read(83),83);
 assert.equal(ReplayProfile.stop().modules.find(m=>m.name==='unit.alpha.query').calls,1);
 assert.equal(api.read,raw);
 return frames;
}
manifests();
labels();
indentation();
comparisons();
profileCatalog();
const original=scenario(true,false);
assert.deepEqual(original,scenario(false,false));
assert.deepEqual(original,scenario(true,true));
console.log('PASS source routing, external origins, ordering, isolated replay instances, seeks and profiling');
