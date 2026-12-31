'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const fs=require('node:fs'),path=require('node:path');
const split='medusa_split_shot',kind='modifier_medusa_split_shot';
const sample=[1,"9168899845","medusa_split_shot",551800,556400];
const ms=t=>Math.round(t*1000);
function extract(dir,[id,key,start,end]){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
 const {heroNames,teams,mapBuild,duration}=d,names=[key];
 const rename=i=>{
  if(!names.includes(b.names[i]))names.push(b.names[i]);
  return names.indexOf(b.names[i]);
 };
 const inside=t=>start-70<=t&&t<end;
 const events=d.events.filter(e=>e[9]===key&&inside(ms(e[1]))&&e[2].startsWith('modifier_'));
 const casts=b.casts.filter(c=>b.names[c[1]]===key&&inside(c[0])).map(c=>c.map((v,i)=>i===1?0:v));
 const links=b.links.filter(l=>b.names[l[8]]===key&&inside(l[0])).map(l=>l.map((v,i)=>i===2||i===8?rename(v):v));
 // Retain the sampled hero positions and visibility at the start. The
 // full sweeps below use the original path, life and visibility streams.
 const model=load(d);
 const frame=model.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[frame[0],frame[1],frame[2].map(row=>row&&[...row.slice(0,8),[],[]])]];
 return {id,heroNames,teams,mapBuild,duration,frames,events,scores:[0,0],skillUpgrades:[],
  battle:{version:1,names,casts,links,flights:[],hits:[],regions:[],channels:[],moves:[],globals:[],shields:[],
   life:b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end).length*2)),paths:teams.map(()=>[])}};
}
function setup(d){
 const m=load(d);
 m.index.p.skillMode='all';m.index.p.stateMode='all';
 return m;
}
const card=(m,j,t,side='all')=>m.run('view="'+side+'";seekTime='+t+';statusIcons('+j+')');
const tests=[
 [1,archer=>{
  const focus=setup(archer);
  assert.equal(focus.at(551.799).casts.length,0);
  const medusa=focus.slot('medusa');
  assert.ok(focus.at(551.8,'rad').casts.some(c=>c.key===split&&c.toggle===8));
  for(const time of [552.56,553.3,556.366,556.367]){
   const scene=focus.at(time,'rad');
   assert.ok(!scene.toggles.some(c=>c.key===split));
   assert.ok(!scene.badges.get(medusa)?.some(s=>s.key===kind));
  }
  assert.match(card(focus,medusa,553.3,'rad'),/已开启/);
  assert.ok(focus.at(556.367,'rad').casts.some(c=>c.key===split&&c.toggle===16));
  assert.doesNotMatch(card(focus,medusa,556.367,'rad'),/已开启/);
  focus.index.p.overrides['skill:'+split]=false;
  assert.ok(!focus.at(551.8,'rad').casts.some(c=>c.key===split));
  assert.match(card(focus,medusa,553.3,'rad'),/已开启/);
  assert.equal(focus.at(552.56,'dire').toggles.length,0);
  assert.equal(focus.at(556.367).toggles.length,0);
 }],
 [3,archer=>{
  const shown=d=>setup(d).run('statuses').flat().filter(s=>s.skill===split&&s.switchSerial!=null).length;
  assert.equal(shown(archer),1,'split state evidence is still preserved');
  for(const mutate of [
   d=>d.mapBuild='dota_v7058',d=>d.battle.links.splice(0),d=>d.battle.links[0][6]++,
   d=>d.battle.links[0][7]++,d=>d.battle.links[0][11]++,d=>d.battle.links[0][4]=1,
   d=>d.battle.links[0][2]=0,d=>d.battle.links[0][3]++,d=>d.battle.links[0][5]=0,
   d=>d.battle.links[0][0]+=130,d=>d.battle.casts[0][10]|=32,
   d=>d.battle.casts.push(d.battle.casts[0]),d=>d.battle.links.push(d.battle.links[0])
  ]){
   const d=structuredClone(archer);mutate(d);assert.equal(shown(d),0,mutate.toString());
  }
 }]
];
function begin({d,b,m,bySerial,entries,paired,serials,row}){
 function status(s){
  const v=bySerial.get(s.switchSerial),l=entries.get(s.switchSerial),k=s.skill,j=s.target,r=row(k,j);
  const tag=d.id+' '+s.kind+' '+s.switchSerial,from=ms(s.from),end=ms(s.end);
  assert.ok(l&&v&&!serials.has(v.serial),tag);serials.add(v.serial);
  assert.deepEqual([v.kind,v.slot,v.parent,v.caster,v.button,v.aura],[kind,j,l[6],l[6],l[11],0],tag);
  assert.equal(l[6],l[7],tag);assert.equal(b.names[l[8]],k,tag);
  assert.ok(Math.abs(from-v.from)<=70,tag+' activation');
  r[0]++;
  if(s.openingSwitch){
   assert.equal(from,0,tag);assert.equal(v.from,0,tag);assert.equal(s.switchCast,null,tag);
   r[1]++;
  }else{
   const c=b.casts[s.switchCast];
   assert.deepEqual([c[0],b.names[c[1]],c[2],c[5],c[6],c[8],c[10]&24],[from,k,j,v.caster,v.button,v.tick,8],tag);
   assert.ok(!paired.has(s.switchCast),tag);paired.add(s.switchCast);
   r[2]++;if(c[10]&1)r[3]++;
  }
  if(v.end==null){
   assert.equal(end,ms(d.duration)+1,tag);r[4]++;
  }else{
   const delta=Math.abs(v.end-end);
   assert.ok(delta<=70,tag+' removal '+v.end+' '+end);
   r[5]++;r[6]=Math.max(delta,r[6]);
   const closing=b.casts.some(c=>b.names[c[1]]===k&&c[2]===j&&(c[10]&24)===16&&c[5]===v.caster&&
    (c[6]===v.button||!c[6])&&Math.abs(c[0]-end)<=70);
   if(!closing)r[7]++;
  }
  const own=d.teams[j]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
  const start=from+(s.openingSwitch?0:760);
  const pin=(t,side)=>m.at(t/1000,side).toggles.some(x=>x.actor===j&&x.key===k&&x.cast===s.switchCast);
  if(start>0)assert.ok(!pin(start-1,'all'),tag+' early');
  assert.ok(!pin(end,'all'),tag+' late');
  if(start<end){
   for(const t of [start,Math.floor((start+end)/2),end-1]){
    const live=m.index.alive(j,t);
    assert.equal(pin(t,'all'),false,tag+' observer '+t);
    assert.equal(pin(t,own),false,tag+' own '+t);
    assert.ok(!pin(t,enemy),tag+' opponent '+t);
    assert.ok(!m.at(t/1000,enemy).badges.get(j)?.some(x=>x.key===s.kind),tag+' hidden state');
    r[8]++;
   }
  }
  r[9]=Math.max(r[9],Math.abs(v.from-from));
 }
 function raw(v){
  if(v.caster===v.parent&&v.aura===0)
   assert.ok(serials.has(v.serial),d.id+' raw serial '+v.serial+' '+v.kind);
 }
 function cast(i,c,k){
  if(c[2]<0||c[10]&32)return;
  if((c[10]&24)===8)assert.ok(paired.has(i),d.id+' missing '+k+' '+i);
  if((c[10]&24)===16){
   const r=row(k,c[2]);r[10]++;
   if(!c[6])r[11]++;
   assert.ok(m.at(c[0]/1000).casts.some(x=>x.cast===i&&x.toggle===16),d.id+' close '+i);
   assert.ok(!m.at(c[0]/1000).toggles.some(x=>x.key===k&&x.actor===c[2]),d.id+' lingering '+i);
  }
 }
 return {status,raw,cast};
}
module.exports={kind,sample,tests,extract,begin};
