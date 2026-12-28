// Regression slices for the projectile types, with independent launch
// packets. Only keep the relevant definitions, entity tracks and spell records.
// node scripts/test-battle-targets.cjs [--extract DIR]  (ID.json and ID.shot, plus ID.echo for Kez)
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs'),{check}=require('./test-battle-projectiles.cjs');
const file=path.join(__dirname,'fixtures/battle/targets.json');
const falcon='kez_falcon_rush';
const bedlam='dark_willow_bedlam';
const cases=[
 ['9166909862','storm_spirit_overload',2987992,'超负荷',[1,3]],
 ['9167449899','witch_doctor_maledict',4050530,'巫蛊咒术',[0,0,0,0,1,1,2],8],
 ['9169591961','arc_warden_spark_wraith',207581,'闪光幽魂',[0]],
 ['9167449899',falcon,2000077,'天隼冲击',[4]]
];
// Two simultaneous shots at one hero have identical integer origins.
// Keep the unrounded packet coordinates as a separate regression.
const checks=[...cases,['9167449899',falcon,3195750,'天隼冲击',[],2],
 ['9165679765',bedlam,1818175,'作祟',[4]],
 ['9167099957',bedlam,1838717,'作祟',[3]]];
function extract(folder,[id,key,t]){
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
 if(key===falcon){
  const ticks=new Set(lines.map(line=>line.split(' ',1)[0]));
  extra.echoes=fs.readFileSync(path.join(folder,id+'.echo'),'utf8').split('\n').filter(line=>{
   const [type,tick]=line.split(' ',2);
   return type==='buff'?casts.some(c=>Math.abs(c[8]-tick)<=2):
    (type==='particle'||type==='shot')&&ticks.has(tick);
  });
 }
 const talents=['special_bonus_unique_storm_spirit_7','special_bonus_unique_witch_doctor_maledict_spread'];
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
 if(key===falcon){
  const echo=require('./test-battle-falcon.cjs').check(d,lines.join('\n'),echoes.join('\n'));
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
 }else if(key===bedlam){
  assert.deepEqual([result.wisps.seen,result.wisps.paired,result.wisps.creeps,result.wisps.removed.length],[1,1,1,1]);
  const shot=d.battle.flights[0];
  assert.equal(shot[14],0);
  assert.equal(shot[9],id==='9165679765'?1073753220:1073757767);
 }else{
  assert.equal(result.special[key].seen,total);
  assert.equal(result.special[key].paired,total);
  assert.equal(result.special[key].creeps,kinds.length);
  assert.equal(result.special[key].bound,key==='arc_warden_spark_wraith'?kinds.length:0);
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
if(require.main===module){
 const [flag,folder]=process.argv.slice(2);
 if(flag==='--extract'){
  const slices=checks.map(c=>extract(folder,c));
  slices.forEach((s,i)=>test(checks[i],s));
  fs.writeFileSync(file,'[\n'+slices.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
 }else{
  const slices=JSON.parse(fs.readFileSync(file));
  assert.equal(slices.length,checks.length);
  slices.forEach((s,i)=>test(checks[i],s));
 }
 console.log('PASS',checks.length,'recorded projectile scenes, target rings, preferences and team visibility');
}
module.exports={cases};
