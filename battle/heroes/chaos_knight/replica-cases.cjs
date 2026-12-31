'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='chaos_knight',rank=2;
const ck=hero,bolt=ck+'_chaos_bolt',rift=ck+'_reality_rift',army=ck+'_phantasm',charge=ck+'_armageddon';
const xy=(point,expected)=>assert.deepEqual(Array.from(point),Array.from(expected));
const has=(rows,key)=>rows.some(r=>r.key===key);
const mark=(s,j,key)=>s.badges.get(j)?.find(m=>m.skill===key);
function switches({index,at,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+key]=true;
  assert.ok(check(at(t)),key+' '+t+' '+mode);
  index.p.overrides['skill:'+key]=false;
  assert.ok(!check(at(t)),key+' off '+t);
  delete index.p.overrides['skill:'+key];
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function simulated(){
 const hero=x=>[x,15000,100,100,100,100,1,15,[]];
 const data={id:'123',duration:8,heroNames:['phantom_lancer','chaos_knight'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[hero(10000),hero(10100)]]]};
 const base={version:1,names:['phantom_lancer_juxtapose','chaos_knight_armageddon','ember_spirit_sleight_of_fist'],casts:[],paths:[[-1,10000,15000],[-1,10100,15000]],
  life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const copies=[[500,1000,0,0,0,31,101,0,76,0,[500,10200,15000,15,700,10210,15000,31,900,10250,15000,5]],
  [1200,1800,0,0,0,31,102,0,76,0,[1200,17000,12000,15+32*72]]];
 const battle={...base,replicas:copies,phases:[[400,650,1,1,52,1,10100,15000,10100,15000,15,1000,0]]};
 const {at,index}=load({...data,battle});
 assert.equal(at(.5).windup.elapsed,100);
 assert.equal(at(.65).windup,undefined);assert.equal(at(.65).trails.length,0);
 const bad={phases:[[1,2,1,9,52,1,1,1,1,1,15,1,0]]};
 assert.throws(()=>load({...data,battle:{...base,...bad}}),/phases|replicas|remnants/);
}
const columns={"CK":2,"extra":3,"army":7,"allies":9,"copies":8};
function replicas(d,m,j,totals){
 const {at,index}=m,b=d.battle,rows=b.replicas.filter(r=>r[3]===j);
 const last=new Map();
 for(const r of [...rows].sort((a,b)=>a[0]-b[0])){
  assert.ok((last.get(r[5])??0)<=r[0],d.id+' overlapping lives '+r[5]);
  last.set(r[5],r[1]);
 }
 totals.copies+=rows.length;
 const own=d.teams[j]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 for(const r of rows.filter((_,i)=>!(i%Math.ceil(rows.length/12)))){
  const t=r[0]/1000,all=at(t),friendly=at(t,own),other=at(t,enemy);
  const same=u=>u.handle===r[5]&&u.serial===r[6];
  assert.equal(all.replicas.some(same),!(r[10][3]&16));
  assert.equal(friendly.replicas.some(same),all.replicas.some(same));
  assert.ok(!at(r[1]/1000).replicas.some(same));
  for(const copy of other.replicas.filter(u=>u.model===r[2])){
   assert.ok(copy.anonymous&&copy.handle==null&&copy.owner==null&&copy.key==null&&copy.serial==null);
   assert.equal(index.hero(copy.model,r[0],enemy),null);
   assert.ok(!other.badges.has(copy.model));
  }
 }
}
function knight(d,m,j,totals){
 const {index,at}=m,b=d.battle,id=String(d.id);
 if(id==='9170969872'){
  totals.extra++;
  const allies=b.replicas.filter(r=>r[2]!==j&&b.names[r[7]]===army);
  totals.allies+=allies.length;assert.equal(allies.length,30);
  assert.equal(allies.filter(r=>r[3]===j).length,28);
  assert.equal(new Set(allies.map(r=>r[0])).size,9);
  const four=allies.filter(r=>r[0]===2044733);
  assert.deepEqual(four.map(r=>r[2]).sort(),[0,1,2,4]);
  assert.ok(four.every(r=>r[4]===6&&r[8]!==r[5]));
  xy(at(2044.8).replicas.find(r=>r.handle===5933822).point,[14085,12531]);
  return;
 }
 totals.CK++;totals.army+=b.casts.filter(c=>c[2]===j&&b.names[c[1]]===army).length;
 if(id==='9166565166'){
  switches(m,32.567,bolt,s=>mark(s,m.slot('dazzle'),bolt));
  assert.ok(!mark(at(34.033),m.slot('dazzle'),bolt));
  assert.equal(index.hero(j,400910,'all'),null);
  switches(m,401.3,army,s=>s.replicas.length===3);
  const s=at(404.133);
  assert.equal(s.rifts.length,5);
  assert.equal(s.rifts.filter(r=>r.role===2).length,3);
  xy(index.hero(j,404133,'all'),[10156,18853]);
  assert.ok(s.flights.some(r=>r.key===bolt&&!r.imitation)&&s.flights.some(r=>r.imitation));
  switches(m,404.133,rift,s=>s.rifts.length===5);
  assert.ok(mark(at(404.233),m.slot('shredder'),bolt));
  assert.ok(at(2059.62).replicas.some(r=>r.key===bolt&&r.handle===9915336));
 }
 if(id==='9168599952'){
  const target=m.slot('oracle');
  assert.equal(mark(at(637.933),target,bolt).remaining,'2.7');
  const adds=d.events.filter(e=>e[2]==='modifier_add'&&e[9]===bolt&&e[4]==='oracle');
  assert.equal(adds.find(e=>e[1]===651.6)[7].toFixed(2),'1.77');
  assert.ok(!mark(at(651.6),target,bolt)&&d.events.some(e=>e[1]===651.6&&e[2]==='death'&&e[4]==='oracle'));
 }
 if(id==='9167659908'){
  switches(m,667.4,charge,s=>s.windup?.elapsed===533);
  assert.ok(!at(667.867).windup);
  assert.ok(has(at(668.233).casts,charge+'s_flank_end'));
  assert.ok(has(at(668.48).trails,charge)&&!has(at(668.48).blinks,charge));
  assert.ok(has(at(668.567).blinks,charge));
  assert.ok(at(1610.567).hits.some(r=>r.key===charge&&r.target===m.slot('bex')));
  assert.equal(at(874.4).trails.filter(r=>r.key===charge&&r.handle).length,3);
 }
}
function check(d,m,j){
 const totals=Object.fromEntries(Object.keys(columns).map(key=>[key,0]));
 replicas(d,m,j,totals);
 knight(d,m,j,totals);
 return totals;
}
function finish(totals){
 assert.equal(totals.CK,7,'CK');
 assert.equal(totals.extra,1,'extra');
 assert.equal(totals.army,103,'army');
}
module.exports={rank,hero,columns,simulated,check,finish};
