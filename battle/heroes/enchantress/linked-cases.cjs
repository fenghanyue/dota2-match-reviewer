'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const source=require('../../../scripts/battle-tests/fixtures/linked.json');
const fixture=()=>structuredClone(source),rank=1;
const enchant='enchantress_enchant',hop='enchantress_bunny_hop',friends='enchantress_little_friends',impetus='enchantress_impetus',root='modifier_rooted_undispellable',swarm='modifier_enchantress_little_friends_aura';
const by=(s,field,k)=>Array.from(s[field].values()).filter(r=>r.key===k);
const moves=(s,k)=>by(s,'moves',k),areas=(s,k)=>by(s,'areas',k);
const timers=(s,k,label)=>by(s,'skillTimers',k).filter(m=>!label||m.label===label);
function switches({at,index,run},t,key,check){
 for(const mode of ['default','all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  const option='skill:'+key;
  if(mode==='none')index.p.overrides[option]=true;
  assert.ok(check(at(t)),key+' missing in '+mode+' at '+t);
  index.p.overrides[option]=false;
  assert.ok(!check(at(t)),key+' still visible in '+mode);
 }
 run("BattleIndex.select(battle.p,'skill','default')");
}
function synthetic(){
 const data=fixture(),model=load(data),{at,index}=model;
 assert.equal(timers(at(6.85),enchant).length,0);
 assert.equal(by(at(7.2),'casts',enchant).length,0);
 assert.equal(timers(at(9.999),friends).length,2);
 assert.deepEqual(timers(at(10),friends).map(m=>m.label),['围攻']);
 assert.equal(timers(at(13.5),friends).length,0);
 assert.equal(by(at(8.6),'hits',hop).length,0);
 assert.deepEqual(by(at(8.901),'hits',hop).map(m=>m.target),[3]);
 for(const [t,k,active] of [
  [6.1,enchant,s=>timers(s,enchant).length],[8.2,hop,s=>moves(s,hop).length],[8.901,hop,s=>by(s,'hits',hop).length],
  [10.2,friends,s=>timers(s,friends).length]
 ])switches(model,t,k,active);
 index.p.layers.flights=false;
 assert.equal(by(at(8.901),'hits',hop).length,0);
 const missing=fixture();
 missing.battle.moves.splice(3,1);missing.battle.flights[0][15]=2;
 missing.battle.moves[0][9]=197;
 missing.battle.regions[0][9]=2048;
 missing.battle.life[4]=[0,1,9600,0,9800,1];
 const reduced=load(missing);
 assert.equal(by(reduced.at(8.9),'hits',hop).length,0);
 assert.equal(timers(reduced.at(10.2),friends).length,0);
 const partial=fixture(),b=partial.battle;
 const immune=b.names.push('modifier_black_king_bar_immune')-1,item=b.names.push('item_black_king_bar')-1;
 b.links.push([5700,3,immune,3,0,501,104,104,item,6300,600,409,15]);
 b.links=b.links.filter(r=>r[0]!==13000);
 partial.events.push([390,13,'modifier_add','enigma','lion','modifier_stunned',1,.3,null,'enigma_malefice',15,null,1],
  [399,13.3,'modifier_remove','enigma','lion','modifier_stunned',0,.3,null,'enigma_malefice',15,null,1]);
 const mix=load(partial);
 assert.equal(timers(mix.at(6.299),enchant).length,0);
 assert.equal(timers(mix.at(6.3),enchant)[0].remaining,4200);
 assert.equal(timers(mix.at(6.85),enchant).length,0);
}
function begin({d,m,b,key,cast,at,slot,count,immunity}){
 const who=i=>d.heroNames[cast(i)?.[2]],native=i=>key(i)?.startsWith(who(i)+'_')&&!(cast(i)[10]&33);
 function castRow(i,c,k){
  if(!native(i)||![enchant,hop,friends].includes(k))return;
  count(k);
  if(k===enchant&&c[3]===-1){
   const q=by(at((c[0]+80)/1000),'casts',k).find(q=>q.cast===i);
   assert.ok(!q,'neutral Enchant leaked into recommended mode');
  }
 }
 function move(r){
  const k=key(r[2]),stage=r[10];
  if(k!==hop||!native(r[2]))return;
  const c=cast(r[2]),t=Math.floor((r[0]+r[1])/2);
  assert.ok(r[0]>=c[0]&&r[1]>r[0]&&r[11]>0);
  if(stage===1||stage===4){
   assert.equal(r[3],c[3]);if(c[7]>0)assert.equal(r[9],c[7]);
  }else{
   assert.equal(r[3],c[2]);assert.equal(r[9],c[5]);
  }
  const leg=t=>moves(at(t/1000),k).find(q=>q.cast===r[2]&&q.arc===stage);
  const live=leg(t),end=leg(r[1]);
  if(r[3]>=0){
   const current=m.index.hero(r[3],t,'all');
   if(current)assert.deepEqual(Array.from(live?.dest||[]),Array.from(current),d.id+' '+t+' motion');
  }else assert.ok(live,'missing unit motion '+d.id+' '+t);
  assert.ok(end?.ended,d.id+' '+r[1]+' endpoint');
  assert.deepEqual(Array.from(end.dest),r.slice(6,8));
  assert.ok(!leg(r[0]-1),'early move');
  count(['','throw','approach','bounce','passenger','hop'][stage]);
  if(stage===4&&r[3]>=0)count('allyHero');
 }
 function link(r,kind,k){
  if(!k?.startsWith(d.heroNames[r[3]]+'_')||r[1]<0)return;
  const label=({[swarm]:'围攻',[root]:'缠绕',modifier_enchantress_enchant_slow:'减速'})[kind];
  if(!label||kind===root&&k!==friends)return;
  count(k+'_'+label);
  const t=r[0],target=r[1];
  if(r[9]===t||!m.index.hero(target,t,'all'))return;
  const row=timers(at(t/1000),k,label).find(q=>q.target===target);
  if(label!=='怒拳破'&&immunity[target].some(([a,b])=>a<=t&&t<b)){
   assert.ok(!row,d.id+' '+t+' ignored debuff immunity for '+label);
   count('immuneAtStart');
   return;
  }
  assert.ok(row&&row.from===t&&row.remaining===r[10],d.id+' '+t+' '+k+' '+label);
 }
 function hit(r){
  if(b.names[r[1]]===impetus&&key(r[13])===hop){
   const f=b.flights.find(f=>f[6]===r[13]&&f[8]===r[8]&&f[1]===r[0]&&f[15]===4);
   assert.ok(f&&r[9]>0&&f[4]===r[3]&&f[7]===cast(r[13])[5]);
   assert.ok(by(at(r[0]/1000),'hits',hop).some(q=>q.target===r[3]&&q.amount===r[9]));
   count('hopHits');
  }
 }
 function examples(){
  if(d.id==='9166159915'){
   // Tusk's BKB expires 300 ms after Enchant lands. Resume the
   // partially elapsed slow, then remove it on the actual early end.
   const slow=t=>timers(at(t),enchant).find(q=>q.target===slot('tusk'));
   assert.equal(slow(2883.733),undefined);
   assert.equal(slow(2883.734).remaining,4700);
   assert.equal(slow(2885.767),undefined);
  }
  if(d.id==='9166189874'){
   assert.equal(timers(at(984.899),friends,'缠绕').length,1);
   assert.deepEqual(timers(at(984.9),friends).map(q=>q.label),['围攻']);
   assert.equal(timers(at(988.4),friends).length,0);
  }
  if(d.id==='9167699894'){
   assert.deepEqual(by(at(1658.88),'hits',hop).map(q=>q.target),[slot('tiny')]);
   assert.equal(by(at(1705.81),'hits',hop).length,0);
   assert.deepEqual(by(at(1706.63),'hits',hop).map(q=>q.target).sort(),[slot('tiny'),slot('lich')].sort());
   assert.equal(by(at(1721.47),'hits',hop).length,0);
   assert.deepEqual(by(at(2480.1),'hits',hop).map(q=>q.target),[slot('void_spirit')]);
  }
 }
 return {castRow,move,link,hit,examples};
}
module.exports={rank,synthetic,begin};
