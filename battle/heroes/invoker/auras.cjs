'use strict';
const assert=require('node:assert/strict');
const kind=k=>'modifier_'+k;
const {load}=require('../../../scripts/battle-tests/player.cjs');
function setup(d){
 const m=load(d);
 for(const g of ['skill','item','state'])m.run('BattleIndex').select(m.index.p,g,'all');
 return m;
}
function fixture(k,hero){
 const names=[k,kind(k)],heroes=[hero,'meepo','rubick'];
 const row=mask=>[10000,15000,100,100,100,100,1,mask,[],[]];
 return {id:'123',duration:10,mapBuild:'dota_v7053',heroNames:heroes,teams:[2,3,3],events:[],
  frames:[[1,0,[row(15),row(15),row(15)]],[106,6,[row(5),row(15),row(15)]]],
  battle:{version:1,names,casts:[],paths:[[],[],[]],life:[[0,1],[0,1],[0,1]],
   moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]}};
}
function log(d,t,mode,target=0,source=0,mask=15){
 const [k,e]=d.battle.names;
 const event=[100+t,t,'modifier_'+mode,d.heroNames[source],d.heroNames[target],e,0,target===source?-1:.5,null,k,mask,null,target===source?0:8];
 d.events.push(event);return event;
}
function aura(d,t,to,source=0){
 const r=[t*1000,1,1,source,500+source,123+d.battle.links.length,501,500+source,0,to<0?-1:to*1000,500,600+source];
 d.battle.links.push(r);return r;
}
const examples=[
 [2,()=>{
  const g=fixture('invoker_ghost_walk','invoker');
  log(g,1,'add',1);log(g,5,'remove',1);aura(g,1,5);
  log(g,6,'add',1);aura(g,6,-1);
  assert.equal(setup(g).at(3).badges.size,1);
  assert.equal(setup(g).at(10).badges.size,1);
  for(const change of [l=>l[0]+=71,l=>l[9]+=71,l=>l[3]=2,l=>l[8]=1,l=>l[1]=2,
    l=>l[4]=0,l=>l[11]=16777215,l=>l[6]=0,l=>l[7]=0]){
   const v=structuredClone(g);change(v.battle.links[0]);assert.equal(setup(v).at(3).badges.size,0);
  }
  const dup=structuredClone(g);aura(dup,1,5,0);assert.equal(setup(dup).at(3).badges.size,0);
  const sources=structuredClone(g);
  sources.events.splice(1,0,[102,2,'modifier_add','rubick','meepo',g.battle.names[1],0,.5,null,g.battle.names[0],15,true,8]);
  log(sources,8,'remove',1,2);aura(sources,2,8,2);
  const separate=setup(sources);
  assert.equal(separate.at(4).badges.get(1).length,2);assert.equal(separate.at(5).badges.get(1).length,1);
 }]
];
function begin({d,b,bySerial,links,seen,ms,record}){
 function aura(s){
  const from=ms(s.from),end=ms(s.end),k=s.skill,tag=d.id+' '+s.kind+'@'+from;
  const r=record('光环',d,k,s.kind,from);
  r[1]++;
  assert.ok(from<=end,tag);
  let raw;
  const l=links.get(s.auraSerial);raw=bySerial.get(s.auraSerial);
  assert.ok(l&&raw,tag);
  assert.deepEqual([b.names[l[8]],l[6],l[7],l[11],l[4]],[k,raw.parent,raw.caster,raw.button,raw.aura],tag);
  assert.equal(l[3],d.heroNames.indexOf(s.actor),tag);
  if(Number.isFinite(s.expectedEnd)&&end>ms(s.expectedEnd)+70)r[6]++;
  assert.ok(!seen.has(raw.serial),tag);seen.add(raw.serial);r[2]++;
  assert.equal(raw.slot,s.target,tag);assert.equal(raw.kind,s.kind,tag);
  r[9]=Math.max(r[9],Math.abs(from-raw.from));
  assert.ok(Math.abs(from-raw.from)<=70,tag+' start '+raw.from);
  if(raw.end==null){
   assert.equal(end,ms(d.duration)+1,tag);r[4]++;
  }else{
   r[10]=Math.max(r[10],Math.abs(end-raw.end));
   assert.ok(Math.abs(end-raw.end)<=70,tag+' end '+end+' vs '+raw.end);r[3]++;
  }
 }
 return {aura};
}
const auras=["invoker_emp","invoker_ghost_walk"];
module.exports={begin,examples,auras};
