'use strict';
const assert=require('node:assert/strict');
const switches={"winter_wyvern_arctic_burn":"winter_wyvern_arctic_burn_flight"};
const kind=k=>'modifier_'+(switches[k]||k);
const {load}=require('../../../scripts/battle-tests/player.cjs');
const cards=(model,j,t,side='all')=>model.run('view="'+side+'";seekTime='+t+';statusIcons('+j+')');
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
function cast(d,t,on,mask=15){
 const c=[t*1000,0,0,-1,mask,500,600,0,100+t,1,on?8:16,8,0,10000,15000,100+t];
 d.battle.casts.push(c);return c;
}
const examples=[
 [5,()=>{
  const ice=fixture('winter_wyvern_arctic_burn','winter_wyvern');
  cast(ice,1,true)[10]=0;log(ice,1,'add')[7]=6;
  assert.equal(setup(ice).at(3).toggles.length,0);
  assert.match(cards(setup(ice),0,3),/剩余 4.0/);
 }]
];
function begin({d,b,bySerial,starts,changes,transitions,links,seen,paired,ms,record,model}){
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
 function remove(e){
  if(e[2]!=='modifier_remove'||e[3]!==e[4]||!Object.hasOwn(switches,e[9])||e[5]!==kind(e[9]))return;
  const id=[e[0],d.heroNames.indexOf(e[4]),e[9]].join('/');
  transitions.set(id,ms(e[1]));
 }
 function toggle(s){
  const from=ms(s.from),end=ms(s.end),k=s.skill,tag=d.id+' '+s.kind+'@'+from;
  const r=record('开关',d,k,s.kind,from);
  r[1]++;
  assert.ok(from<=end,tag);
  let raw;
  const c=b.casts[s.switchCast],j=c[2];
  assert.equal(s.kind,kind(k),tag);
  assert.deepEqual([c[0],b.names[c[1]],c[10]&24,j,d.heroNames[j]],[from,k,8,s.target,s.actor],tag);
  assert.ok(!paired.has(s.switchCast),tag);paired.add(s.switchCast);
  if(changes.has(c[8]+'/on/'+c[6]))r[8]++;
  raw=starts.get([c[8],j,c[6],s.kind].join('/'));
  if(!raw){
   // A same-packet activation and removal can leave no live server entry.
   const stopped=transitions.get([c[8],j,k].join('/'));
   assert.ok(stopped!=null&&Math.abs(stopped-end)<=34&&end-from<=34,tag+' unconfirmed activation');
   assert.ok(!model.at((from+1450)/1000).toggles.some(x=>x.cast===s.switchCast),tag);
   r[5]++;return;
  }
  assert.equal(raw.parent,c[5],tag);assert.equal(raw.caster,c[5],tag);
  const start=from+760;
  const shown=t=>model.at(t/1000).toggles.some(x=>x.cast===s.switchCast&&x.key===k&&x.actor===j);
  assert.ok(!shown(start-1)&&!shown(end),tag);
  if(start<end&&model.index.alive(j,start))assert.ok(shown(start),tag);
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
 function cast(i,c,k){
  if(!Object.hasOwn(switches,k))return;
  if((c[10]&24)===8)record('开关',d,k,kind(k),c[0])[11]++;
  if(c[2]<0||c[10]&32)return;
  if((c[10]&24)===8)assert.ok(paired.has(i),d.id+' missing '+k+' '+i);
  if((c[10]&24)!==16)return;
  record('开关',d,k,kind(k),c[0])[7]++;
  const row=model.at(c[0]/1000);
  assert.ok(row.casts.some(v=>v.cast===i&&v.toggle===16),d.id+' switch off '+i);
  assert.ok(!row.toggles.some(v=>b.casts[v.cast]?.[6]===c[6]),d.id+' stale '+i);
 }
 return {aura,remove,toggle,cast};
}
const auras=["winter_wyvern_winters_curse"];
module.exports={begin,switches,kind,examples,auras};
