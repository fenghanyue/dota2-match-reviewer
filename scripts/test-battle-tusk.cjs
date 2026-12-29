// node scripts/test-battle-tusk.cjs
'use strict';
const assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const snow='tusk_snowball',roll='modifier_'+snow+'_movement',rider=roll+'_friendly',target='modifier_'+snow+'_target',
 ice='tusk_ice_shards',kick='tusk_walrus_kick',punch='tusk_walrus_punch',buddies='tusk_drinking_buddies',
 pull='modifier_'+buddies+'_pull',air=k=>'modifier_'+k+'_air_time',stun='modifier_stunned';
const by=(s,k)=>s.filter(x=>x.key===k);
const timer=(s,k,j)=>Array.from(s.skillTimers.values()).find(x=>x.key===k&&x.target===j);
const seats=s=>Array.from(s.snowballs[0]?.passengers||[],m=>m.handle);
function synthetic(){
 const names=[snow,roll,rider,target,ice,kick,punch,buddies,pull,air(kick),air(punch),stun],id=k=>names.indexOf(k);
 const cast=(t,k,j,h)=>[t,id(k),0,j,15,101,id(k)+200,h,t,1,0,6,0,12500,15000,t,3,13000,15000,t];
 const link=(t,end,k,mod,j,h,i,mask=15,duration=end-t)=>[t,j,id(mod),0,0,h+1000+t,h,101,id(k),end,duration,id(k)+200,mask,i];
 const heroNames=['tusk','axe','meepo','lion','tiny'],teams=[2,3,2,2,2],heroes=(mask=15)=>heroNames.map((_,j)=>
  [12500+j*500,15000,100,100,10,10,10,j===3?mask:15,[],[]]);
 const wall=(start,stop,cast)=>[start,stop,cast,0,13500,15000,0,4000,0,10,start,[],
  Array.from({length:7},(_,j)=>[start,13500+j*80,15000+j*40,0]).flat(),2,start,20+cast];
 const data={id:1,duration:15,mapBuild:'dota_v7053',heroNames,teams,events:[],
  creeps:{version:1,names:['npc_dota_creep_badguys_melee'],
   tracks:[[113,0,0,3,12800,11000,12500,15000,100],[111,0,0,3,13500,11000,12500,15000,100,1000,500,0,100,500,260,180,90]]},
  frames:[[0,0,heroes()],[45,1.5,heroes(13)],[60,2,heroes()]],battle:{version:1,names,life:heroes().map(()=>[0,1]),
   paths:heroes().map(()=>[]),flights:[],hits:[],channels:[],globals:[],
   casts:[cast(100,snow,1,102),cast(5000,ice,-1,0),cast(5500,ice,-1,0),cast(6200,kick,1,102),
    cast(7600,punch,1,102),cast(9000,buddies,3,104),cast(11000,buddies,3,104),cast(12000,kick,-1,111),cast(13600,snow,1,102),cast(12800,kick,-1,113)],
   links:[link(100,4100,snow,roll,0,101,3100),link(100,3450,snow,target,1,102,0),
    link(200,4100,snow,rider,3,104,0),link(500,4000,snow,rider,2,103,0),link(600,3700,snow,rider,-1,106,0),
    link(600,3700,snow,rider,-1,106,0), // repeated handle, same seat
    link(700,4100,snow,rider,4,105,1), // wrong cast
    link(3400,3950,snow,stun,1,102,0,15,1000),link(6200,6800,kick,air(kick),1,102,3,15,1000),
    link(8100,8550,punch,air(punch),1,102,-1),link(9000,9200,buddies,pull,0,101,5),link(9000,9170,buddies,pull,3,104,5),
    link(12000,12500,kick,air(kick),-1,111,7,15,1000),
    link(13600,13900,snow,roll,0,101,-1),link(13600,13800,snow,target,1,102,8),
    link(12800,13200,kick,air(kick),-1,113,9)],
   moves:[[6200,6800,3,1,13000,15000,13600,15100,15,102,250,7302],
    [9000,9200,5,0,12500,15000,12900,15000,15,101,0,10101],[9000,9170,5,3,14000,15000,13200,15000,15,104,0,10104],
    [12000,12500,7,-1,13000,15000,13260,15180,15,111,250,13111],
    [12800,13200,9,-1,12500,15000,12700,15300,15,113,250,13913]],
   regions:[wall(5400,9400,1),wall(5900,9900,2),
    [12800,13200,9,113,12500,15000,0,400,15,9,12800,[12900,12613,15222,15,13200,12700,15300,15],[],3,12800,13913]]}};
 const {at,index,run}=load(data);
 for(const mode of ['default','all']){
  for(const group of ['skill','state'])run("BattleIndex.select(battle.p,'"+group+"','"+mode+"')");
  assert.deepEqual(seats(at(.1)),[101]);
  assert.deepEqual(seats(at(.7)),[101,104,103,106]);
  assert.deepEqual(seats(at(.7,'dire')),[101,104,103]);
  assert.deepEqual(seats(at(1.8,'dire')),[101,103]);
  assert.deepEqual(seats(at(1.8,'rad')),[101,104,103,106]);
  assert.equal(index.hero(3,1800,'all'),null);
  assert.ok(index.hero(4,1800,'all'));
  assert.equal(at(3.099).snowballs[0].rolling,false);
  assert.equal(at(3.1).snowballs[0].rolling,true);
  assert.equal(at(3.4).snowballs[0].target,1);
  assert.equal(at(3.45).snowballs[0].target,null);
  assert.equal(timer(at(3.4),snow,1).remaining,1000);
  assert.ok(!timer(at(3.95),snow,1));
  assert.deepEqual(seats(at(4.05)),[101,104]);
  assert.deepEqual(seats(at(4.1)),[]);
  assert.ok(index.hero(3,4100,'all'));
  for(const [t,n] of [[5.8,1],[6,2],[9.4,1],[9.9,0],[6,2]]){
   assert.equal(by(at(t).areas,ice).length,n);
   assert.equal(by(at(t,'rad').areas,ice).length,n);
   assert.equal(by(at(t,'dire').areas,ice).length,0);
  }
  assert.equal(timer(at(6.7),kick,1).remaining,500);
  assert.ok(!timer(at(6.8),kick,1));
  assert.equal(by(at(6.7).areas,kick).length,0);
  assert.equal(by(at(6.8).areas,kick)[0].radius,250);
  assert.equal(by(at(7.16).areas,kick).length,0);
  assert.ok(!timer(at(7.6),punch,1));
  assert.equal(timer(at(8.1),punch,1).remaining,450);
  assert.equal(by(at(9.18).moves,buddies).length,2);
  assert.equal(by(at(11.05).moves,buddies).length,0);
  assert.equal(at(12.25).tuskCreeps[0].handle,111);
  assert.deepEqual(Array.from(by(at(12.25).moves,kick)[0].dest),[13130,15090]);
  assert.equal(by(at(12.25,'dire').moves,kick).length,0);
  assert.equal(at(12.5).tuskCreeps.length,0);
  assert.deepEqual(Array.from(by(at(12.5).areas,kick)[0].point),[13260,15180]);
  assert.equal(by(at(12.5,'rad').areas,kick).length,0);
  index.p.layers.lanes=false;
  assert.equal(by(at(12.5).areas,kick).length,0);
  index.p.layers.lanes=true;
  const fatal=by(at(13.05).moves,kick)[0];
  assert.ok(fatal.airborne&&fatal.handle===113);
  assert.deepEqual(Array.from(fatal.dest),[12613,15222]);
  assert.deepEqual(Array.from(by(at(13.2).areas,kick)[0].point),[12700,15300]);
  assert.ok(!by(at(13.05,'rad').moves,kick).length&&!by(at(13.2,'dire').areas,kick).length);
  assert.equal(at(13.7).snowballs[0].target,1);
  assert.equal(at(13.8).snowballs[0].target,null);
  assert.equal(at(13.8).snowballs[0].rolling,false);
  assert.equal(at(13.9).snowballs.length,0);
  assert.ok(!timer(at(13.9),snow,1));
  for(const [key,t] of [[ice,6],[snow,3.4],[kick,6.8],[punch,8.1],[buddies,9.18]]){
   index.p.overrides['skill:'+key]=false;
   const s=at(t);
   assert.ok(![...s.snowballs,...s.areas,...s.moves,...s.skillTimers.values()].some(x=>x.key===key));
   delete index.p.overrides['skill:'+key];
  }
 }
}
module.exports={synthetic};
if(require.main===module){synthetic();console.log('Tusk OK')}
