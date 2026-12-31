'use strict';
const assert=require('node:assert/strict');
function check(load){
 const h=(x,v)=>[x,15000,100,100,100,100,1,v,[]];
 const data={id:'123',duration:8,heroNames:['axe','faceless_void'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[h(10000,15),h(10100,10)]],[2,2,[h(10000,15),h(10100,15)]],[3,3,[h(10000,15),h(10100,10)]]]};
 const {index:legacy,run}=load(data);
 const empty={version:1,names:[],casts:[],paths:[[],[]],
   life:[[0,1],[0,1]],moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]};
 const make=(t,k,actor,h)=>[t,k,actor,-1,15,h,75,0,1,1,0,8,actor,10100,15000,0];
 const construct=run('(b,states)=>BattleIndex.create({...data,battle:b},states,[],[])');
 const api=run('BattleIndex');
 const change=(ms,tick,stat,button=75)=>{
  const r=make(ms,0,1,41).concat([0,0,0,ms,stat,0]);
  r[6]=button;r[8]=tick;return r;
 };
 const boots=construct({...empty,names:['item_power_treads'],casts:[change(1000,31,1),
  change(1033,31,1),change(1100,34,2),change(1100,34,0,76),change(1200,37,1),change(1200,37,1)]},[[],[]]);
 api.select(boots.p,'item','all');
 boots.p.layers.items=true;
 const shown=ms=>Array.from(boots.at(ms/1000,'all').casts).filter(c=>!c.superseded).map(c=>[c.cast,c.stat]);
 assert.deepEqual(shown(999),[]);
 assert.deepEqual(shown(1000),[[0,-1]],'do not anticipate the end of the packet');
 assert.deepEqual(shown(1033),[[1,1]]);
 assert.deepEqual(shown(1100),[[2,2],[3,0]],'distinct items retain their state');
 assert.deepEqual(shown(1200),[[3,0],[5,1]],'one label per item');
 assert.equal(boots.at(1.2,'all').casts.length,6,'keep all use logs');
 assert.deepEqual(shown(1001),[[0,-1]],'rewind');
 assert.deepEqual(shown(2650),[]);
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
