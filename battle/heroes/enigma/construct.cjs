'use strict';
const assert=require('node:assert/strict');
function check(load){
 const chrono='faceless_void_chronosphere',freeze='modifier_'+chrono+'_freeze';
 const hole='enigma_black_hole';
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 const empty={version:1,names:[chrono,freeze,'item_blink','item_black_king_bar',hole],casts:[],paths:[[],[]],
   life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const make=(t,k,actor,h)=>[t,k,actor,-1,15,h,75,0,1,1,0,8,actor,10100,15000,0];
 const c=make(1000,0,1,41),second=make(1000,0,1,51);
 const z=(i,owner)=>[1000,2250,i,owner,10000,15000,500,4000,15,1,1000,[],[],0,1000,10];
 const status=(target,from,end)=>({actor:'faceless_void',target,from,end,kind:freeze,mask:15,skill:chrono});
 const states=[[status(0,1,2.5),status(0,1.1,2.2),status(0,1.3,2.1)],[]];
 let b={...empty,casts:[c,second,make(1000,2,1,41),make(2210,4,1,41),make(2240,3,1,41)],
   regions:[z(0,31),z(1,32)],channels:[[2210,2343,3,4000,30,0,0]],
   links:[[1000,0,1,1,31,100,11,41,0],[1100,0,1,1,31,101,11,41,0],[1300,0,1,1,32,102,11,51,0]],
   paths:[[-1,10000,15000,1000,100,0,-1001,600,0],[]]};
 const construct=run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
 const model=construct(b,states);
 assert.equal(model.playbackTime(2.20,2.39,'all'),2.21);
 assert.ok(!model.at(2.343,'all').channels.some(c=>!c.interrupted));
 assert.equal(model.at(2.2,'all').channels.length,0);
 assert.ok(!model.at(2.3,'all').channels[0].interrupted);
 assert.ok(model.at(2.4,'all').channels[0].interrupted);
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
