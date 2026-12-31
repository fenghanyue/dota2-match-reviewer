// node scripts/test-battle-storm-spirit.cjs [directory of fresh compact DEM exports [match ID...]]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const ball='storm_spirit_ball_lightning',vortex='storm_spirit_electric_vortex',
 pull='modifier_'+vortex+'_pull',remnant='storm_spirit_static_remnant',
 unit='npc_dota_stormspirit_remnant',overload='storm_spirit_overload',orchid='item_orchid';
const of=(rows,key)=>rows.filter(r=>r.key===key);
const moving=s=>of(s.moves,ball);
const pulled=s=>of(s.moves,vortex);
const mark=(s,j)=>s.badges.get(j)?.find(m=>m.detail==='storm-pull');
const immune=(s,j)=>s.badges.get(j)?.find(m=>m.detail==='storm-immune');
const xy=r=>Array.from(r);
function fixture(){
 const heroNames=['storm_spirit','sven','shadow_demon','windrunner'],teams=[2,3,3,3];
 const names=[ball,vortex,pull,remnant,unit,overload,orchid],n=k=>names.indexOf(k);
 const casts=[],moves=[],links=[],regions=[],hits=[],flights=[];
 function cast(at,k,x,flags=0,victim=-1){
  casts.push([at,n(k),0,victim,15,500,600+n(k),victim<0?0:500+victim,at/10,3,flags,victim<0?8:6,
   0,x,13000,at/10,victim<0?0:3,victim<0?0:12800,victim<0?0:13000,at]);
  return casts.length-1;
 }
 const strike=(at,k,victim)=>hits.push([at,n(k),0,victim,15,12800,13000,at/10,500+victim,50,0,0,512,-1]);
 function body(at,stop,id,h,x){
  regions.push([at,stop,id,h,x,13000,0,-1000,15,17,at,[at+20,x+18,13000,15],[],0,at,200+h,0,0,at,-1,0,0,at,stop,-1,n(unit)]);
 }
 function burst(at,id,h,x){
  regions.push([at,at,id,h,x,13000,300,0,15,2061,at,[],[],0,at,200+h,0,0,at,-1,0,300,at,at,-1,n(unit)]);
 }
 const placed=cast(100,remnant,10500);
 body(100,860,placed,800,10500);burst(860,placed,800,10740);strike(860,remnant,1);
 body(4000,16000,cast(4000,remnant,13300),802,13300); // an expiry with no impact
 const start=cast(1000,ball,11000);
 // A queued point beyond the actual stop is not an observed flight.
 casts[start][17]=28000;casts[start][18]=25000;
 moves.push([1000,2000,start,0,11000,13000,13000,13000,15]);
 body(1300,2100,start,801,11600);burst(2100,start,801,11600);
 strike(1770,ball,1);strike(1800,ball,2);
 cast(1750,orchid,12500);
 cast(1760,ball,12520); // extra ability log while the same flight is active
 const scepter=cast(1900,vortex,12800,2);
 regions.push([1900,1900,scepter,500,12800,13000,475,0,15,2061,1900,[],[],0,1900,0]);
 function control(victim,from,end,normal,id){
  links.push([from,victim,n(pull),0,0,victim+100,500+victim,500,n(vortex),end,normal,601,15,id]);
  moves.push([from,end,id,victim,13100,13000,12800,13000,15]);
 }
 control(1,1900,2300,2000,scepter);control(2,1930,3030,1100,scepter);
 const second=cast(2070,ball,13000);
 moves.push([2070,2220,second,0,13000,13000,13300,13000,15]);
 strike(2400,overload,1);cast(2420,overload,13300);cast(2440,overload,13300,4|256);cast(2460,overload,13300,4);
 flights.push([2510,2600,n(overload),-1,1,1,-1,0,501,102,13000,13000,1400,[-2511,13000,13000,90,100,0],15,1,0]);
 const single=cast(3300,vortex,13300,0,3);
 control(3,3300,4400,1100,single);
 const frame=(t,x,vision=15,vision2=15)=>[t/10,t/1000,[x,12900,13050,13150].map((u,j)=>
  [u,13000,150,150,t<2000?50:0,100,6,j===0?vision:j===2?vision2:15,[],[]])];
 const route=[-1,11000,13000,1000,0,0];
 for(let i=0;i<10;i++)route.push(100,200,0);
 route.push(70,0,0,150,300,0);
 return {id:'9533333333',duration:17,mapBuild:'dota_v7055',events:[],heroNames,teams,
  frames:[frame(0,11000),frame(1500,12000,13),frame(1710,12420),frame(1950,12900),
   frame(2050,13000,15,14),frame(2200,13260),frame(2260,13300,13),frame(2380,13300)],
  battle:{version:1,names,casts,moves,links,regions,hits,flights,life:teams.map(()=>[0,1]),paths:[route,[],[],[]],
   channels:[],globals:[],actions:[],shields:[]}};
}
// The owner of the ability stays Storm Spirit. The path belongs to the
// actual caster, whose team can be different on a stolen cast.
function checkTrail(teams,casts,move,side){
 const actor=casts[move.cast][2];
 assert.equal(move.actor,actor);
 assert.ok(teams[actor]===2||teams[actor]===3);
 const enemy=teams[actor]===2?'dire':'rad';
 if(side===enemy)assert.equal(move.trail.length,0);
}
function synthetic(){
 const stolen={actor:1,cast:0,trail:[[100,100]]};
 const validate=(m,side)=>checkTrail([3,2],[[0,0,1]],m,side);
 validate(stolen,'rad');
 validate({...stolen,trail:[]},'dire');
 assert.throws(()=>validate(stolen,'dire'),assert.AssertionError);
 assert.throws(()=>validate({...stolen,actor:0},'rad'),assert.AssertionError);
 const {at,index,run}=load(fixture()),p=index.p;
 for(const k of [ball,remnant,vortex,overload])assert.ok(run("BattleIndex.chosen(battle.p,'skill','"+k+"')"));
 assert.equal(at(.2).casts.length+at(.859).areas.length,0);
 assert.deepEqual(xy(at(.86).areas[0].point),[10740,13000]);assert.equal(at(.86).areas[0].radius,300);
 assert.equal(at(.86).hits.length,1);assert.equal(at(1.135).areas.length,0);
 assert.equal(at(4.1).areas.length+at(16).areas.length,0,'a remnant lifetime alone cannot explode');
 assert.equal(moving(at(.999)).length,0);assert.equal(moving(at(1))[0].ended,false);
 const mid=moving(at(1.55))[0];
 assert.deepEqual(xy(mid.dest),[12100,13000]);assert.ok(mid.trail.every(point=>point[0]<=12100));
 assert.equal(moving(at(1.55,'dire')).length,0);assert.equal(moving(at(1.8,'dire'))[0].trail.length,0);
 assert.ok(moving(at(1.55,'rad'))[0].trail.length>1);
 assert.equal(of(at(1.769).hits,ball).length,0);assert.equal(of(at(1.77).hits,ball).length,1);
 assert.equal(of(at(1.8).hits,ball).length,2);
 assert.equal(pulled(at(1.899)).length,0);assert.ok(!mark(at(1.929),2));
 const mixed=at(1.96);
 assert.equal(moving(mixed)[0].ended,false);assert.equal(pulled(mixed).length,2);
 assert.deepEqual(xy(of(mixed.casts,orchid)[0].point),[12500,13000]);
 assert.equal(of(mixed.casts,ball).length,0);
 assert.equal(mark(mixed,1).remaining,'1.9');assert.equal(mark(mixed,2).remaining,'1.1');
 assert.ok(!mark(mixed,3),'an unconfirmed passer-by must not be pulled');
 assert.equal(pulled(at(2.06,'rad')).length,1);assert.equal(pulled(at(2.27,'dire')).length,0);
 assert.ok(mark(at(2.27,'dire'),2),'own control remains visible without a hidden caster position');
 const stopped=moving(at(2))[0];assert.ok(stopped.ended);assert.deepEqual(xy(stopped.dest),[13000,13000]);
 const next=at(2.11);assert.equal(moving(next).length,1);
 assert.ok(moving(next)[0].trail.every(point=>point[0]>=13000));
 assert.equal(of(next.areas,remnant)[0].owner,801);
 assert.deepEqual(xy(of(next.areas,vortex)[0].point),[12800,13000]);
 assert.equal(of(next.areas,vortex)[0].radius,475);
 assert.equal(of(at(2.175).areas,vortex).length,0);
 assert.ok(!mark(at(2.3),1)&&mark(at(2.3),2));assert.equal(pulled(at(2.3)).length,1);
 assert.equal(moving(at(2.54)).length,0);
 assert.ok(!mark(at(3.03),2));assert.ok(mark(at(3.31),3));assert.equal(at(3.31).areas.length,0);
 assert.equal(of(at(2.56).casts,overload).length,1);assert.equal(at(2.56).hits.length+at(2.56).flights.length,0);
 assert.deepEqual(moving(at(1.96)),moving(mixed),'seek backwards restores the first flight');
 p.layers.states=false;assert.equal(at(1.96).badges.size,0);assert.equal(pulled(at(1.96)).length,0);
 p.layers.states=true;p.layers.flights=false;assert.equal(at(1.96).moves.length,0);
 p.layers.flights=true;p.layers.areas=false;assert.equal(at(2.11).areas.length,0);
 p.layers.areas=true;run("BattleIndex.select(battle.p,'skill','none')");
 p.overrides['skill:'+remnant]=true;
 assert.equal(at(2.11).areas.length,1);assert.equal(at(2.11).moves.length,0);
 p.overrides['skill:'+remnant]=false;p.overrides['skill:'+vortex]=true;
 assert.equal(pulled(at(1.96)).length,2);assert.equal(at(2.11).areas.length,1);
 run("BattleIndex.select(battle.p,'skill','all')");
 assert.equal(at(2.11).areas.length,2);assert.equal(of(at(2.56).flights,overload).length,1);
 p.skill=false;const hidden=at(1.96);
 assert.equal(hidden.moves.length+hidden.areas.length+hidden.hits.length+hidden.badges.size,0);
 const old=fixture();old.battle.moves=[];old.battle.links=[];old.battle.regions=old.battle.regions.filter(r=>r[9]&16);
 const legacy=load(old);assert.ok(!legacy.at(.86).areas.length);assert.equal(legacy.at(.86).hits.length,1);
 assert.equal(moving(legacy.at(1.5)).length,0);
 const ally=fixture();ally.teams[2]=ally.teams[0];
 ally.battle.hits.find(h=>ally.battle.names[h[1]]===overload)[2]=2;
 assert.equal(of(load(ally).at(2.56).hits,overload).length,0);
 const bkb=fixture(),b=bkb.battle;
 const buff=b.names.push('modifier_black_king_bar_immune','item_black_king_bar')-2;
 b.links.push([1500,1,buff,1,0,161,501,501,buff+1,2200,700,606,15]);
 const guarded=load(bkb);
 const controlled=guarded.at(2.13);
 assert.ok(immune(controlled,1)&&!mark(controlled,1)&&mark(controlled,2));
 assert.equal(immune(controlled,1).remaining,'1.8');
 assert.equal(pulled(controlled).length,1);
 const resumed=guarded.at(2.21);
 assert.ok(mark(resumed,1)&&!immune(resumed,1));
 assert.deepEqual(xy(pulled(resumed).find(m=>m.actor===1).origin),[12900,13000]);
 assert.ok(!mark(guarded.at(2.3),1));
 const long=fixture(),route=[-1,11000,13000,1000,0,0];
 for(let i=0;i<75;i++)route.push(100,200,0);
 long.battle.paths[0]=route;
 long.battle.moves=long.battle.moves.slice(0,1);
 long.battle.moves[0][1]=8500;long.battle.moves[0][6]=26000;
 const across=load(long),last=moving(across.at(8.45))[0];
 assert.ok(last.trail.length>1&&last.trail.every(([x])=>x>=25140&&x<=25900));
 assert.deepEqual(xy(moving(across.at(8.5))[0].dest),[26000,13000]);
 console.log('PASS Storm Spirit: native timing, partial flights, independent pulls, remnant evidence, visibility, filters, seek and legacy');
}
function audit(directory,id,counts){
 const d=JSON.parse(fs.readFileSync(path.join(directory,id+'.json'))),b=d.battle;
 assert.equal(String(d.id),id);
 const {at,index,run,slot}=load(d),hero=slot('storm_spirit');
 const native=(r,k)=>b.casts[r[2]][2]===hero&&b.names[b.casts[r[2]][1]]===k;
 const flights=b.moves.filter(m=>native(m,ball)),pulls=b.moves.filter(m=>native(m,vortex));
 const bursts=b.regions.filter(r=>(r[9]&8)&&b.names[r[25]]===unit&&(native(r,remnant)||native(r,ball)));
 assert.deepEqual([flights.length,pulls.length,bursts.length],counts);
 assert.equal(new Set(bursts.map(r=>r[3]+'/'+r[15])).size,bursts.length);
 const views=['all','rad','dire'];
 const times=new Set(),boundary=t=>{times.add(t-1);times.add(t)};
 for(const r of [...flights,...pulls]){
  assert.ok(r[1]>r[0]&&b.casts[r[2]][0]<=r[0]);
  assert.ok(b.links.some(l=>l[13]===r[2]&&l[0]===r[0]&&l[1]===r[3]&&l[9]===r[1]));
  boundary(r[0]);boundary(r[1]);
 }
 for(const r of bursts){
  const seen=s=>of(s.areas,remnant).some(z=>z.owner===r[3]);
  assert.ok(!seen(at((r[0]-1)/1000))&&seen(at(r[0]/1000))&&!seen(at((r[0]+275)/1000)));
  boundary(r[0]);boundary(r[0]+275);
 }
 for(const r of b.hits)if(r[2]===hero&&[ball,remnant].includes(b.names[r[1]])&&
    r[3]>=0&&r[9]>0&&!(r[12]&(32|128))){
  const seen=s=>of(s.hits,b.names[r[1]]).some(h=>h.actor===hero&&h.target===r[3]&&h.at===r[0]);
  assert.ok(!seen(at((r[0]-1)/1000))&&seen(at(r[0]/1000)));
  boundary(r[0]);
 }
 for(const time of times)for(const side of views){
  const scene=at(time/1000,side);
  for(const m of moving(scene)){
   assert.ok(index.hero(m.actor,time,side));
   checkTrail(d.teams,b.casts,m,side);
  }
  for(const m of pulled(scene)){
   assert.ok(mark(scene,m.actor)&&!immune(scene,m.actor));
   assert.ok(index.hero(m.actor,time,side)&&index.hero(hero,time,side));
  }
  assert.ok(!scene.areas.some(z=>z.actor===hero&&z.key===remnant&&z.unit));
  assert.ok(!scene.hits.some(h=>h.actor===hero&&h.key===overload));
 }
 if(id==='9166522313'){
  assert.equal(of(at(27.7).casts,remnant).length,0);
  const q=at(28.467),z=of(q.areas,remnant)[0];
  assert.equal(z.owner,2344694);assert.equal(z.radius,300);
  assert.deepEqual(xy(z.point).map(Math.round),[15878,15874]);
  assert.equal(of(q.hits,remnant)[0].target,slot('earthshaker'));
  const expired=b.regions.find(r=>r[3]===10782409);
  assert.equal(expired[1],1139067);
  assert.ok(!bursts.some(r=>r[3]===expired[3])&&!of(at(1139.067).areas,remnant).length);
  assert.deepEqual(xy(moving(at(407.567))[0].origin),[11123,21683]);
  assert.equal(of(at(407.7).hits,ball)[0].target,slot('techies'));
  const stop=moving(at(407.967))[0];
  assert.ok(stop.ended);assert.deepEqual(xy(stop.dest),[11628,21442]);
  // The raw order aimed at (20818,11693). Mana reached 0.5625 in the
  // removal packet, leaving roughly 591 units of the order untravelled.
  const dry=moving(at(760.467))[0];
  assert.ok(dry.ended);assert.deepEqual(xy(dry.dest),[20855,11103]);
  assert.equal(moving(at(760.787)).length,0);
  const single=at(610.767),earth=slot('earthshaker');
  assert.equal(mark(single,earth).remaining,'1.1');assert.equal(of(single.areas,vortex).length,0);
  assert.equal(pulled(at(611.2))[0].actor,earth);assert.ok(!mark(at(611.867),earth));
 }else if(id==='9166909862'){
  for(const t of [2261.667,2261.75])assert.equal(of(at(t).casts,overload).length,1);
  assert.equal(of(at(2261.666).casts,overload).length,0);
  for(const t of [2795.45,2797.14])assert.equal(of(at(t).flights,overload).length,0,'passive bounces in recommended mode');
  const allied=b.hits.filter(r=>r[2]!==hero&&b.names[r[1]]===overload&&!(r[12]&1));
  assert.equal(allied.length,9);
  for(const r of allied)assert.equal(of(at(r[0]/1000).hits,overload).length,0,'Shard-enhanced ally attacks');
  const s=at(2794.934);
  assert.equal(of(s.areas,vortex)[0].radius,535);
  for(const hero of ['sven','void_spirit','shadow_demon'])assert.equal(mark(s,slot(hero)).remaining,'2.2');
  assert.equal(pulled(s).length,3);assert.equal(pulled(at(2795.367)).length,2);
  assert.ok(mark(at(2795.366),slot('shadow_demon'))&&!mark(at(2795.367),slot('shadow_demon')));
  assert.equal(pulled(at(2797.133)).length,0);
  assert.equal(moving(at(903.904)).length,1);assert.equal(of(at(903.904).casts,ball).length,0);
  const next=moving(at(2549.65));
  assert.equal(next.length,1);assert.deepEqual(xy(next[0].origin),[23316,19627]);
  assert.ok(next[0].trail.every(([x])=>x>=23316));
  const shiva=of(at(2794.25).casts,'item_shivas_guard').find(r=>r.actor===hero);
  assert.ok(shiva.inFlight);assert.deepEqual(xy(shiva.point),[22569,20116]);
 }else{
  const shaman=slot('shadow_shaman'),wind=slot('windrunner'),clinkz=slot('clinkz');
  assert.deepEqual(xy(moving(at(3196.534))[0].origin),[9073,9732]);
  for(const [t,target] of [[3198.167,shaman],[3198.2,wind],[3198.3,clinkz]])
   assert.equal(of(at(t).hits,ball).at(-1).target,target);
  assert.equal(pulled(at(3198.399)).length,0);
  const mixed=at(3198.45),z=of(mixed.areas,vortex)[0];
  assert.deepEqual(xy(z.point).map(Math.round),[12163,12600]);assert.equal(z.radius,475);
  assert.ok(!moving(mixed)[0].ended&&moving(mixed)[0].trail.length>1);
  assert.deepEqual(xy(of(mixed.casts,vortex)[0].point),[12163,12600]);
  assert.ok(mark(mixed,shaman)&&immune(mixed,wind)&&immune(mixed,clinkz));
  assert.equal(pulled(mixed).length,1);
  assert.ok(!moving(at(3198.499))[0].ended&&moving(at(3198.5))[0].ended);
  assert.deepEqual(xy(moving(at(3198.5))[0].dest),[12388,12809]);
  assert.deepEqual(xy(of(at(3198.6).areas,vortex)[0].point),xy(z.point));
  const talent=of(at(3199.234).areas,remnant).find(r=>r.owner===821826);
  assert.equal(talent.cast,moving(mixed)[0].cast);
  assert.ok(immune(at(3199.533),wind)&&mark(at(3199.534),wind));
  assert.equal(pulled(at(3199.8)).length,2);assert.equal(pulled(at(3200.6)).length,0);
  assert.ok(!immune(at(3200.6),clinkz));
  assert.deepEqual(moving(at(3198.45)),moving(mixed));
  run("BattleIndex.select(battle.p,'skill','none')");
  index.p.overrides['skill:'+remnant]=true;
  assert.equal(of(at(3199.234).areas,remnant).find(r=>r.owner===821826).cast,talent.cast);
  assert.equal(moving(at(3198.45)).length+pulled(at(3198.45)).length,0);
 }
 console.log('PASS Storm Spirit DEM',id,'flights / pulls / bursts',...counts,'team-view boundary frames',times.size*views.length);
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  const counts={'9166522313':[76,15,108],'9166909862':[190,38,181],'9167099957':[193,39,235]};
  if(process.argv[2])for(const id of process.argv.length>3?process.argv.slice(3):Object.keys(counts)){
   assert.ok(Object.hasOwn(counts,id),'Unknown Storm Spirit sample '+id);
   audit(process.argv[2],id,counts[id]);
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
