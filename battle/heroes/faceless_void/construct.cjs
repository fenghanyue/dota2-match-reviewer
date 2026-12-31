'use strict';
const assert=require('node:assert/strict');
function check(load){
 const chrono='faceless_void_chronosphere',freeze='modifier_'+chrono+'_freeze';
 const hole='enigma_black_hole';
 const by=(rows,key)=>rows.filter(r=>r.key===key);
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
 const api=run('BattleIndex');
 const model=construct(b,states);
 assert.equal(model.hero(0,500,'all')[0],10050);
 assert.equal(model.hero(0,1500,'all')[0],10100,'no interpolation through blink');
 assert.equal(model.hero(0,2000,'all')[0],10700);
 assert.equal(model.at(.999,'all').casts.length,0);
 const s=model.at(1.4,'all');
 assert.equal(by(s.casts,chrono).length,2,'same tick distinct actors');
 assert.equal(s.cards.length,2);assert.ok(s.cards.every(c=>c.count===1&&c.remaining===3600));
 assert.equal(model.at(2.3,'all').cards.length,0);
 assert.ok(model.at(2.3,'all').badges.has(0));
 assert.equal(model.at(2.5,'all').badges.size,0);
 for(const t of [1.4,2.03]){
  const side=model.at(t,'rad');assert.equal(side.casts.length,0);assert.equal(side.areas.length,0);
  assert.ok(side.badges.has(0));assert.equal(side.badges.get(0)[0].skill,null,'redact hidden source at cast');
 }
 const p=model.p;
 p.layers.items=false;p.overrides['skill:'+chrono]=false;assert.ok(api.save(p));
 const reread=construct(b,states);
 assert.ok(!reread.p.layers.items&&!api.chosen(reread.p,'skill',chrono));
 api.select(reread.p,'skill','ultimate');
 assert.ok(api.chosen(reread.p,'skill',chrono)&&!api.chosen(reread.p,'skill','invoker_quas'));
 api.select(reread.p,'skill','none');assert.equal(api.chosen(reread.p,'skill',chrono),false);
 api.select(reread.p,'skill','default');assert.equal(api.chosen(reread.p,'skill',chrono),true);
 assert.throws(()=>construct({...b,version:2},states));
 assert.throws(()=>construct({...b,paths:[[1,2],[]]},states));
 assert.throws(()=>construct({...b,names:['<a>']},states));
 assert.throws(()=>construct({...b,life:[[2,1,1,0],[]]},states),/life/);
 assert.throws(()=>construct({...b,regions:[z(72,0)]},states),/regions/);
 assert.throws(()=>construct({...b,casts:[make(1000,20,0,51)]},states),/casts/);
 assert.throws(()=>construct({...b,hits:[[2,0,0,0,0,0,0,0,0,0,0,0,0,72]]},states),/hits/);
 assert.throws(()=>construct({...b,links:[null]},states),/links/);
 // An unmatched removal and an add can share the packet and timestamp.
 // Distinguish an interrupted aura from renewed or independently linked control.
 const aura=(op,tick=30,t=1)=>[tick,t,'modifier_'+op,'faceless_void','axe',freeze,1,.5,null,chrono,15,null,8];
 const reversed=[aura('remove'),aura('add')];
 const count=(events,links=[])=>load({...data,events,battle:{...empty,links}}).at(1.2,'all').badges.size;
 assert.equal(count(reversed),0);
 assert.equal(count([...reversed,aura('remove',44,1.4)]),1);
 assert.equal(count([...reversed,aura('add',31,1.033)]),1);
 assert.equal(count([...reversed,aura('stack',31,1.033)]),1,'later stack');
 assert.equal(count(reversed,[[1000,0,1,1,31,100,11,41,0,1000]]),0,'same-time end');
 assert.equal(count(reversed,[[1250,0,1,1,31,100,11,41,0,1600]]),0,'other application');
 assert.equal(count([aura('add',24,.8),...reversed]),1);
 assert.equal(count([aura('remove',29),aura('add')]),1,'different packets');
 assert.equal(count(reversed,[[1000,0,1,1,31,100,11,41,0,1500]]),1,'surviving modifier');
 assert.equal(count(reversed,[[1000,0,1,0,31,100,11,51,0,1500]]),0,'other source');
}
if(require.main===module)check(require('../../../scripts/battle-tests/player.cjs').load);
module.exports={check};
