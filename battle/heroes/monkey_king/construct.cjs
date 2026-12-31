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
 // Monkey King observer-only states, confirmed swap and channel outcomes
 // are queried on the game clock, not the order of previous requests.
 const spring='monkey_king_primal_spring',swap='monkey_king_transfiguration';
 const monkey={...empty,names:[spring,swap],casts:[make(1000,0,1,41),make(2500,1,1,41),make(4000,0,1,41)],
  heroMarks:[[400,2100,1,0],[2500,5000,1,1]],swaps:[[2533,3000,1,1,10100,15000,10600,15000]],
  channels:[[1000,2050,0,1500,75,0,0,0,0,2],[4000,4500,2,1500,75,0,0,0,0,3]],
  regions:[[2260,2260,0,0,10600,15000,375,0,15,2048,2260,[],[],0,2260,0]]};
 const mk=load({...data,heroNames:['axe','monkey_king'],battle:monkey});
 const atMk=(ms,side='all')=>mk.at(ms/1000,side);
 const mark=(ms,side)=>atMk(ms,side).heroMarks.get(1)?.join();
 assert.equal(mk.index.hasMonkeyKing,true);
 assert.equal(mark(399),undefined);
 assert.equal(mark(400,'all'),'0');
 assert.equal(mark(1500,'dire'),'0');
 assert.equal(mark(2000,'rad'),undefined,'a visible hero does not grant private state');
 assert.equal(mark(2100),undefined);
 assert.equal(mark(2500),'1');
 assert.equal(mark(5000),undefined);
 assert.equal(mark(1000),'0','seek backwards restores perch');
 assert.equal(atMk(2532).swaps.length,0);
 assert.equal(atMk(2533).swaps[0]?.dest[0],10600);
 assert.equal(atMk(2700,'dire').swaps.length,1);
 assert.equal(atMk(2700,'rad').swaps.length,0);
 assert.equal(mk.index.hero(1,2700,'rad'),null,'the base map pin may not identify a disguised soldier');
 assert.ok(mk.index.hero(1,2700,'dire'));
 assert.equal(atMk(3000).swaps.length,0);
 assert.equal(atMk(1000).channels[0]?.elapsed,0);
 assert.equal(atMk(1500).channels[0]?.elapsed,500);
 assert.equal(atMk(2049).channels[0]?.outcome,undefined);
 assert.equal(atMk(2050).channels[0]?.outcome,'early');
 assert.equal(atMk(4500).channels[0]?.outcome,'interrupted');
 assert.equal(atMk(2259).areas.length,0);
 assert.equal(atMk(2260).areas.filter(a=>a.key===spring).length,1);
 assert.equal(atMk(2535).areas.length,0);
 assert.equal(atMk(2260,'rad').areas.length,0);
 assert.equal(legacy.hasMonkeyKing,false);
 for(const [field,value] of [['heroMarks',[[400,400,1,0]]],['heroMarks',[[400,500,2,0]]],
   ['swaps',[[2533,3000,1,0,10100,15000,10600,15000]]],['swaps',[[2533,3000,1,1,0,15000,10600,15000]]]]){
   assert.throws(()=>load({...data,battle:{...monkey,[field]:value}}),new RegExp(field));
 }
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
