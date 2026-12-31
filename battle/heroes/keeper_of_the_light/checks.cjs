// node scripts/test-battle-keeper.cjs [exports] [old exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='keeper_of_the_light',wave=hero+'_illuminate',form=hero+'_spirit_form',
 blind=hero+'_blinding_light',wisp=hero+'_will_o_wisp';
const of=(rows,k)=>Array.from(rows.values()).filter(m=>m.key===k);
function synthetic(){
 const d={id:1,duration:10,heroNames:[hero,'axe'],teams:[2,3],events:[],mapBuild:'dota_v7053',
  frames:[[0,0,[12000,13000].map(x=>[x,15000,100,100,10,10,10,13,[],[]])]],
  battle:{version:1,names:[wave,form,'modifier_'+form,wisp,'npc_dota_ignis_fatuus'],
   life:[[0,1,1500,0,5000,1],[0,1]],paths:[[],[]],globals:[],hits:[],moves:[],
   casts:[0,1,2,3].map((v,i)=>[[1000,100,5100,5400][i],[0,1,0,3][i],0,-1,13,11,55,0,1,1,0,5,0,12000,15000,0]),
   links:[[100,0,2,0,0,12,11,11,1,1300,40000,55,13]],
   channels:[[1000,2400,0,3000,55,12000,15000,-4,62,13200,15000,3],
    [5100,5350,2,3000,55,12000,15000,-4,11,13200,15000,0]],
   flights:[[2400,3900,0,0,-1,2,0,11,0,126,12000,15000,900,0,0,0,1550,0,400,400]],
   regions:[[5400,7700,3,111,12000,15000,725,13400,13,17,5400,[],
    [5400,100,100,0,6000,100,100,1,7010,12,100,0],0,5400,0,0,0,5400,-1,0,725,5400,7700,-1,4]]}};
 const {at,index,run}=load(d);
 assert.equal(of(at(1.2).skillTimers,form).length,1);
 assert.equal(of(at(1.3).skillTimers,form).length,0);
 assert.ok(at(1.6).channels[0].detached);
 assert.equal(at(2.4).channels.length,0);
 assert.equal(at(2.9,'rad').flights[0].head[0],12450);
 assert.equal(at(2.9,'dire').flights.length,0);
 assert.equal(at(1.6,'dire').channels.length,0);
 assert.equal(at(5.4).flights.length,0,'a cancelled charge is not a launch');
 assert.equal(at(6).areas[0].lit,true,'empty pulse');
 assert.equal(at(7.01).areas[0].pips,1);
 assert.equal(at(7.7).areas.length,0);
 for(const mode of ['default','all']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  assert.equal(at(2.5).flights.length,1);
  index.p.overrides['skill:'+wave]=false;
  assert.equal(at(2.5).flights.length+at(1.45).channels.length,0);
 }
 index.p.layers.areas=false;
 assert.equal(at(6.5).areas.length,0);
}
function real(dir,old){
 const open=(id,folder=dir)=>load(JSON.parse(fs.readFileSync(path.join(folder,id+'.json'))));
 const {at}=open(9166399965);
 assert.equal(at(33.467).channels.find(m=>m.key===wave).detached,false);
 assert.equal(of(at(36.467).channels,wave).length,0);
 assert.ok(of(at(37.533).flights,wave)[0].head[1]>21400);
 assert.equal(of(at(604).skillTimers,form).length,1);
 const q=of(at(730.35).channels,wave)[0];
 assert.ok(q.detached&&q.direction[0]>q.point[0]);
 const f=of(at(731.4).flights,wave);
 assert.equal(f.length,1);
 assert.ok(Math.abs(f[0].origin[0]-q.point[0])<1);
 assert.equal(of(at(1159.8).areas,blind)[0].radius,425);
 assert.deepEqual(of(at(1160.4).moves,blind).map(m=>m.actor).sort(),[5,7]);
 const b=open(9168899965),ball=t=>of(b.at(t).areas,wisp)[0];
 assert.equal(of(b.at(666.7).flights,wave).length,1);
 for(const [t,n] of [[2656.5,3],[2657.467,0],[2659.4,1],[2662.3,2]])
  assert.equal(of(b.at(t).skillTimers,wisp).length,n);
 assert.equal(ball(2656.65).lit,true);
 assert.equal(ball(2658.87).lit,false);
 assert.equal(ball(2659.78).pips,1);
 assert.equal(ball(2666.2),undefined);
 assert.equal(ball(2656.65).pips,8);
 if(old)for(const id of [9166399965,9168899965])assert.ok(open(id,old).at(id===9166399965?34:2656));
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Keeper OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
