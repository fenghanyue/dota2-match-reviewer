// node scripts/test-battle-vengeful-spirit.cjs /path/to/fresh-exports
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2];assert.ok(dir,'provide fresh exports from the raw Valve demos');
const prefix='vengefulspirit_',missile=prefix+'magic_missile',wave=prefix+'wave_of_terror',
 swap=prefix+'nether_swap',shade=prefix+'command_aura';
const distances=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const summary=[];
for(const id of ['9166159915','9167069905']){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')),b=d.battle,
  {index,at,slot}=load(d),hero=slot('vengefulspirit'),own=d.teams[hero]===2?'rad':'dire',
  enemy=own==='dire'?'rad':'dire',name=i=>b.names[i],spell=i=>name(b.casts[i]?.[1]),point=(ms,side='all')=>at(ms/1000,side);
 const bolts=b.flights.filter(r=>name(r[2])===missile),waves=b.flights.filter(r=>name(r[2])===wave);
 const volley=(ms,side)=>point(ms,side).flights.filter(r=>r.key===missile);
 const moves=(ms,side)=>point(ms,side).moves.filter(r=>r.key===swap);
 const stuns=b.links.filter(r=>name(r[8])===missile),stun=(ms,j,side)=>
  (point(ms,side).badges.get(j)||[]).filter(m=>m.detail==='venge-stun');
 const castsOf=k=>b.casts.flatMap((c,i)=>name(c[1])===k?[i]:[]);
 const pairs=castsOf(swap).map(cid=>b.moves.filter(r=>r[2]===cid));
 const bounces=bolts.filter(r=>r[7]!==b.casts[r[6]]?.[5]);
 const shades=(b.replicas||[]).filter(r=>name(r[7])===shade);
 const copies=(ms,side)=>point(ms,side).replicas.filter(r=>r.model===hero);
 assert.ok(bolts.every(r=>spell(r[6])===missile));
 assert.ok(waves.every(r=>spell(r[6])===wave&&r[5]===2&&r[7]===b.casts[r[6]][5]));
 assert.equal(waves.length,castsOf(wave).length);
 for(const bolt of bounces){
  const [main]=bolts.filter(r=>r[6]===bolt[6]&&r[8]===bolt[7]);
  assert.ok(main&&main[1]===bolt[0]&&main[7]===b.casts[bolt[6]][5]);
  assert.notEqual(main[8],bolt[8]);
 }
 for(const [a,q,...other] of pairs){
  assert.ok(a&&q&&other.length===0);
  assert.equal(a[0],q[0]);assert.equal(a[8],q[8]);assert.notEqual(a[9],q[9]);
  assert.ok(distances(a.slice(4,6),q.slice(6,8))<=72);
  assert.ok(distances(q.slice(4,6),a.slice(6,8))<=72);
  const m=(ms,side)=>moves(ms,side).filter(r=>r.cast===a[2]);
  assert.equal(m(a[0]-1).length,0);
  assert.equal(m(a[0]).length,2);
  assert.equal(m(a[0]+650).length,0);
  const first=JSON.stringify(m(a[0]+250));
  assert.equal(first,JSON.stringify(m(a[0]+250)),'seek after cue end is deterministic');
  for(const side of ['rad','dire']){
   const visible=side==='rad'?1:2,known=side==='rad'?4:8;
   const expected=visible|known;
   const result=m(a[0],side);
   assert.ok(result.length===0||result.length===2);
   if((a[8]&expected)!==expected)assert.equal(result.length,0);
  }
 }
 assert.ok(shades.every(r=>r[2]===hero&&r[3]===hero&&r[5]!==r[8]&&r[1]>r[0]&&r[10].length>=4));
 for(const c of [...castsOf(missile),...castsOf(wave),...castsOf(swap)].map(i=>b.casts[i]).filter(c=>c[2]===-1))
  assert.ok(shades.some(r=>r[0]<=c[0]&&c[0]<r[1]&&r[5]===c[5]&&c[24]===hero));
 if(id==='9166159915'){
  assert.deepEqual([bolts.length,bounces.length,waves.length,pairs.length,stuns.length,shades.length],[47,10,50,13,34,0]);
  const enchantress=slot('enchantress'),lich=slot('lich');
  const bounced=bounces.find(r=>r[0]===1720333);assert.ok(bounced);
  assert.equal(bounced[4],lich);
  assert.ok(volley(1720450).some(r=>r.cast===bounced[6]&&r.target===lich));
  assert.equal(stun(1720366,enchantress).length,0);
  assert.equal(stun(1720367,enchantress).length,1);
  assert.equal(stun(1720666,lich).length,0);
  assert.equal(stun(1720667,lich).length,1);
  assert.equal(stun(1722199,enchantress).length,1);
  assert.equal(stun(1722200,enchantress).length,0);
  assert.equal(stun(1722466,lich).length,1);
  assert.equal(stun(1722467,lich).length,0);
  const hidden=stun(1722200,lich,enemy);
  assert.equal(hidden[0]?.skill,null,'visible stunned target does not identify a hidden missile source');
  index.p.layers.states=false;assert.equal(stun(1720800,enchantress).length,0);index.p.layers.states=true;
  index.p.overrides['skill:'+missile]=false;
  assert.equal(volley(1720450).length,0);assert.equal(stun(1720800,enchantress).length,0);
  delete index.p.overrides['skill:'+missile];
 }else{
  assert.deepEqual([bolts.length,bounces.length,waves.length,pairs.length,stuns.length,shades.length],[74,7,115,30,63,7]);
  const c=shades.find(r=>r[0]===1817333);
  assert.ok(c);
  assert.equal(copies(c[0]-1).length,0);
  const first=copies(c[0]).find(r=>r.handle===c[5]);
  assert.ok(first&&first.hp>0&&first.hp<=100&&!index.alive(hero,c[0]));
  assert.ok(copies(c[1]-1).some(r=>r.handle===c[5]));
  assert.ok(!copies(c[1]).some(r=>r.handle===c[5]));
  const s=point(1835150);
  const shadowWave=s.flights.find(r=>r.key===wave);
  assert.ok(shadowWave);
  assert.equal(b.casts[shadowWave.cast][5],c[5]);
  assert.ok(point(1835150,own).flights.some(r=>r.cast===shadowWave.cast));
  assert.ok(!point(1835150,enemy).flights.some(r=>r.cast===shadowWave.cast));
  const arriving=moves(1836000);
  assert.equal(arriving.length,2);assert.equal(arriving[0].actor,-1);
  assert.equal(arriving[1].actor,slot('ember_spirit'));
  assert.deepEqual(Array.from(arriving[0].origin),[19611,19193]);
  assert.deepEqual(Array.from(arriving[0].dest),[18551,18767]);
  assert.equal(moves(1836000,own).length,2);
  assert.equal(moves(1836000,enemy).length,0);
  assert.ok(copies(1836000,own).some(r=>r.handle===c[5]&&r.hp===21));
  assert.ok(copies(1837000,enemy).every(r=>r.anonymous&&!('handle' in r)&&!('key' in r)));
  index.p.overrides['skill:'+swap]=false;assert.equal(moves(1836000).length,0);delete index.p.overrides['skill:'+swap];
  index.p.overrides['skill:'+wave]=false;assert.equal(point(1835150).flights.filter(r=>r.key===wave).length,0);
 }
 summary.push({id,missiles:castsOf(missile).length,stuns:stuns.length,bounces:bounces.length,waves:waves.length,swaps:pairs.length,shades:shades.length});
}
console.log('Vengeful Spirit raw replay assertions passed',summary);
