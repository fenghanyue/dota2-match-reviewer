'use strict';
const assert=require('node:assert/strict');
function check(load){
 const chrono='faceless_void_chronosphere';
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 const lane=[50,0,0,2,1500,100,12000,13000,100,200,100,-20,55,-100,2000,-400,50];
 const camp=[72,1,5,4,8001,300,15200,17300,100];
 const records={version:1,names:['npc_dota_creep_goodguys_melee','npc_dota_neutral_black_dragon'],
  tracks:[lane,camp,[50,0,0,3,4000,1700,15100,13000,80]]};
 const empty={version:1,names:[chrono],casts:[],paths:[[],[]],
   life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const make=(t,k,actor,h)=>[t,k,actor,-1,15,h,75,0,1,1,0,8,actor,10100,15000,0];
 const construct=run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
 const api=run('BattleIndex');
 // Orders identify a candidate, while a launch can independently identify
 // one or more units of the same type. Test unsorted and later legs too.
 const ordered=make(1000,0,1,41).concat([3,12000,15100,1000]);
 ordered[7]=601;ordered[11]=6;
 const launched=(t,target,source=41,button=75)=>[t,t+300,0,1,-1,1,0,source,target,9,10100,15000,1000,[-t-1,10100,15000],15,1,button];
 const aim=(flights,ms=1100)=>{
  const map=construct({...empty,casts:[ordered],flights},[[],[]]);
  api.select(map.p,'skill','all');
  return map.at(ms/1000,'all').casts[0].aim;
 };
 const expected=ordered.slice(17,19);
 const a=launched(1033,601),other=launched(1033,602);
 assert.deepEqual([...aim([])],expected);
 assert.equal(aim([a],1032),null);
 assert.deepEqual([...aim([a],1033)],expected);
 assert.equal(aim([other]),null);
 assert.deepEqual([...aim([other,a])],expected);
 assert.equal(aim([a,launched(1000,602)]),null);
 assert.deepEqual([...aim([launched(1100,602)])],expected);
 assert.deepEqual([...aim([launched(1033,602,42)])],expected);
 assert.deepEqual([...aim([launched(1033,602,41,76)])],expected);
 // A projectile can bounce to a second non-hero. Only the current leg's
 // live target has a ring. Losing a unit does not finish the projectile.
 const withUnits=run('(creeps,battle)=>BattleIndex.create({...data,creeps,battle},[[],[]],[],[])');
 const chain=withUnits(records,{...empty,casts:[ordered],flights:[
  launched(1000,50),launched(1300,72),launched(1499,50),launched(2000,50+16384)]});
 api.select(chain.p,'skill','all');
 const rings=(ms,side='all')=>Array.from(chain.unitsAt(ms,chain.at(ms/1000,side).flights))
  .filter(u=>u.targeted).map(u=>u.handle);
 assert.deepEqual(rings(999),[]);
 assert.deepEqual(rings(1100),[50]);
 assert.deepEqual(rings(1300),[72]);
 assert.deepEqual(rings(1500),[72]);
 assert.deepEqual(rings(1700),[],'new lifetime of previous handle');
 assert.deepEqual(rings(2100),[],'same entity index but different serial');
 for(const side of ['rad','dire'])assert.deepEqual(rings(1100,side),[]);
 chain.p.layers.lanes=false;assert.deepEqual(rings(1100),[]);
 chain.p.layers.lanes=true;chain.p.layers.flights=false;assert.deepEqual(rings(1100),[]);
 chain.p.layers.flights=true;assert.deepEqual(rings(1100),[50]);
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
