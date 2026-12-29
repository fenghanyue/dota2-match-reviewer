// node scripts/test-battle-lancer-ember-chaos.cjs [directory of compact exports]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const pl='phantom_lancer',es='ember_spirit',ck='chaos_knight',
 lance=pl+'_spirit_lance',rush=pl+'_phantom_edge',doppel=pl+'_doppelwalk',juxta=pl+'_juxtapose',
 fist=es+'_sleight_of_fist',chains=es+'_searing_chains',guard=es+'_flame_guard',
 fire=es+'_fire_remnant',dash=es+'_activate_fire_remnant',
 bolt=ck+'_chaos_bolt',rift=ck+'_reality_rift',army=ck+'_phantasm',charge=ck+'_armageddon';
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
 const data={id:'123',duration:8,heroNames:[pl,ck],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[hero(10000),hero(10100)]]]};
 const base={version:1,names:[juxta,charge,fist],casts:[],paths:[[-1,10000,15000],[-1,10100,15000]],
  life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 assert.equal(load({...data,battle:base}).at(1).replicas.length,0);
 const copies=[[500,1000,0,0,0,31,101,0,76,0,[500,10200,15000,15,700,10210,15000,31,900,10250,15000,5]],
  [1200,1800,0,0,0,31,102,0,76,0,[1200,17000,12000,15+32*72]]];
 const battle={...base,replicas:copies,phases:[[400,650,1,1,52,1,10100,15000,10100,15000,15,1000,0]]};
 const {at,index}=load({...data,battle});
 assert.equal(at(.5).replicas[0].hp,0);
 assert.equal(at(.5,'dire').replicas.length,2);
 assert.equal(index.hero(0,500,'dire'),null);
 assert.equal(at(.7).replicas.length,0);
 assert.equal(at(.9,'dire').replicas.length,0);
 assert.equal(at(1).replicas.length,0);
 assert.equal(at(1.2).replicas[0].serial,102);
 assert.equal(at(.5).replicas[0].serial,101);
 assert.equal(at(.5).windup.elapsed,100);
 assert.equal(at(.65).windup,undefined);assert.equal(at(.65).trails.length,0);
 for(const bad of [{phases:[[1,2,1,9,52,1,1,1,1,1,15,1,0]]},{replicas:[copies[0].slice(0,10).concat([[499,1,1,0]])]},
  {remnants:[[1,5,0,1,1,45000,1,1,[1,10000,15000,0,1,10000,15001,0]]]}])
  assert.throws(()=>load({...data,battle:{...base,...bad}}),/phases|replicas|remnants/);
 console.log('PASS simulated reuse, missing HP, fog, absence, cancelled preparation, old schema and invalid rows');
}
const totals={PL:0,ES:0,CK:0,extra:0,toggles:0,boosts:0,rush:0,army:0,copies:0,allies:0,
 casts:0,inside:0,position:0,aligned:0,links:0,targets:0,noTarget:0,noAttack:0,noStep:0};
function ember(d,m,j){
 totals.ES++;
 const {index,at}=m,b=d.battle;
 const phases=b.phases.filter(r=>b.names[r[3]]===fist&&r[2]===j);
 // Derive the population independently from the combat log, not the
 // packet rows or a hit count. Exclude both endpoints.
 const events=d.events.filter(e=>e[3]===es&&e[4]===es&&e[5]==='modifier_'+fist+'_caster');
 const intervals=[];
 let start;
 for(const e of events){
  const t=Math.round(e[1]*1000);
  if(e[2]==='modifier_add')start=t;
  if(e[2]==='modifier_remove'&&start!=null){intervals.push([start,t]);start=null}
 }
 for(const c of b.casts.filter(c=>c[2]===j&&b.names[c[1]]===chains)){
  totals.casts++;
  const t=c[0],inside=intervals.find(([a,z])=>a<t&&t<z);
  assert.ok(c[13]>0&&c[14]>0);
  if(!inside){
   const point=index.hero(j,t,'all');
   if(point)xy(point,c.slice(13,15));
   for(const link of at(t/1000).chains.filter(l=>l.from===t))xy(link.origin,c.slice(13,15));
   continue;
  }
  totals.inside++;
  const p=c.slice(13,15),s=at(t/1000);
  if(p.length===2&&p.every(v=>v>0&&v<=32768))totals.position++;
  const step=phases.find(r=>r[12]===1&&r[0]<=t&&t<r[1]&&r[4]===c[5]);
  if(!step)totals.noStep++;
  else xy(step.slice(6,8),p);
  if(!phases.some(r=>r[12]>=2&&inside[0]<=r[0]&&r[0]<inside[1]))totals.noAttack++;
  xy(index.hero(j,t,'all'),p);xy(s.sleight.point,p);totals.aligned++;
  const lines=s.chains.filter(l=>l.from===t);
  if(!lines.length)totals.noTarget++;
  else{
   for(const line of lines)xy(line.origin,p);
   totals.links++;totals.targets+=lines.length;
  }
  for(const side of ['rad','dire']){
   const view=at(t/1000,side);
   for(const line of view.chains){
    assert.ok(index.known(j,line.from,side)&&index.known(j,t,side));
    if(line.target>=0)assert.ok(index.known(line.target,t,side));
   }
   if(!index.known(j,t,side))assert.ok(!view.sleight&&!view.strike&&!view.chains.length);
  }
 }
 if(String(d.id)==='9166249886'){
  const t=1199.567,s=at(t);
  xy(at(1199.533).sleight.point,[17380,17057]);xy(s.sleight.point,[17668,17216]);
  assert.equal(s.chains.length,2);
  for(const hero of ['sand_king','disruptor']){
   const target=m.slot(hero);
   xy(s.chains.find(l=>l.target===target).origin,[17668,17216]);
   assert.equal(mark(s,target,chains).remaining,'2.3');
  }
  assert.equal(at(1199.867).sleight,undefined);
  assert.ok(at(1199.15).areas.some(r=>r.key===fist&&r.radius===550));
  switches(m,t,chains,s=>s.chains.length===2);
  switches(m,t,fist,s=>s.sleight);
  switches(m,895.85,guard,s=>mark(s,j,guard));
  assert.ok(!mark(at(895.933),j,guard));
 }
 if(String(d.id)==='9168899849'){
  const r=phases.find(r=>r[12]===0&&r[0]===2389533);
  assert.equal(r[1],2390800);
  const jumps=phases.filter(q=>q[12]===1&&q[0]>=r[0]&&q[0]<r[1]);
  assert.ok(jumps.length>=5);
  for(const q of jumps.reverse())xy(index.hero(j,q[0],'all'),q.slice(6,8));
  switches(m,2445,fire,s=>s.remnants.length===3);
  for(const [t,left,x,y] of [[2445467,2,11245,10859],[2446000,1,10640,10512],[2446367,0,9224,9686]]){
   const s=at(t/1000);assert.equal(s.remnants.length,left);
   xy(s.bursts.find(z=>z.at===t&&z.radius===450).point,[x,y]);
  }
  switches(m,2446.39,dash,s=>has(s.blinks,dash));
  xy(index.hero(j,2446390,'all'),[9224,9686]);
 }
 if(String(d.id)==='9169799833'){
  // A hero and its Double have separate chain endpoints despite
  // identical combat-log names and simultaneous status applications.
  for(const [t,origin] of [[964233,[16835,11931]],[1780400,[12033,15795]]]){
   const lines=at(t/1000).chains;
   assert.equal(lines.length,2);
   assert.ok(lines.some(r=>r.handle===11453803&&r.target===m.slot('arc_warden')));
   assert.ok(lines.some(r=>r.handle===5539942&&r.target===-1));
   for(const line of lines)xy(line.origin,origin);
  }
 }
 if(String(d.id)==='9165559999')assert.ok(at(1628.11).remnants.some(r=>r.death));
}
function replicas(d,m,j){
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
function lancer(d,m,j){
 const {index,at}=m,b=d.battle;totals.PL++;
 totals.toggles+=b.casts.filter(c=>c[2]===j&&b.names[c[1]]===rush).length;
 totals.boosts+=d.events.filter(e=>e[2]==='modifier_add'&&e[5]==='modifier_'+rush+'_boost').length;
 totals.rush+=b.phases.filter(p=>p[2]===j&&b.names[p[3]]===rush).length;
 if(String(d.id)==='9166599844'){
  assert.equal(index.hero(j,1979033,'all'),null);assert.ok(index.hero(j,1980067,'all'));
  assert.ok(!at(1979.2).blinks.some(m=>m.arrival));
  const copies=at(1980.1).replicas.filter(u=>u.key===doppel);
  assert.ok(copies.some(u=>u.variant===0)&&copies.some(u=>u.variant===1));
  switches(m,1980.64,rush,s=>has(s.trails,rush));
  switches(m,1981.34,lance,s=>s.flights.some(f=>f.key===lance&&!f.imitation));
  const hit=at(1981.5);assert.ok(has(hit.hits,lance));
  assert.ok(hit.replicas.some(u=>u.handle===1330261));
 }
 if(String(d.id)==='9166639742'){
  assert.ok(has(at(1265).flights,lance));assert.ok(has(at(1265.3).hits,lance));
  assert.ok(at(1265.35).replicas.some(r=>r.key===lance&&r.handle===8652970&&r.from===1265267));
 }
 if(String(d.id)==='9166799960'){
  switches(m,1706.9,juxta,s=>mark(s,j,juxta));
  assert.ok(!mark(at(1710.9),j,juxta));
  assert.equal(index.hero(j,1706900,'dire'),null);
  assert.ok(at(1706.9,'dire').replicas.some(r=>r.anonymous));
 }
}
function knight(d,m,j){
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
module.exports={synthetic:simulated};
if(require.main!==module)return;
simulated();
const dir=process.argv[2],ids=process.argv.slice(3);
if(dir){
 for(const file of ids.length?ids.map(id=>id+'.json'):fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).sort()){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),m=load(d);
  for(const [hero,check] of [[pl,lancer],[es,ember],[ck,knight]]){
   const j=m.slot(hero);if(j<0)continue;
   if(hero!==es)replicas(d,m,j);
   check(d,m,j);
  }
  console.log('PASS',file);
 }
 console.log(JSON.stringify(totals));
 if(!ids.length){
  for(const [k,v] of Object.entries({PL:8,ES:11,CK:7,extra:1,toggles:39,boosts:1384,army:103,
   casts:516,inside:263,position:263,aligned:263,links:255,targets:397,noTarget:8,noAttack:9,noStep:0}))assert.equal(totals[k],v,k);
 }
}
