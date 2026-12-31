'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const source=require('../../../scripts/battle-tests/fixtures/linked.json');
const fixture=()=>structuredClone(source),rank=2;
const malefice='enigma_malefice',pulse='enigma_midnight_pulse',hole='enigma_black_hole',stun='modifier_stunned';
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
 assert.equal(timers(at(11.1),malefice).length,2);
 assert.equal(timers(at(11.3),malefice,'眩晕').length,0);
 assert.equal(timers(at(13),malefice,'眩晕').length,1);
 assert.deepEqual(timers(at(15.1),malefice).map(m=>m.label),['眩晕']);
 assert.equal(timers(at(15.3),malefice).length,0);
 assert.equal(areas(at(16.3),pulse)[0].remaining,8000);
 assert.equal(areas(at(16.3),hole)[0].pullRadius,1000);
 assert.equal(areas(at(18.5),hole).length,0);
 assert.ok(by(at(18.5),'channels',hole)[0].interrupted);
 assert.equal(areas(at(20.3),hole)[0].pullRadius,undefined);
 assert.equal(by(at(24),'channels',hole).length,0);
 assert.equal(areas(at(24.3),pulse).length,0);
 assert.equal(by(at(26.1),'casts',hole)[0].interrupted,undefined);
 for(const [t,k,active] of [
  [11.1,malefice,s=>timers(s,malefice).length],
  [16.3,pulse,s=>areas(s,pulse).length],[16.3,hole,s=>areas(s,hole).length]
 ])switches(model,t,k,active);
 index.p.layers.flights=false;
 index.p.layers.states=false;
 assert.equal(timers(at(11.1),malefice).length,0);
 index.p.layers.areas=false;
 assert.equal(areas(at(16.3),hole).length,0);
 const partial=fixture(),b=partial.battle;
 const immune=b.names.push('modifier_black_king_bar_immune')-1,item=b.names.push('item_black_king_bar')-1;
 b.links.push([5700,3,immune,3,0,501,104,104,item,6300,600,409,15]);
 b.links=b.links.filter(r=>r[0]!==13000);
 partial.events.push([390,13,'modifier_add','enigma','lion',stun,1,.3,null,malefice,15,null,1],
  [399,13.3,'modifier_remove','enigma','lion',stun,0,.3,null,malefice,15,null,1]);
 const mix=load(partial);
 assert.equal(timers(mix.at(13.1),malefice,'眩晕').length,1);
 assert.equal(timers(mix.at(13.3),malefice,'眩晕').length,0);
}
function begin({d,m,b,key,cast,at,count,immunity}){
 const who=i=>d.heroNames[cast(i)?.[2]],native=i=>key(i)?.startsWith(who(i)+'_')&&!(cast(i)[10]&33);
 function castRow(i,c,k){
  if(!native(i)||![malefice,pulse,hole].includes(k))return;
  count(k);
 }
 function area(r){
  if(!native(r[2]))return;
  const k=key(r[2]),c=cast(r[2]);
  if(k===pulse||k===hole){
   const mid=Math.floor((Math.max(r[0],r[14],c[0])+r[1])/2);
   const area=t=>areas(at(t/1000),k).find(z=>z.cast===r[2]);
   const z=area(mid);
   assert.ok(z&&z.radius===r[6]&&r[6]>0,d.id+' '+k+' area '+mid);
   assert.ok(!area(r[1]));
   if(k===pulse)assert.equal(z.remaining,r[0]+r[7]-mid);
   if(k===hole){
    assert.equal(z.pullRadius,c[10]&2?1000:undefined);
    if(c[10]&2)count('scepter');
   }
   count(k+'_areas');
  }
 }
 function link(r,kind,k){
  if(!k?.startsWith(d.heroNames[r[3]]+'_')||r[1]<0)return;
  const label=kind===stun&&k===malefice?'眩晕':kind==='modifier_'+malefice?'憎恶':null;
  if(!label)return;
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
 function examples(){
  if(d.id==='9167099938'){
   const s=at(1969.55);
   assert.ok(by(s,'casts',hole).some(q=>q.interrupted));
   assert.equal(areas(s,hole).length+by(s,'channels',hole).length,0);
  }
  if(d.id==='9166749868'){
   for(const t of [3.01,5.04,7.04])assert.equal(timers(at(t),malefice,'眩晕').length,1);
   for(const t of [3.31,5.34,7.34])assert.equal(timers(at(t),malefice,'眩晕').length,0);
   assert.equal(timers(at(7.04),malefice,'憎恶').length,0);
   const countAt=t=>at(t).cards.find(q=>q.key===hole)?.count;
   assert.equal(countAt(1294.4),2);assert.equal(countAt(1296.43),3);
   assert.equal(countAt(1296.533),undefined);
  }
  if(d.id==='9168709901'){
   assert.equal(at(2789.9).cards.find(q=>q.key===hole).count,4);
   assert.equal(timers(at(2789.9),hole,'牵引').length,0);
   assert.equal(at(3079.15).cards.find(q=>q.key===hole).count,1);
   assert.equal(timers(at(3079.15),hole,'牵引').length,3);
  }
 }
 return {castRow,area,link,examples};
}
module.exports={rank,synthetic,begin};
