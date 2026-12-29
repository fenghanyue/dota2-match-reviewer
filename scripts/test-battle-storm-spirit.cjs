// node scripts/test-battle-storm-spirit.cjs [directory of fresh compact DEM exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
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
 flights.push([2510,2600,n(overload),0,1,1,-1,0,501,102,13000,13000,1400,[-2511,13000,13000,90,100,0],15,1,0]);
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
function synthetic(){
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
synthetic();
