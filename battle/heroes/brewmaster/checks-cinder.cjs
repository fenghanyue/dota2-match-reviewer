// node scripts/test-battle-cinder.cjs [directory of three compact exports] [legacy 9169039960.json]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const brew='brewmaster_cinder_brew',clap='brewmaster_thunder_clap',wet='modifier_'+brew;
const marks=scene=>Array.from(scene.brewStates.values());
const by=(rows,key)=>rows.filter(r=>r.key===key);
function synthetic(){
 const heroNames=['brewmaster','meepo','axe'],teams=[2,3,3],names=[brew,clap];
 const heroes=mask=>[[12000,13000,100,100,20,100,1,13,[],[]],[12500,13000,100,100,30,100,1,mask,[],[]],
   [12100,13000,100,100,30,100,1,15,[],[]]];
 const row=(a,b,k,id,h,n,track=[])=>[a,b,k,id,0,h,100+h,n,15,13,track.length?1:0,track];
 const d={id:9755555555,duration:10,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,heroes(15)],[33,1.1,heroes(14)],[90,3,heroes(15)]],
  battle:{version:1,names,casts:[],paths:heroNames.map(()=>[]),life:[[0,1],[0,1],[0,1,3400,0]],
   regions:[],flights:[],moves:[],channels:[],links:[],globals:[],hits:[],brewStates:[
    row(700,1200,0,1,10,7000),row(1200,3300,1,1,10,9500),
    row(700,2000,0,1,11,5000,[700,11900,12700,15,1050,11990,12700,14]),
    row(1200,3400,1,2,12,6200),row(1200,3300,2,1,11,3500,[1200,11990,12700,14])]}};
 const {index,at}=load(d);
 assert.equal(marks(at(.699)).length,0);
 assert.equal(marks(at(.7)).length,2,'distinct Geomancers');
 assert.equal(at(1.199).brewStates.get(10).remaining,6501);
 assert.equal(at(1.2).brewStates.get(10).remaining,9500,'talent, extension only at refresh');
 assert.equal(at(1.2).brewStates.get(11).burning,false);
 assert.equal(marks(at(1.2,'rad')).length,1,'both hidden Geomancers');
 assert.equal(marks(at(1.2,'dire')).length,3);
 assert.equal(at(1.05,'rad').brewStates.has(11),false,'clone has its own vision');
 assert.equal(by(at(1.2).hits,clap)[0].handle,11);
 assert.equal(by(at(1.2,'dire').hits,clap).length,0,'source hidden');
 assert.equal(at(2).brewStates.has(11),false,'dispel');
 assert.equal(at(3.4).brewStates.size,0,'death');
 index.p.overrides['skill:'+brew]=false;
 assert.equal(at(1.21).brewStates.size,0);
 assert.equal(by(at(1.21).hits,clap).length,1);
 index.p.overrides['skill:'+brew]=true;index.p.overrides['state:'+wet]=false;
 assert.equal(at(1.21).brewStates.size,0);
 // Purification can coincide with a native extension. Neither that damage
 // nor a fear talent alone should create a status without a real interval.
 const fear=wet+'_fear',control=(t,op)=>[t*30,t,'modifier_'+op,'brewmaster','axe',fear,1,1,false,brew,15,0,0];
 const sample={...d,heroNames:['brewmaster','axe','omniknight'],teams:[2,3,2],events:[
  [60,2,'damage','omniknight','axe','omniknight_purification',90,null,null,null,15,null,0],
  control(2,'add'),control(2.7,'remove')],
  battle:{...d.battle,brewStates:[row(1000,2000,0,1,10,5000),row(2000,8000,1,1,10,7000)]}};
 const f=load(sample),afraid=t=>!!f.at(t).badges.get(1)?.some(m=>m.key===fear);
 assert.ok(!afraid(1.999)&&afraid(2)&&afraid(2.699)&&!afraid(2.7));
 assert.equal(f.at(2).brewStates.get(10).remaining,7000);
 f.index.p.overrides['state:'+fear]=false;
 assert.ok(!afraid(2.2)&&f.at(2.2).brewStates.get(10).burning);
 sample.events=sample.events.slice(0,1);
 sample.battle.brewStates=[row(1000,6000,0,1,10,5000)];
 const withoutRefresh=load(sample).at(2.2);
 assert.ok(!withoutRefresh.brewStates.get(10).burning&&!withoutRefresh.badges.has(1));
 d.battle.brewStates[0][2]=3;
 assert.throws(()=>load(d),/brewStates/);
}
function audit(file,legacy=false){
 const d=JSON.parse(fs.readFileSync(file)),b=d.battle,{at,index,run}=load(d);
 if(legacy){
  assert.ok(!b.brewStates);
  assert.equal(marks(at(165.133)).length,1,'never infer the Meepo handle');
  assert.equal(marks(at(166.932))[0].burning,false);
  assert.equal(marks(at(166.933))[0].burning,true,'first confirmed damage');
  assert.equal(marks(at(172.933)).length,0);
  return;
 }
 const c=b.casts.map(r=>b.names[r[1]]),flights=b.flights.filter(f=>b.names[f[2]]===brew);
 const splashes=b.regions.filter(r=>c[r[2]]===brew),rings=b.regions.filter(r=>c[r[2]]===clap);
 for(const [key,rows] of [[clap,rings],[brew,splashes]]){
  assert.equal(new Set(rows.map(r=>r[2])).size,c.filter(k=>k===key).length);
  for(const r of rows){
   assert.equal(r[6],r[20]);assert.ok(r[6]>=400);
   const a=by(at(r[0]/1000).areas,key).find(a=>a.cast===r[2]);
   assert.ok(a&&a.impact&&a.radius===r[6]);
   assert.ok(!by(at((r[0]+275)/1000).areas,key).some(a=>a.cast===r[2]));
  }
 }
 for(const f of flights){
  const z=splashes.find(r=>r[2]===f[6]);
  assert.equal(f[1],z[0]);assert.equal(f[0],b.casts[f[6]][0]);
  assert.ok(Math.abs(Math.hypot(f[12],f[13])-950)<.1);
  assert.ok(Math.abs(Math.hypot(f[10]-z[4],f[11]-z[5])-f[16])<1);
  const t=(f[0]+f[1])/2000;
  assert.ok(by(at(t).flights,brew).some(o=>o.cast===f[6]));
  assert.equal(by(at(t,d.teams[f[3]]===2?'dire':'rad').flights,brew).length,0);
 }
 assert.equal(flights.length,splashes.length);
 assert.equal(new Set(flights.map(f=>f[6])).size,flights.length);
 for(const r of b.brewStates){
  const [start,end,phase,,actor,handle,,normal]=r;
  const scene=at(start/1000);
  if(phase===2){
   assert.ok(scene.hits.some(h=>h.key===clap&&h.actor===actor&&h.handle===handle));continue;
  }
  const m=scene.brewStates.get(handle);
  assert.equal(m?.burning,phase===1);
  assert.equal(m.remaining,normal);
  // Death can precede removal by one tick. A Phantasm dispel instead
  // hides the body for half a second and purges the brew on reappearance.
  const vanish=b.phases?.find(q=>q[4]===handle&&q[2]===r[3]&&b.names[q[3]]==='chaos_knight_phantasm'&&
     q[0]>start&&q[0]<end&&q[1]===end);
  if(vanish){
   assert.ok(at((vanish[0]-1)/1000).brewStates.has(handle));
   for(const side of ['all','rad','dire'])assert.ok(!at(vanish[0]/1000,side).brewStates.has(handle));
   assert.ok(index.alive(r[3],end-1));
  }
  assert.equal(at((end-1)/1000).brewStates.has(handle),!vanish&&(!!r[10]||index.alive(r[3],end-1)));
  assert.notEqual(at(end/1000).brewStates.get(handle)?.from,start);
 }
 for(const e of d.events.filter(e=>e[2]==='modifier_remove'&&e[5]===wet&&(e[12]&1))){
  const target=d.heroNames.indexOf(e[4]);
  assert.ok(at(e[1]+.07).purges.has(target),'dispel '+e[1]);
  assert.ok(!marks(at(e[1]+.07)).some(m=>m.target===target));
 }
 if(String(d.id)==='9169039960'){
  const before=JSON.stringify(marks(at(165.133)));
  assert.equal(at(165.133).brewStates.get(1345703).burning,false);
  assert.equal(by(at(166.067).hits,clap).length,2);
  assert.deepEqual(marks(at(166.067)).map(m=>m.remaining),[6867,6867]);
  assert.equal(by(at(166.933).hits,brew).length,0,'no repeated impact animation');
  assert.equal(marks(at(172.933)).length,0);
  assert.equal(JSON.stringify(marks(at(165.133))),before,'rewind before ignition');
  assert.ok(run("statuses[5].every(s=>s.skill!=='brewmaster_cinder_brew'||s.from!==164.933)"));
  index.p.layers.areas=false;assert.equal(by(at(166.067).hits,clap).length,0);
  assert.equal(at(166.067).brewStates.size,2);
  index.p.layers.flights=false;assert.equal(by(at(165.133).flights,brew).length,0);
 }
 console.log(d.id,'claps, barrels, splashes, soaked, ignited, slow',rings.length,flights.length,splashes.length,
  ...[0,1,2].map(k=>b.brewStates.filter(r=>r[2]===k).length));
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  if(process.argv[2])for(const id of ['9169039960','9169999913','9169799865'])
   audit(path.join(process.argv[2],id+'.json'));
  if(process.argv[3])audit(process.argv[3],true);
  console.log('PASS Cinder Brew and Thunder Clap');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
