'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const sd='shadow_demon',V=sd+'_disruption',P=sd+'_shadow_poison',R=P+'_release',
 U=sd+'_demonic_purge',C=sd+'_demonic_cleanse',shared='modifier_'+sd+'_purge_slow',
 breakMod='modifier_'+sd+'_purge_break';
const badge=(scene,i,type)=>scene.badges.get(i)?.find(v=>v.detail==='sd-'+type);
function test(){
 const heroes=[sd,'sniper','dragon_knight','invoker'], [actor,ally,enemy,other]=[0,1,2,3];
 const events=[],names=[V,P,R,U,C,shared,breakMod,'modifier_'+V],hits=[];
 const row=(i,vis=15)=>[12000+i*400,14000,100,100,100,100,10,vis,[],[]];
 function record(t,type,i,k,amount=null,duration=null,skill=null,mask=15,flags=0){
  events.push([Math.round(t*30),t,type,sd,heroes[i],k,amount,duration,null,skill,mask,null,flags]);
 }
 function hit(t,k,i){hits.push([t,names.indexOf(k),0,i,15,12000+i*400,14000,Math.round(t*.03)])}
 record(1,'modifier_add',enemy,'modifier_'+V,null,2.75,V);
 record(1.1,'modifier_stack_event',enemy,'modifier_'+P,1,10,P);
 record(1.1,'modifier_add',enemy,'modifier_'+P,null,10,P);
 record(1.3,'modifier_stack_event',enemy,'modifier_'+P,6,10,P);
 record(1.3,'modifier_add',other,'modifier_'+P,null,10,P);
 record(1.3,'modifier_stack_event',other,'modifier_'+P,2,10,P);
 record(2,'modifier_add',ally,shared,null,5,C);
 record(2.1,'modifier_add',enemy,shared,null,5,U);
 record(2.1,'modifier_add',enemy,breakMod,null,5,U);
 record(3,'modifier_remove',enemy,'modifier_'+V);
 record(3.1,'modifier_remove',enemy,'modifier_'+P);
 record(3.1,'modifier_remove',other,'modifier_'+P);
 hit(3099,P,enemy);hit(3100,R,enemy);hit(3100,R,other);
 record(4,'modifier_add',actor,'modifier_'+V,null,2.75,V);
 record(5,'modifier_remove',actor,'modifier_'+V);
 record(7,'modifier_remove',ally,shared);hit(7000,C,ally);
 record(7.1,'modifier_remove',enemy,shared);record(7.1,'modifier_remove',enemy,breakMod);hit(7100,U,enemy);
 const links=[[1000,enemy,names.indexOf('modifier_'+V),actor,0,42,502,500,names.indexOf(V),3000,2750,700,15]];
 const data={id:'123',heroNames:heroes,teams:[2,2,3,3],events,duration:10,mapBuild:'dota_v7053',
  frames:[[0,0,heroes.map((_,i)=>row(i))],[180,6,heroes.map((_,i)=>row(i,i===0?5:15))]],
  battle:{version:1,names,links,hits,casts:[],regions:[],channels:[],moves:[],flights:[],globals:[],
   life:heroes.map(()=>[0,1]),paths:heroes.map(()=>[])}};
 const {at,run,index}=load(data);
 assert.equal(badge(at(1),enemy,'disrupt').remaining,'2.8');
 assert.equal(badge(at(1.1),enemy,'poison').count,1);
 assert.equal(badge(at(1.4),enemy,'poison').count,6);
 assert.equal(badge(at(1.4),other,'poison').count,2);
 assert.equal(badge(at(1.4),enemy,'poison').remaining,undefined);
 assert.ok(badge(at(2.11),enemy,'purge'));assert.ok(badge(at(2.11),enemy,'break'));
 assert.ok(badge(at(2.11),ally,'cleanse'));assert.ok(badge(at(2.11),enemy,'disrupt'));
 assert.match(run('seekTime=2.11;statusIcons(1)'),/邪恶净愈/);
 assert.doesNotMatch(run('statusIcons(1)'),/邪恶净化/);
 assert.match(run('statusIcons(2)'),/邪恶净化/);
 assert.equal(badge(at(3),enemy,'disrupt'),undefined);
 assert.equal(badge(at(3.12),enemy,'poison'),undefined);
 assert.equal(at(3.12).hits.filter(r=>r.key===R&&r.flash).length,2);
 assert.ok(!at(3.09).hits.some(r=>r.key===R));
 assert.ok(!at(3.12).hits.find(r=>r.key===P)?.flash);
 assert.ok(badge(at(4.1),actor,'disrupt'));assert.ok(!badge(at(5.1),actor,'disrupt'));
 assert.ok(badge(at(6.1,'rad'),ally,'cleanse'));assert.ok(!badge(at(6.1,'dire'),ally,'cleanse'));
 assert.equal(at(7.02).hits.find(r=>r.key===C)?.flash,true);
 assert.equal(at(7.02,'dire').hits.find(r=>r.key===C),undefined);
 assert.ok(at(7.12).hits.find(r=>r.key===U));
 index.p.overrides['state:modifier_'+P]=false;assert.ok(!badge(at(1.4),enemy,'poison'));
 delete index.p.overrides['state:modifier_'+P];
 index.p.overrides['skill:'+C]=false;assert.ok(!badge(at(4),ally,'cleanse'));assert.ok(!at(7.02).hits.some(r=>r.key===C));
 const legacy=structuredClone(data);
 legacy.events=legacy.events.map(e=>{if(e[5]===shared)e[9]=null;return e});
 const old=load(legacy);assert.ok(badge(old.at(2.3),ally,'cleanse'));assert.ok(badge(old.at(2.3),enemy,'purge'));
 console.log('PASS Shadow Demon: independent timers, stacks including six, heal, break, multi-target burst, fog and legacy state mapping');
}
test();
for(const file of process.argv.slice(2)){
 const d=JSON.parse(fs.readFileSync(file)),m=load(d),sdSlot=m.slot(sd);
 assert.ok(sdSlot>=0);const totals={};
 for(const k of [V,P,R,U,C])totals[k]=d.battle.casts.filter(c=>d.battle.names[c[1]]===k&&c[2]===sdSlot).length;
 const bursts=d.battle.hits.filter(r=>r[2]===sdSlot&&d.battle.names[r[1]]===P&&(r[12]&4096));
 const heals=d.battle.hits.filter(r=>r[2]===sdSlot&&d.battle.names[r[1]]===C);
 const states=m.run('statuses.flat().filter(v=>v.actor==="shadow_demon")');
 for(const s of states.filter(s=>s.kind===shared||s.kind==='modifier_shadow_demon_cleanse')){
  assert.equal(s.skill,s.benefit?C:U);
  assert.equal(d.teams[s.target]===d.teams[sdSlot],s.benefit);
 }
 const clock=(ms,key)=>m.at(ms/1000).hits.filter(h=>h.at===ms&&h.key===key);
 if(d.id==='9165034472'){
  assert.deepEqual([totals[V],totals[P],totals[R],totals[U],totals[C]],[36,147,29,16,17]);
  assert.equal(states.filter(s=>s.skill===C).length,17);
  assert.equal(heals.length,16);
  for(const [time,hero,amount] of [[100633,'dragon_knight',139],[704933,'invoker',79],[704933,'dragon_knight',43]]){
   assert.ok(bursts.some(r=>r[0]===time&&r[3]===m.slot(hero)&&r[9]===amount));
   assert.ok(clock(time,R).some(h=>h.target===m.slot(hero)));
  }
  assert.equal(clock(696333,R).length,0,'ordinary projectile killed Windrunner');
  assert.equal(clock(1761567,R).filter(h=>h.target===m.slot('invoker')).length,1,'burst and same-damage projectile');
  assert.equal(clock(1947833,C).length,0,'completed Cleanse without positive heal');
  for(const [t,h] of [[2653,'techies'],[2659,'dragon_knight']])assert.ok(badge(m.at(t),m.slot(h),'break'));
 }
 if(d.id==='9166909862'){
  assert.equal(badge(m.at(581.6),m.slot('phantom_lancer'),'poison')?.count,6);
  assert.ok(bursts.some(r=>r[0]===591567&&r[3]===m.slot('phantom_lancer')&&r[9]===427));
 }
 console.log(JSON.stringify({id:d.id,casts:totals,burst:bursts.length,heal:heals.length,cleanse:states.filter(s=>s.skill===C).length}));
}
