'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const fs=require('node:fs'),path=require('node:path');
const {check}=require('../../../scripts/test-battle-projectiles.cjs');
const falcon='kez_falcon_rush';
// Two simultaneous shots at one hero have identical integer origins.
// Keep the unrounded packet coordinates as a separate regression.
const samples=[
 [3,['9167449899',falcon,2000077,'天隼冲击',[4]],true],
 [4,['9167449899',falcon,3195750,'天隼冲击',[],2],false]
];
const upgrades=[];
function extract(folder,[id,key,t],talents){
 const d=JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))),b=d.battle;
 const active=r=>r[0]<=t&&t<r[1];
 const shots=b.flights.filter(f=>f[5]===1&&active(f)&&b.names[f[2]]===key);
 const tracks=d.creeps.tracks.filter(r=>r[5]<=t&&t<r[4]&&shots.some(f=>f[8]===r[0]));
 const selected=[...new Set(shots.map(f=>f[6]).filter(i=>i>=0))];
 // Reindex only dictionary and local cast references. Handles and clocks
 // are the original ones, including the serial bits on target entities.
 const names=[],remap=i=>{
  if(i==null||i<0)return i;
  if(!names.includes(b.names[i]))names.push(b.names[i]);
  return names.indexOf(b.names[i]);
 };
 const casts=selected.map(i=>b.casts[i].map((v,j)=>j===1||j===23?remap(v):v));
 const regions=b.regions.filter(z=>selected.includes(z[2])).map(z=>z.map((v,j)=>
  j===2?selected.indexOf(v):j===25?remap(v):v));
 const flights=shots.map(f=>f.map((v,j)=>j===2?remap(v):j===6?selected.indexOf(v):v));
 const lines=fs.readFileSync(path.join(folder,id+'.shot'),'utf8').split('\n').filter(line=>{
  const [,ms,handle]=line.split(' ',3);
  return shots.some(f=>f[9]===+handle&&Math.abs(f[0]-ms)<=70);
 });
 const defs=tracks.map(r=>d.creeps.names[r[1]]);
 const extra={};
 {
  const ticks=new Set(lines.map(line=>line.split(' ',1)[0]));
  extra.echoes=fs.readFileSync(path.join(folder,id+'.echo'),'utf8').split('\n').filter(line=>{
   const [type,tick]=line.split(' ',2);
   return type==='buff'?casts.some(c=>Math.abs(c[8]-tick)<=2):
    (type==='particle'||type==='shot')&&ticks.has(tick);
  });
 }
 const {heroNames,teams,mapBuild,duration}=d;
 return {lines,...extra,replay:{id,heroNames,teams,mapBuild,duration,frames:[],events:[],scores:[0,0],
  skillUpgrades:d.skillUpgrades.filter(x=>talents.includes(x[3])&&x[1]*1000<=t),
  creeps:{version:1,names:defs,tracks:tracks.map((r,i)=>[r[0],i,...r.slice(2)])},
  battle:{version:1,names,casts,regions,flights,channels:[],moves:[],links:[],hits:[],globals:[],shields:[],
   life:teams.map(()=>[]),paths:teams.map(()=>[])}}};
}
function test([id,key,t,,kinds,total=kinds.length],{lines,echoes,replay:d}){
 assert.equal(d.id,id);
 const result=check(d,lines.join('\n'));
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.missing,[]);
 assert.equal(result.maxTime,0);assert.equal(result.maxPosition,0);
 const echo=require('./checks-falcon.cjs').check(d,lines.join('\n'),echoes.join('\n'));
 assert.deepEqual(echo.gaps,[]);
 assert.equal(echo.unique,total);assert.equal(echo.paired,total);
 assert.equal(echo.buffs,total);assert.equal(echo.creeps,kinds.length);
 if(total===2){
  const [a,b]=d.battle.flights;
  assert.notEqual(a[9],b[9]);
  assert.deepEqual([a[0],a[8],a[10],a[11]],[b[0],b[8],b[10],b[11]]);
  const [x,y]=echoes.filter(s=>s.startsWith('shot ')).map(s=>s.split(' ').slice(4,6).map(Number));
  const distance=Math.hypot(x[0]-y[0],x[1]-y[1]);
  assert.ok(distance>0&&distance<1);
 }
 const {index,at}=load(d);
 assert.ok([...index.choices(t/1000,'all').groups.values()].some(s=>s.has(key)),key);
 const layer='skill:'+key;
 const query=(ms,side='all')=>{
  const shots=at(ms/1000,side).flights;
  return Array.from(index.unitsAt(ms,shots),u=>[u.handle,u.kind,u.x,u.y,u.hp,u.targeted]);
 };
 index.p.overrides[layer]=true;
 assert.equal(at(t/1000,'all').flights.filter(f=>f.key===key).length,total);
 for(const side of ['rad','dire'])assert.ok(!at(t/1000,side).flights.some(f=>f.key===key));
 const marked=query(t),plain=marked.map(r=>[...r.slice(0,5),false]);
 assert.deepEqual(marked.filter(r=>r[5]).map(r=>r[1]).sort(),kinds);
 for(const side of ['rad','dire'])assert.deepEqual(query(t,side),plain);
 index.p.overrides[layer]=false;
 assert.deepEqual(query(t),plain);
 index.p.overrides[layer]=true;
 for(const f of d.battle.flights){
  if(!d.creeps.tracks.some(r=>r[0]===f[8]))continue;
  const target=ms=>query(ms).some(u=>u[0]===f[8]&&u[5]);
  assert.ok(!target(f[0]-1)&&target(f[0]),key+' start');
  assert.ok(!target(f[1]),key+' end');
 }
 assert.deepEqual(query(t),marked);
}
module.exports={samples,extract,test,upgrades};
