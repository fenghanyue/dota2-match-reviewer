'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const source=require('../../../scripts/battle-tests/fixtures/linked.json');
const fixture=()=>structuredClone(source),rank=0;
const dispose='marci_grapple',rebound='marci_companion_run',guard='marci_bodyguard',unleash='marci_unleash',stun='modifier_stunned',silence='modifier_marci_unleash_pulse_silence';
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
 assert.equal(moves(at(.999),dispose).length,0);
 assert.deepEqual(Array.from(moves(at(1.21),dispose)[0].dest),[12600,13000]);
 assert.equal(areas(at(1.499),dispose).length,0);
 assert.deepEqual(Array.from(moves(at(1.5),dispose)[0].dest),[11600,13000]);
 assert.equal(areas(at(1.5),dispose)[0].radius,300);
 assert.equal(moves(at(1.21,'dire'),dispose).length,0);
 assert.deepEqual(moves(at(2.18),rebound).map(m=>m.arc),[2]);
 assert.deepEqual(moves(at(2.5),rebound).map(m=>m.arc),[2,3,4]);
 assert.equal(moves(at(2.5,'dire'),rebound).length,0);
 assert.equal(areas(at(2.729),rebound).length,0);
 assert.equal(areas(at(2.73),rebound)[0].radius,350);
 assert.equal(timers(at(2.97,'rad'),rebound).length,1);
 assert.equal(timers(at(3),rebound).find(m=>m.target===3).remaining,1430);
 assert.equal(timers(at(3.43),rebound).length,1);
 assert.equal(by(at(3.7),'casts',guard)[0].guardTarget,1);
 assert.equal(by(at(4.4),'casts',guard).length+timers(at(4.4),guard).length,0);
 assert.equal(timers(at(4.55),unleash,'怒拳破')[0].remaining,15450);
 assert.equal(timers(at(5.099),unleash,'沉默')[0].remaining,401);
 assert.equal(timers(at(5.1),unleash,'沉默')[0].remaining,1000);
 assert.equal(timers(at(5.2,'dire'),unleash).length,0);
 assert.ok([...at(5.2,'dire').skillTimers.values()].some(m=>m.label==='沉默'&&!m.key));
 assert.equal(areas(at(5.1),unleash).length,1);
 for(const [t,k,active] of [
  [1.5,dispose,s=>areas(s,dispose).length],[2.5,rebound,s=>moves(s,rebound).length],
  [3.7,guard,s=>by(s,'casts',guard).length],[5.15,unleash,s=>timers(s,unleash).length]
 ])switches(model,t,k,active);
 index.p.layers.flights=false;
 assert.equal(moves(at(2.5),rebound).length,0);
 index.p.layers.states=false;
 index.p.layers.areas=false;
 assert.equal(areas(at(5.1),unleash).length,0);
 const missing=fixture();
 missing.battle.moves.splice(3,1);missing.battle.flights[0][15]=2;
 missing.battle.moves[0][9]=197;
 missing.battle.regions[0][9]=2048;
 missing.battle.life[4]=[0,1,9600,0,9800,1];
 const reduced=load(missing);
 assert.equal(moves(reduced.at(1.4),dispose).length+areas(reduced.at(1.5),dispose).length,0);
 assert.ok(!moves(reduced.at(2.5),rebound).some(m=>m.arc===4));
}
function begin({d,m,b,key,cast,at,slot,count,immunity}){
 const who=i=>d.heroNames[cast(i)?.[2]],native=i=>key(i)?.startsWith(who(i)+'_')&&!(cast(i)[10]&33);
 function castRow(i,c,k){
  if(!native(i)||![dispose,rebound,guard,unleash].includes(k))return;
  count(k);
  if(k===guard&&c[3]>=0){
   const q=by(at((c[0]+80)/1000),'casts',k).find(q=>q.cast===i);
   if(q?.guardTarget!=null)assert.equal(q.guardTarget,c[3]);
  }
 }
 function move(r){
  const k=key(r[2]),stage=r[10];
  if(![dispose,rebound].includes(k)||!native(r[2]))return;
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
 function area(r){
  if(!native(r[2]))return;
  const k=key(r[2]),c=cast(r[2]);
  if([dispose,rebound,unleash].includes(k)&&r[9]&2048){
   assert.ok((r[9]&2062)===2062&&r[6]>0&&r[0]===r[1]&&r[3]===c[5]);
   const mark=areas(at(r[0]/1000),k).find(z=>z.cast===r[2]&&z.marciImpact&&z.phase===0);
   assert.equal(mark?.radius,r[6],d.id+' '+k+' '+r[0]);
   assert.deepEqual(Array.from(mark.point),r.slice(4,6));
   count(k+'_impact');
  }
 }
 function link(r,kind,k){
  if(!k?.startsWith(d.heroNames[r[3]]+'_')||r[1]<0)return;
  const label=kind===stun&&k===rebound?'眩晕':
   ({[silence]:'沉默',['modifier_'+unleash]:'怒拳破'})[kind];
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
  if(d.id==='9166522960'){
   assert.equal(moves(at(975.3),rebound).find(q=>q.arc===4).actor,slot('phantom_assassin'));
   assert.equal(areas(at(1263.92),rebound).length,0);
   assert.equal(areas(at(1335.566),rebound).length,0);
   assert.equal(areas(at(1335.567),rebound)[0].radius,350);
   assert.equal(timers(at(1335.65),rebound,'眩晕').length,2);
   assert.equal(timers(at(1336.4),unleash,'沉默').length,3);
   assert.equal(timers(at(1336.4),unleash,'沉默').find(q=>q.target===slot('omniknight')).remaining,933);
  }
 }
 return {castRow,move,area,link,examples};
}
module.exports={rank,synthetic,begin};
