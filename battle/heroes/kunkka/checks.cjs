'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs'),{fixture}=require('../../../scripts/battle-tests/records.cjs');
const x='kunkka_x_marks_the_spot',torrent='kunkka_torrent',ship='kunkka_ghostship',wave='kunkka_tidal_wave';
const by=(rows,key,actor)=>Array.from(rows).filter(r=>r.key===key&&(actor==null||r.actor===actor));
const area=(s,k,j)=>by(s.areas,k,j)[0],timer=(s,k,j)=>by(s.skillTimers.values(),k).find(r=>r.target===j);
const move=(s,k,j)=>by(s.moves,k,j)[0],hulls=(s,actor)=>by(s.flights,ship,actor);
function synthetic(){
 const d=fixture(['kunkka','axe','rubick'],[x,torrent,ship,wave,'modifier_'+x,'modifier_'+torrent,'modifier_knockback']);
 const b=d.battle;
 const cast=(t,i,j,target)=>b.casts.push([t,i,j,target,15,500+j,600+i,target<0?0:500+target,t,1,j===2?3:2,
  target<0?5:6,6,12000,13000,t,0,0,0,t])-1;
 const first=cast(1000,0,0,1),other=cast(1200,0,2,1),self=cast(3100,0,0,0);
 for(const [id,start,stop,j,target,mask] of [[first,1000,2050,0,1,15],[other,1200,2200,2,1,14],[self,3100,4000,0,0,15]]){
  b.regions.push([start,stop,id,500+target,12000,13000,0,6000,mask,11,start,[],[],0,start,10+id]);
  b.links.push([start,target,4,j,0,10+id,500+target,500+j,0,stop,6000,600,mask]);
 }
 b.moves.push([2050,2050,first,1,12345,13000,12000,13000,15,10+first,-1],
  [2200,2200,other,1,12345,13000,12000,13000,15,10+other,-1]);
 const water=cast(5000,1,0,-1);
 b.regions.push([5000,8000,water,910,12340,12450,325,-1,15,79,6600,[7200,12340,12450,14],[],0,5000,21]);
 for(const [j,end] of [[1,6800],[2,7900]])b.links.push([6600,j,5,0,0,30+j,500+j,500,1,end,1400,601,15]);
 const fleet=cast(9000,2,2,-1);
 for(const [serial,dist,speed] of [[10,2000,650],[11,1200,1400],[12,2000,1400],[13,1200,650]]){
  b.flights.push([9000,12067,2,2,-1,2,fleet,502,0,serial,12000,13000,speed,0,0,0,dist,0,0,0]);
  b.regions.push([12067,12067,fleet,serial,14000,13000,550,0,0,2062,12067,[],[],0,12067,0]);
 }
 const waterline=cast(13000,3,0,-1);
 b.flights.push([13000,15567,3,0,-1,2,waterline,500,0,91,11800,13000,700,0,0,0,1800,0,750,750]);
 b.links.push([13400,1,6,0,0,99,501,500,3,13700,1000,603,15]);
 b.moves.push([13400,13700,waterline,1,12010,13000,12200,13000,15]);
 b.links.push([13400,2,6,0,0,100,502,500,3,13700,1000,603,15]);
 b.moves.push([13400,13700,waterline,2,12010,13000,12010,13300,15]);
 const {at,index,run}=load(d);
 assert.equal(area(at(1.1,'rad'),x).target,1);
 assert.ok(!area(at(1.2,'rad'),x)&&!timer(at(1.2,'rad'),x,1));
 assert.equal(by(at(1.9).areas,x).length,2);
 assert.deepEqual(by(at(1.9,'rad').areas,x).map(r=>r.actor),[0]);
 assert.ok(move(at(2.051),x,1));
 assert.equal(by(at(2.25,'rad').moves,x).length,1,'a mark applied in fog stays private');
 assert.equal(by(at(2.25).moves,x).length,2);
 assert.ok(timer(at(3.2),x,0)&&!timer(at(4),x,0)&&!move(at(4),x,0));
 assert.ok(!area(at(6.599,'dire'),torrent)&&!by(at(5.1,'dire').casts,torrent).length);
 assert.equal(area(at(6.599,'rad'),torrent).remaining,1);
 assert.equal(area(at(6.6,'dire'),torrent).radius,325);
 assert.ok(!timer(at(6.8),torrent,1)&&timer(at(6.8),torrent,2));
 for(const t of [9.1,12.068,9.1]){
  assert.deepEqual(hulls(at(t)).map(f=>f.handle),t<12?[10]:[]);
  assert.equal(by(at(t).areas,ship).length,+(t>12));
  assert.equal(hulls(at(t,'rad')).length,0);
 }
 assert.ok(!timer(at(13.7),wave,1)&&!move(at(13.7),wave,2),'sideways displacement');
 assert.ok(timer(at(13.6),wave,1)&&!move(at(13.6),wave,1).ended);
 assert.ok(move(at(13.7),wave,1).ended&&!move(at(14.36),wave,1));
 assert.deepEqual(Array.from(at(13.6).flights[0].dest),[13600,13000]);
 assert.equal(at(13.6).flights[0].width,750);
 run("BattleIndex.select(battle.p,'skill','none')");
 assert.ok(!area(at(6.6),torrent)&&!hulls(at(10)).length&&!move(at(2.2),x,1));
 index.p.overrides['skill:'+ship]=true;
 assert.equal(hulls(at(10)).length,1);
 run("BattleIndex.select(battle.p,'skill','all')");
 assert.equal(hulls(at(10)).length,1);
 index.p.layers.flights=false;
 assert.ok(!hulls(at(10)).length&&!area(at(1.9),x).dest&&!move(at(13.5),wave,1));
 b.regions.find(r=>r[2]===water)[9]=1;
 const legacy=load(d);
 assert.ok(!area(legacy.at(6.61,'dire'),torrent));
}
module.exports={synthetic};

function mainGame(b,{at,index,run}){
 assert.equal(timer(at(205.8),x,7).remaining,3000);
 assert.ok(!area(at(208.8),x)&&!move(at(208.8),x,7),'Wyvern stayed on the mark');
 assert.deepEqual(Array.from(move(at(354.6),x,6).origin),[10615,21485]);
 assert.deepEqual(Array.from(move(at(354.6),x,6).dest),[10059,21471]);
 assert.equal(b.moves.find(r=>r[0]===354600)[10],-1);
 assert.ok(!move(at(354.6),x,6).manual&&move(at(523.567),x,6).manual);
 assert.equal(area(at(521.1),x).target,6);
 assert.ok(area(at(1907.07),x,3)&&!area(at(1907.07),x,9),'existing self-mark survives a stolen cast');
 assert.ok(!area(at(3972.3),x,3),'cast without a bound hero modifier');
 assert.equal(hulls(at(522.267)).length,1);
 for(const ms of [523566,523567,523566,523567]){
  assert.deepEqual(Array.from(index.hero(6,ms,'all')),ms===523566?[10375,21713]:[10206,21749]);
  assert.equal(!!move(at(ms/1000),x,6),ms===523567);
 }
 assert.ok(area(at(525.3),torrent).warning&&!timer(at(525.3),torrent,6));
 const stunned=(j,t)=>at(t).badges.get(j)?.some(m=>m.key==='modifier_stunned'&&m.skill===ship);
 assert.ok(stunned(6,525.3)&&stunned(8,1219.233)&&stunned(8,1221.733));
 const fleet=b.casts.findIndex(c=>c[0]===1216167&&b.names[c[1]]===ship);
 const rows=b.flights.filter(f=>f[6]===fleet);
 assert.equal(rows.length,62);
 assert.equal(rows.filter(f=>f[16]===1200).length,60);
 assert.deepEqual(rows.filter(f=>f[16]===2000).map(f=>f.slice(0,2)),[[1216200,1219267],[1218667,1221733]]);
 for(const t of [1216.2,1218.666,1218.667,1219.266,1219.267,1221.733,1222.008]){
  const s=at(t);
  assert.equal(hulls(s).length,t<1218.667?1:t<1219.267?2:t<1221.733?1:0);
  assert.equal(by(s.areas,ship).length,+(t===1219.267||t===1221.733));
  assert.ok(!by(s.hits,ship).length&&!by(s.casts,ship).length);
 }
 assert.equal(area(at(1585.8,'rad'),torrent,3).radius,250);
 assert.equal(area(at(1585.8,'dire'),torrent,9).radius,286);
 assert.ok(area(at(1585.8,'dire'),torrent,9).stolen);
 assert.ok(!area(at(1586.466,'dire'),torrent,3));
 assert.equal(area(at(1586.467,'dire'),torrent,3).warning,false);
 assert.equal(area(at(3484.55),torrent,3).radius,325);
 for(const j of [5,8]){
  assert.ok(!timer(at(1586.466),torrent,j));
  assert.equal(timer(at(1586.467),torrent,j).remaining,1400);
  assert.ok(timer(at(1587.899),torrent,j)&&!timer(at(1587.9),torrent,j));
 }
 assert.ok(!area(at(1587.933),torrent,3));
 assert.equal(timer(at(1826.833),x,0).remaining,6000);
 assert.deepEqual(Array.from(area(at(1829.8),x).point),[20204.6,16620.154]);
 assert.deepEqual(Array.from(move(at(1830.233),x,0).dest),[20205,16620]);
 for(const ms of [523567,1830233]){
  const r=b.moves.find(r=>r[0]===ms),button=b.casts[r[10]];
  assert.equal(b.names[button[1]],'kunkka_return');
  assert.equal(button[0],ms);assert.equal(button[5],b.casts[r[2]][5]);
 }
 assert.equal(hulls(at(3484.55),3).length,1);assert.equal(hulls(at(3484.55),9).length,2);
 assert.equal(hulls(at(3484.55,'dire')).length,2);assert.equal(hulls(at(3484.55,'rad')).length,1);
 assert.ok(hulls(at(3484.55),9).every(f=>f.stolen)&&!hulls(at(3484.55),3)[0].stolen);
 assert.equal(area(at(3484.834),ship,9).radius,606);
 assert.equal(area(at(3487.367),ship,9).radius,612);
 const front=by(at(3816.1).flights,wave)[0];
 assert.deepEqual(Array.from(front.origin),[13225.957,12273.464]);assert.equal(front.width,825);
 assert.ok(!move(at(3816.299),wave,6)&&timer(at(3816.3),wave,6)&&!timer(at(3817.3),wave,6));
 assert.deepEqual(Array.from(move(at(3816.8),wave,6).dest),Array.from(index.hero(6,3816800,'all')));
 const push=move(at(3817.3),wave,6);
 assert.deepEqual(Array.from(push.origin),[13880,12596]);assert.deepEqual(Array.from(push.dest),[14436,12821]);
 assert.ok(!move(at(3978.6),wave,6)&&!timer(at(3978.6),wave,6),'disarm without displacement');
 assert.ok(move(at(4618.9),wave,9)&&!move(at(4618.9),wave,7));
 assert.ok(move(at(4619.034),wave,7)&&move(at(4619.034),wave,9));
 assert.ok(!move(at(4619.1,'rad'),wave,9),'knockback began out of sight');
 assert.ok(!timer(at(4619.9),wave,9)&&timer(at(4619.9),wave,7));
 for(const mode of ['all','none']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+ship]=true;
  assert.equal(hulls(at(1218.9)).length,2);assert.equal(hulls(at(3484.55)).length,3);
  assert.ok(!area(at(1585.8,'dire'),torrent,3));
 }
}
function real(dir,legacy){
 const ids=[9166249957,9167699957,9167099957,9165679289,9167069905,9168299909,9168919860,9169129975,9169799829];
 const read=(dir,id)=>JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
 const totals={};
 let games=0;
 for(const id of ids){
  if(games>=2&&!fs.existsSync(path.join(dir,id+'.json')))continue;
  const d=read(dir,id),b=d.battle,name=r=>b.names[b.casts[r[2]]?.[1]],{at,index,run}=load(d);
  assert.ok(index.enhanced&&d.heroNames.includes('kunkka'));
  for(const c of b.casts){
   const k=b.names[c[1]];
   if(d.heroNames[c[2]]==='kunkka'&&k.startsWith('kunkka_'))totals[k]=(totals[k]||0)+1;
  }
  const raw=b.flights.filter(r=>b.names[r[2]]===ship),boats=raw.filter(r=>r[16]===2000);
  const impacts=b.regions.filter(r=>name(r)===ship&&r[9]&2048);
  for(const r of impacts){
   const body=boats.find(f=>r[2]===f[6]&&f[9]===r[3]&&r[0]===f[1]);
   assert.ok(body&&body[7]===b.casts[r[2]][5]);
   assert.equal(by(at(r[0]/1000).areas,ship).filter(z=>z.owner===r[3]).length,1);
  }
  for(const t of new Set(raw.filter(f=>f[16]===1200).map(f=>f[0]))){
   const s=at(t/1000);
   assert.ok(!by(s.hits,ship).length&&hulls(s).every(f=>boats.some(r=>r[9]===f.handle&&r[0]<=t&&t<r[1])));
  }
  for(const r of b.regions.filter(r=>name(r)===torrent&&r[9]&64)){
   const c=b.casts[r[2]],side=d.teams[c[2]]===2?'dire':'rad';
   assert.ok(!at((r[10]-1)/1000,side).areas.some(z=>z.key===torrent&&z.cast===r[2]));
  }
  if(id===ids[0])mainGame(b,{at,index,run});
  if(id===ids[1]){
   assert.equal(area(at(481),x,5).target,2);
   assert.equal(area(at(927),torrent,5).radius,272);
   assert.equal(hulls(at(1139.6),5).length,1);
   assert.equal(area(at(1142.667),ship,5).radius,480);
   assert.deepEqual(Array.from(move(at(3035.667),x,2).dest),[9802,9894]);
  }
  if(id===9167099957){assert.equal(boats.length,35);assert.equal(raw.length-boats.length,900)}
  console.log(id,'native hulls / impacts / suppressed cannonballs',boats.length,impacts.length,raw.length-boats.length);
  games++;
 }
 console.log('Kunkka casts',games,'games',totals);
 if(legacy){
  const {at}=load(read(legacy,ids[0]));
  assert.equal(hulls(at(1218.93)).length,2);assert.ok(!area(at(1219.3),ship));
  assert.ok(!area(at(1585.8,'dire'),torrent,3));
  console.log('Kunkka legacy export passed');
 }
}

function runFromCli(){
 synthetic();if(process.argv[2])real(process.argv[2],process.argv[3])
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
