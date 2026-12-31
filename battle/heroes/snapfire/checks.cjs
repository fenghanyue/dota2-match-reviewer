// node scripts/test-battle-snapfire.cjs [directory of fresh DEM exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const scatter='snapfire_scatterblast',cookie='snapfire_firesnap_cookie',shredder='snapfire_lil_shredder',
 kisses='snapfire_mortimer_kisses',gobble='snapfire_gobble_up',spit='snapfire_spit_creep',belly='modifier_snapfire_gobble_up_belly_has_unit';
const ids=['9166522899','9167449899'];
const by=(rows,k)=>rows.filter(x=>x.key===k);
function simulated(){
 const frame=[12000,13000].map(x=>[x,15000,100,100,100,100,20,13,[],[]]);
 const d={id:1,heroNames:['snapfire','pudge'],teams:[2,2],duration:8,mapBuild:'dota_v7055',events:[],
  frames:[[0,0,frame]],battle:{version:1,names:[gobble,belly,kisses],paths:[[],[]],life:[[0,1,2000,0],[0,1]],
   casts:[[1000,0,0,1,13,11,55,12,30,1,2,6,0,12000,15000,30]],
   channels:[],flights:[],moves:[],regions:[],globals:[],hits:[],
   links:[[1000,0,1,0,16777215,77,11,11,0,2000,3000,55,13,0]]}};
 const model=load(d);
 assert.equal(model.at(1.5).passengers[0].remaining,2500,'death must not shorten a running clock');
 assert.equal(model.index.hero(1,1500,'all'),null);
 assert.equal(model.at(1.5,'dire').passengers.length,0);
 assert.equal(model.at(2).passengers.length,0);
 assert.ok(model.index.hero(1,2000,'all'));
 assert.equal(model.at(2).areas.length,0,'death does not launch a glob');
 d.battle.links=[]; // legacy recording only has a cast
 const legacy=load(d);
 assert.ok(legacy.index.hero(1,1500,'all'));
 assert.equal(by(legacy.at(1.5).casts,gobble).length,1);
 console.log('PASS simulated: early release on death, fog, legacy cast');
}
function real(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{index,at,slot,run}=load(d);
 const actor=slot('snapfire'),own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const key=r=>b.names[b.casts[r[2]][1]],channels=b.channels.filter(r=>key(r)===kisses);
 const balls=k=>b.flights.filter(r=>r[5]===2&&b.names[r[2]]===k);
 const pools=k=>b.regions.filter(r=>key(r)===k&&r[1]>r[0]);
 const impacts=k=>b.regions.filter(r=>key(r)===k&&r[1]===r[0]);
 const shots=[...balls(cookie),...balls(kisses)];
 assert.equal(shots.length,pools(cookie).length+pools(kisses).length);
 for(const r of shots){
  const k=b.names[r[2]],t=(r[0]+r[1])/2000;
  const shot=s=>by(s.flights,k).find(f=>f.handle===r[9]);
  assert.ok(shot(at(t))?.fireball&&shot(at(t,own))?.fireball);
  assert.ok(!shot(at(t,enemy)));
  const scale=r[16]/Math.hypot(r[12],r[13]);
  const z=pools(k).find(z=>z[2]===r[6]&&z[0]===r[1]&&Math.hypot(r[10]+r[12]*scale-z[4],r[11]+r[13]*scale-z[5])<1);
  assert.ok(z&&z[6]>=275&&z[7]===3500,'a distinct landing must match its own particle');
  const live=(t,side)=>by(at(t/1000,side).areas,k).some(a=>a.cast===r[6]&&a.from===z[0]);
  assert.ok(live(z[0],'all')&&live(z[1]-1,own)&&!live(z[1],'all')&&!live(z[0],enemy));
 }
 const counts=channels.map(r=>balls(kisses).filter(f=>f[6]===r[2]).length);
 assert.ok(impacts(cookie).every(z=>z[6]>=300));
 // Both casts have a cookie in flight. Neither produces a hop or an impact.
 const missed=id===ids[0]?1675200:1038267;
 const cast=b.casts.findIndex(c=>c[0]===missed&&b.names[c[1]]===cookie);
 const flight=b.flights.find(f=>f[6]===cast&&f[5]===1);
 assert.ok(cast>=0&&flight&&flight[8]===b.casts[cast][7]);
 assert.ok(!b.moves.some(m=>m[2]===cast)&&!b.regions.some(z=>z[2]===cast));
 if(id===ids[0]){
  assert.equal(flight[4],slot('sniper'));
  assert.ok(b.globals.some(g=>g[1]===0&&g[2]===flight[4]&&g[0]>=missed&&g[0]<flight[1]));
 }else{
  assert.equal(flight[4],slot('pudge'));
  assert.ok(b.channels.some(r=>key(r)==='pudge_dismember'&&r[0]<=flight[1]&&flight[1]<r[1]));
 }
 if(id===ids[0]){
  assert.deepEqual(counts,[8,8,8,8,8,8]);
  assert.equal(balls(cookie).length,20);
  assert.equal(impacts(cookie).length,30);
  assert.ok(by(at(45.947).flights,scatter)[0].cone[3]>250);
  assert.equal(by(at(98.7).casts,cookie)[0].fed,actor);
  assert.ok(by(at(99.1).moves,cookie).some(m=>m.actor===actor&&!m.ended));
  assert.ok(at(180.3).badges.get(slot('phantom_assassin')).some(m=>m.skill===cookie&&m.remaining));
  assert.equal(by(at(1098.033).casts,shredder).length,1);
  assert.equal(by(at(1211.8).flights,cookie)[0].target,slot('witch_doctor'));
  assert.equal(by(at(1212.1).hits,cookie).find(h=>h.heal).amount,175);
  assert.ok(by(at(1212.2).moves,cookie).some(m=>m.actor===slot('witch_doctor')&&!m.ended));
  assert.ok(by(at(1212.2).flights,cookie).every(f=>f.fireball));
  assert.equal(by(at(1212.9).areas,cookie).length,1);
  assert.equal(by(at(1212.9).areas,kisses).length,0);
  assert.equal(by(at(1251.233).channels,kisses)[0].remaining,5500);
  assert.equal(by(at(1256.633).channels,kisses).length,0);
  assert.ok(by(at(1256.633).flights,kisses).length&&by(at(1256.633).areas,kisses).length);
  assert.equal(by(at(1253.42).hits,kisses).length,0);
 }else{
  assert.deepEqual(counts,[8,8,6,14,13,14,14,14]);
  assert.equal(balls(cookie).length,71);
  assert.equal(impacts(cookie).length,82);
  assert.equal(impacts(spit).length,4);
  assert.ok(impacts(spit).every(z=>z[6]===400)&&pools(spit).every(z=>z[7]===3000));
  assert.equal(by(at(2200.467).channels,kisses).length,0);
  assert.ok(by(at(2200.467).flights,kisses).length&&by(at(2200.467).areas,kisses).length);
  const pudge=slot('pudge');
  for(const t of [2725.334,2726,2727.032]){
   assert.equal(at(t).passengers[0].target,pudge);
   assert.equal(at(t,enemy).passengers.length,0);
   assert.equal(index.hero(pudge,Math.round(t*1000),'all'),null);
  }
  assert.equal(at(2727.033).passengers.length,0);
  for(const t of [2727.033,2727.94,2729.1]){
   const m=by(at(t).moves,spit)[0];
   assert.ok(m.actor===pudge&&!m.ended);
   assert.deepEqual(m.dest,index.hero(pudge,Math.round(t*1000),'all'));
  }
  assert.equal(at(2729.2).snapStuns.length,3);
  assert.equal(at(2729.2,enemy).snapStuns.length,0);
  assert.equal(by(at(2729.2).areas,spit).length,2);
  assert.ok(by(at(2729.2).moves,spit)[0].ended);
  assert.equal(at(2884.7).passengers[0].target,-1);
  assert.equal([...at(3485.26).badges.values()].flat().filter(m=>m.skill===spit).length,3);
  assert.equal(at(3531.9).passengers[0].target,slot('clinkz'));
  assert.equal(at(3532.033).passengers.length,0);
  assert.equal(by(at(3532.1).moves,spit).length,0);
 }
 const t=id===ids[0]?1253.45:2726.5,snap=()=>JSON.stringify(at(t),(_,v)=>v instanceof Map||v instanceof Set?[...v]:v);
 const first=snap();at(10);at(t+3,enemy);assert.equal(snap(),first);
 run("for(const g of ['skill','state'])BattleIndex.select(battle.p,g,'all')");
 const active=()=>id===ids[0]?by(at(t).flights,kisses).length:at(t).passengers.length;
 assert.ok(active());
 const setting='skill:'+(id===ids[0]?kisses:gobble);
 index.p.overrides[setting]=false;assert.equal(active(),0);delete index.p.overrides[setting];
 if(id===ids[0]){
  index.p.layers.attacks=true;
  assert.equal(at(1098.9).flights.filter(f=>f.actor===actor&&f.attack).length,0);
  index.p.layers.flights=false;assert.equal(active(),0);
  assert.ok(by(at(t).areas,kisses).length);
  index.p.layers.areas=false;assert.equal(by(at(t).areas,kisses).length,0);
 }else{
  index.p.layers.states=false;assert.equal(active(),0);assert.equal(index.hero(slot('pudge'),2726500,'all'),null);
  assert.ok(by(at(2727.94).moves,spit).length);
  index.p.layers.flights=false;assert.equal(by(at(2727.94).moves,spit).length,0);
 }
 console.log('PASS DEM',id,'Kisses shots',counts.join('/'),'Shard shots',balls(cookie).length,'spit pools',pools(spit).length);
}
module.exports={synthetic:simulated};

function runFromCli(){
 simulated();
  if(process.argv[2])for(const id of ids)real(process.argv[2],id);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
