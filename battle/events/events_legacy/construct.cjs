'use strict';
const assert=require('node:assert/strict');
function check(load){
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 assert.equal(legacy.enhanced,false);assert.equal(legacy.at(1,'all').areas.length,0);
 assert.equal(legacy.hasCreeps,false);assert.equal(legacy.unitsAt(0).length,0);
 const lane=[50,0,0,2,1500,100,12000,13000,100,200,100,-20,55,-100,2000,-400,50];
 const camp=[72,1,5,4,8001,300,15200,17300,100];
 const units=run('(creeps)=>BattleIndex.create({...data,creeps},[[],[]],[],[])');
 const records={version:1,names:['npc_dota_creep_goodguys_melee','npc_dota_neutral_black_dragon'],
  tracks:[lane,camp,[50,0,0,3,4000,1700,15100,13000,80]]};
 const publicMap=units(records),atUnit=t=>publicMap.unitsAt(t).find(u=>u.handle===50);
 assert.equal(atUnit(99),undefined);
 assert.deepEqual([atUnit(200).x,atUnit(200).y,atUnit(200).hp],[12050,12990,100]);
 assert.equal(atUnit(300).hp,55);
 assert.equal(atUnit(399).x,12100,'never interpolate across a jump');
 assert.equal(atUnit(400).x,14100);
 assert.equal(atUnit(1500),undefined);
 assert.equal(atUnit(1700).team,3);
 assert.equal(publicMap.unitsAt(8000)[0].kind,5);
 assert.equal(publicMap.unitsAt(8001).length,0);
 assert.equal(atUnit(100).team,2,'seek backwards after a handle is reused');
 assert.equal(publicMap.hero(1,500,'rad'),null,'a public neutral does not grant hero vision');
 publicMap.p.layers.lanes=false;
 assert.equal(publicMap.unitsAt(400).length,1);
 publicMap.p.layers.neutrals=false;
 assert.equal(publicMap.unitsAt(400).length,0);
 for(const bad of [{version:2},{names:['bad <token>']},{tracks:[lane,lane]},{tracks:[[]]},
  ...[[0,0],[1,6],[2,9],[3,4],[4,8002],[5,-10],[8,101],[9,0],[10,-12001],[12,0],[13,-99999]].map(([i,v])=>{
    const r=lane.slice();r[i]=v;return {tracks:[r]};
  })])assert.throws(()=>units({...records,...bad}),/兵线或野怪/);
 const api=run('BattleIndex');
 for(const mask of [0,1,2,3,4,8,12,undefined,null])assert.ok(!api.visible(mask,'rad')&&!api.visible(mask,'dire'));
 assert.equal(api.visible(5,'rad'),true);assert.equal(api.visible(10,'dire'),true);
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
