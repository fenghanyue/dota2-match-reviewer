// node scripts/test-battle-tusk.cjs [current exports] [pre-Tusk exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const snow='tusk_snowball',roll='modifier_'+snow+'_movement',rider=roll+'_friendly',target='modifier_'+snow+'_target',
 ice='tusk_ice_shards',kick='tusk_walrus_kick',punch='tusk_walrus_punch',buddies='tusk_drinking_buddies',
 pull='modifier_'+buddies+'_pull',air=k=>'modifier_'+k+'_air_time',stun='modifier_stunned';
const by=(s,k)=>s.filter(x=>x.key===k);
const timer=(s,k,j)=>Array.from(s.skillTimers.values()).find(x=>x.key===k&&x.target===j);
const seats=s=>Array.from(s.snowballs[0]?.passengers||[],m=>m.handle);
function copiedUnitTarget() {
  const {fixture} = require('../../../scripts/battle-tests/records.cjs');
  const {project} = require('./tracks.cjs');
  // Rubick is the only caster. The Snowball owner is absent from the roster.
  const data = fixture(['rubick', 'axe'], [snow, 'tusk_launch_snowball', roll, target]);
  const b = data.battle;
  b.paths[0] = [-1, 12000, 13000, 1200, 0, 0, 500, 100, 50];
  b.casts.push(
    [1000, 0, 0, -1, 15, 101, 200, 333, 30, 2, 0, 6, 14, 12000, 13000, 30, 3, 12100, 13050, 1000],
    [1200, 1, 0, -1, 15, 101, 201, 0, 36, 2, 0, 8, 14, 12000, 13000, 36, 0, 0, 0, 1200]
  );
  b.links.push(
    [1000, 0, 2, 0, 16777215, 1100, 101, 101, 0, 1720, 6000, 200, 5, 1200],
    [1000, -1, 3, 0, 16777215, 1101, 333, 101, 0, 1720, 6000, 200, 5, 0]
  );
  const packet = [1200, 1800, 0, 0, -1, 1, 0, 101, 333, 500, 12000, 13000, 600,
    [-1201, 12000, 13000, 500, 100, 50], 5, 1, 200];
  b.flights.push(packet);
  data.creeps = {version: 1, names: ['npc_dota_creep_badguys_melee'],
    tracks: [[333, 0, 0, 3, 1700, 0, 12100, 13050, 100]]};
  data.events.push(
    [31, 1.033, 'modifier_add', 'rubick', 'rubick', roll, 1, 6, true, snow, 5, true],
    [51, 1.687, 'modifier_remove', 'rubick', 'rubick', roll, 1, 6, true, snow, 5, true]
  );
  const model = load(data), api = model.run('BattleIndex');
  for (const group of ['skill', 'item']) api.select(model.index.p, group, 'all');
  model.index.p.layers.attacks = true;
  const scene = model.at(1.5);
  const found = project(data, model, packet, 1500, scene);
  assert.deepEqual(found, {incoming: {key: snow, from: 1200, handle: 500, cast: 0, targetHandle: 333}});
  assert.equal(scene.snowballs[0].actor, 0);
  assert.deepEqual(seats(scene), [101]);
  assert.equal(scene.snowballs[0].remaining, 2700);
  assert.equal(model.at(1.032).snowballs.length, 0);
  assert.equal(model.at(1.033).snowballs.length, 1);
  assert.equal(model.at(1.686, 'rad').snowballs.length, 1);
  assert.equal(model.at(1.687, 'rad').snowballs.length, 0);
  assert.equal(model.at(1.5, 'dire').snowballs.length, 0);
  assert.deepEqual(seats(model.at(1.5)), [101]);
  assert.throws(() => project(data, model, packet, 1499, scene), assert.AssertionError);
  const wrong = packet.slice();
  wrong[8] = 334;
  assert.throws(() => project(data, model, wrong, 1500, scene), /unit target and pursuit must agree/);
}

function synthetic(){
 copiedUnitTarget();
 const names=[snow,roll,rider,target,ice,kick,punch,buddies,pull,air(kick),air(punch),stun],id=k=>names.indexOf(k);
 const cast=(t,k,j,h)=>[t,id(k),0,j,15,101,id(k)+200,h,t,1,0,6,0,12500,15000,t,3,13000,15000,t];
 const link=(t,end,k,mod,j,h,i,mask=15,duration=end-t)=>[t,j,id(mod),0,0,h+1000+t,h,101,id(k),end,duration,id(k)+200,mask,i];
 const heroNames=['tusk','axe','meepo','lion','tiny'],teams=[2,3,2,2,3],heroes=(mask=15)=>heroNames.map((_,j)=>
  [12500+j*500,15000,100,100,10,10,10,j===3?mask:15,[],[]]);
 const wall=(start,stop,cast)=>[start,stop,cast,0,13500,15000,0,4000,0,10,start,[],
  Array.from({length:7},(_,j)=>[start,13500+j*80,15000+j*40,0]).flat(),2,start,20+cast];
 const data={id:1,duration:15,mapBuild:'dota_v7053',heroNames,teams,events:[],
  creeps:{version:1,names:['npc_dota_creep_badguys_melee'],
   tracks:[[113,0,0,3,12800,11000,12500,15000,100],[111,0,0,3,13500,11000,12500,15000,100,1000,500,0,100,500,260,180,90]]},
  frames:[[0,0,heroes()],[45,1.5,heroes(13)],[60,2,heroes()]],battle:{version:1,names,life:heroes().map((_,j)=>j===1?[0,1,13750,0]:[0,1]),
   paths:heroes().map(()=>[]),flights:[],channels:[],globals:[],
   hits:Array.from({length:2},()=>[6800,id(kick),0,4,15,13700,15120,204,105,110,0,0,514,-1]),
   casts:[cast(100,snow,1,102),cast(5000,ice,-1,0),cast(5500,ice,-1,0),cast(6200,kick,1,102),
    cast(7600,punch,1,102),cast(9000,buddies,3,104),cast(11000,buddies,3,104),cast(12000,kick,-1,111),cast(13600,snow,1,102),cast(12800,kick,-1,113)],
   links:[link(100,4100,snow,roll,0,101,3100),link(100,3450,snow,target,1,102,0),
    link(200,4100,snow,rider,3,104,0),link(500,4000,snow,rider,2,103,0),link(600,3700,snow,rider,-1,106,0),
    link(600,3700,snow,rider,-1,106,0), // repeated handle, same seat
    link(700,4100,snow,rider,4,105,1), // wrong cast
    link(3400,3950,snow,stun,1,102,0,15,1000),link(6200,6800,kick,air(kick),1,102,3,15,1000),
    link(5900,6500,punch,air(punch),1,102,-1),link(8100,8550,punch,air(punch),1,102,-1),
    link(9000,9200,buddies,pull,0,101,5),link(9000,9170,buddies,pull,3,104,5),
    link(12000,12500,kick,air(kick),-1,111,7,15,1000),
    link(13600,13900,snow,roll,0,101,-1),link(13600,13800,snow,target,1,102,8),
    link(12800,13200,kick,air(kick),-1,113,9)],
   moves:[[6200,6800,3,1,13000,15000,13600,15100,15,102,250,7302],
    [9000,9200,5,0,12500,15000,12900,15000,15,101,0,10101],[9000,9170,5,3,14000,15000,13200,15000,15,104,0,10104],
    [12000,12500,7,-1,13000,15000,13260,15180,15,111,250,13111],
    [12800,13200,9,-1,12500,15000,12700,15300,15,113,250,13913]],
   regions:[wall(5400,9400,1),wall(5900,9900,2),
    [12800,13200,9,113,12500,15000,0,400,15,9,12800,[12900,12613,15222,15,13200,12700,15300,15],[],3,12800,13913]]}};
 const {at,index,run}=load(data);
 for(const mode of ['default','all']){
  for(const group of ['skill','state'])run("BattleIndex.select(battle.p,'"+group+"','"+mode+"')");
  assert.deepEqual(seats(at(.1)),[101]);
  assert.deepEqual(seats(at(.7)),[101,104,103,106]);
  assert.deepEqual(seats(at(.7,'dire')),[101,104,103]);
  assert.deepEqual(seats(at(1.8,'dire')),[101,103]);
  assert.deepEqual(seats(at(1.8,'rad')),[101,104,103,106]);
  assert.equal(index.hero(3,1800,'all'),null);
  assert.ok(index.hero(4,1800,'all'));
  assert.equal(at(3.099).snowballs[0].rolling,false);
  assert.equal(at(3.1).snowballs[0].rolling,true);
  assert.equal(at(3.4).snowballs[0].target,1);
  assert.equal(at(3.45).snowballs[0].target,null);
  assert.equal(timer(at(3.4),snow,1).remaining,1000);
  assert.ok(!timer(at(3.95),snow,1));
  assert.deepEqual(seats(at(4.05)),[101,104]);
  assert.deepEqual(seats(at(4.1)),[]);
  assert.ok(index.hero(3,4100,'all'));
  for(const [t,n] of [[5.8,1],[6,2],[9.4,1],[9.9,0],[6,2]]){
   assert.equal(by(at(t).areas,ice).length,n);
   assert.equal(by(at(t,'rad').areas,ice).length,n);
   assert.equal(by(at(t,'dire').areas,ice).length,0);
  }
  assert.ok(timer(at(6.4),punch,1)&&timer(at(6.4),kick,1));
  assert.ok(!timer(at(6.5),punch,1));
  assert.equal(timer(at(6.7),kick,1).remaining,500);
  assert.deepEqual(Array.from(by(at(6.8).hits,kick),h=>h.target),[4]);
  assert.ok(!timer(at(6.8),kick,4));
  assert.ok(!timer(at(6.8),kick,1));
  assert.equal(by(at(6.7).areas,kick).length,0);
  assert.equal(by(at(6.8).areas,kick)[0].radius,250);
  assert.equal(by(at(7.16).areas,kick).length,0);
  assert.ok(!timer(at(7.6),punch,1));
  assert.equal(timer(at(8.1),punch,1).remaining,450);
  assert.equal(by(at(9.18).moves,buddies).length,2);
  assert.equal(by(at(11.05).moves,buddies).length,0);
  assert.equal(at(12.25).tuskCreeps[0].handle,111);
  assert.deepEqual(Array.from(by(at(12.25).moves,kick)[0].dest),[13130,15090]);
  assert.equal(by(at(12.25,'dire').moves,kick).length,0);
  assert.equal(at(12.5).tuskCreeps.length,0);
  assert.deepEqual(Array.from(by(at(12.5).areas,kick)[0].point),[13260,15180]);
  assert.equal(by(at(12.5,'rad').areas,kick).length,0);
  index.p.layers.lanes=false;
  assert.equal(by(at(12.5).areas,kick).length,0);
  index.p.layers.lanes=true;
  const fatal=by(at(13.05).moves,kick)[0];
  assert.ok(fatal.airborne&&fatal.handle===113);
  assert.deepEqual(Array.from(fatal.dest),[12613,15222]);
  assert.deepEqual(Array.from(by(at(13.2).areas,kick)[0].point),[12700,15300]);
  assert.ok(!by(at(13.05,'rad').moves,kick).length&&!by(at(13.2,'dire').areas,kick).length);
  assert.equal(at(13.7).snowballs[0].target,1);
  assert.equal(at(13.75).snowballs[0].target,null);
  assert.equal(at(13.8).snowballs[0].rolling,false);
  assert.equal(at(13.9).snowballs.length,0);
  assert.ok(!timer(at(13.9),snow,1));
  for(const [key,t] of [[ice,6],[snow,3.4],[kick,6.8],[punch,8.1],[buddies,9.18]]){
   index.p.overrides['skill:'+key]=false;
   const s=at(t);
   assert.ok(![...s.snowballs,...s.areas,...s.moves,...s.skillTimers.values()].some(x=>x.key===key));
   delete index.p.overrides['skill:'+key];
  }
 }
}
function real(dir,old){
 const read=(base,id)=>JSON.parse(fs.readFileSync(path.join(base,id+'.json')));
 const a='9166999913',b='9169129975',c='9168899930';
 for(const id of [b,c,a]){
  const d=read(dir,id),{at,index,slot}=load(d),facts=d.battle,key=r=>facts.names[facts.casts[r[2]][1]];
  const walls=facts.regions.filter(r=>key(r)===ice);
  const shots=facts.flights.filter(r=>facts.names[r[2]]===ice);
  const balls=facts.links.filter(r=>facts.names[r[2]]===roll);
  const controls=k=>facts.links.filter(r=>facts.names[r[2]]===k);
  const casts=k=>facts.casts.filter(r=>facts.names[r[1]]===k&&r[2]===slot('tusk'));
  const atMs=(ms,side)=>at(ms/1000,side);
  assert.equal(walls.length,shots.length);
  assert.equal(balls.length,casts(snow).length-(id===c?1:0));
  assert.equal(new Set(walls.map(z=>z[2])).size,walls.length);
  for(const z of walls){
   const f=shots.find(r=>r[6]===z[2]);
   assert.equal(f[1],z[0]);
   assert.equal(z[12].length,28);
   assert.ok(Math.abs(z[12][13]-z[4])<=.51&&Math.abs(z[12][14]-z[5])<=.51);
   const stone=i=>z[12].slice(i*4+1,i*4+3);
   const gap=(i,j)=>Math.hypot(...stone(i).map((x,k)=>x-stone(j)[k]));
   for(let i=1;i<7;i++)assert.ok(Math.abs(gap(i-1,i)-137)<2);
   assert.ok(gap(0,6)>335);
   assert.ok(by(atMs(z[0]).areas,ice).some(m=>m.cast===z[2]&&m.remaining===z[7]));
   assert.ok(!by(atMs(z[1]).areas,ice).some(m=>m.cast===z[2]));
  }
  if(id===b){
   const lycan=slot('lycan'),auto=balls.find(r=>r[5]===74510);
   assert.equal(auto[13]-auto[0],3000);
   assert.ok(!casts('tusk_launch_snowball').some(r=>r[0]>=auto[0]&&r[0]<=auto[9]));
   assert.equal(at(1837.199).snowballs[0].rolling,false);
   assert.equal(at(1837.2).snowballs[0].rolling,true);
   assert.equal(at(1837.267).snowballs.length,0);
   assert.equal(controls(air(kick)).length,4);
   assert.equal(timer(at(2271.567),kick,lycan).remaining,1000);
   assert.equal(timer(at(2272.566),kick,lycan).remaining,1);
   assert.ok(!timer(at(2272.567),kick,lycan));
   const mid=by(at(2272).moves,kick)[0],end=by(at(2272.567).moves,kick)[0];
   assert.deepEqual(Array.from(mid.origin),[19321,18636]);
   assert.deepEqual(Array.from(mid.dest),Array.from(index.hero(lycan,2272000,'all')));
   assert.deepEqual(Array.from(end.dest),[20003,18866]);
   assert.ok(!by(at(2272.566).areas,kick).length);
   assert.equal(by(at(2272.567).areas,kick)[0].radius,250);
   assert.deepEqual(facts.hits.filter(h=>facts.names[h[1]]===kick&&h[0]>=2271567&&h[0]<2273000)
    .map(h=>[h[0],h[3],h[9]]),[[2271567,lycan,352]]);
   assert.ok(!by(at(2272.927).areas,kick).length);
  }else if(id===c){
   // Roshan was targeted but no movement serial started. A zombie also
   // got a friendly modifier on a different cast: it is not a hero seat.
   assert.equal(casts(snow).find(r=>r[0]===3471434)[7],5423771);
   assert.equal(at(3471.5).snowballs.length,0);
   assert.equal(controls(rider).length,1);
   assert.equal(controls(rider)[0][6],16155950);
   assert.equal(casts(buddies).length,12);
   assert.equal(controls(pull).length,18);
   assert.equal(facts.moves.filter(r=>key(r)===buddies).length,18);
   for(const cast of casts(buddies)){
    const serials=controls(pull).filter(r=>r[13]===facts.casts.indexOf(cast));
    assert.ok(serials.length===0||serials.length===2);
    assert.equal(by(atMs(cast[0]+150).moves,buddies).length,serials.length);
   }
   const pair=t=>by(at(t).moves,buddies);
   const own=t=>pair(t).find(m=>m.handle===12092796),ally=t=>pair(t).find(m=>m.handle===14861766);
   assert.deepEqual(Array.from(own(2298.6).origin),[19953,17939]);
   assert.deepEqual(Array.from(ally(2298.6).origin),[20504,18146]);
   assert.equal(own(2298.666).ended,false);
   assert.equal(own(2298.667).ended,true);
   assert.equal(ally(2298.699).ended,false);
   assert.equal(ally(2298.7).ended,true);
   assert.deepEqual(Array.from(own(2298.7).dest),[20158,18016]);
   assert.deepEqual(Array.from(ally(2298.7).dest),[20265,18045]);
   assert.equal(by(at(2298.7,'dire').moves,buddies).length,0);
   assert.equal(pair(2299.06).length,0);
   assert.equal(pair(2333.3).length,0);
   assert.ok(d.events.some(e=>e[1]===2331.533&&e[2]==='modifier_add'&&e[4]==='nyx_assassin'&&
    e[5]==='modifier_faceless_void_chronosphere_freeze'));
   assert.equal(d.events.filter(e=>e[1]===2333.133&&e[2]==='modifier_add'&&e[5]==='modifier_'+buddies+'_buff').length,2);
  }else{
   const tusk=3178806,undying=7569755,sky=6129108,ring=slot('ringmaster');
   for(const [t,handles] of [[9466,[]],[9467,[tusk]],[9600,[tusk]],[9867,[tusk,undying]],
    [10133,[tusk,undying,sky]],[11067,[tusk,undying,sky]],[11099,[tusk,undying,sky]],[11100,[]],[10000,[tusk,undying]]]){
    const s=atMs(t);
    assert.deepEqual(seats(s),handles);
    for(const [k,h] of [['undying',undying],['skywrath_mage',sky]]){
     assert.equal(!index.hero(slot(k),t,'all'),handles.includes(h));
    }
   }
   assert.equal(at(9.599).snowballs[0].rolling,false);
   assert.equal(at(9.6).snowballs[0].rolling,true);
   assert.equal(at(10.133).snowballs[0].target,ring);
   assert.equal(at(11.067).snowballs[0].breaking,true);
   assert.equal(timer(at(11.067),snow,ring).remaining,1000);
   assert.equal(by(at(11.067).hits,snow).length,1);
   assert.equal(by(at(11.4).flights,snow).length,0);
   const slardar=slot('slardar'),lion=slot('lion');
   assert.equal(at(74.99).snowballs[0].target,lion);
   assert.ok(timer(at(74.99),snow,slardar)&&!timer(at(74.99),snow,lion));
   assert.equal(timer(at(75.067),snow,slardar).remaining,400);
   assert.equal(timer(at(75.067),snow,lion).remaining,600);
   assert.ok(!timer(at(75.467),snow,slardar)&&timer(at(75.467),snow,lion));
   assert.ok(!timer(at(75.667),snow,lion));
   assert.equal(by(at(85.467).flights,ice).length,1);
   assert.equal(by(at(85.733).hits,ice)[0].target,lion);
   assert.equal(by(at(86.199).areas,ice).length,0);
   const wall=t=>by(at(t).areas,ice)[0];
   assert.equal(wall(86.2).remaining,4000);
   assert.deepEqual(Array.from(wall(86.2).stones,p=>Array.from(p)),
    [[8853,20320],[8719,20292],[8634,20185],[8637,20049],[8728,19946],[8864,19926],[8980,19998]]);
   assert.deepEqual(wall(86.2).stones,wall(90.199).stones);
   assert.ok(!wall(90.2));
   assert.equal(timer(at(568.2),punch,slot('void_spirit')).remaining,1000);
   assert.ok(!timer(at(569.2),punch,slot('void_spirit')));
   const lane=by(at(2702.2).moves,kick)[0];
   assert.ok(lane.airborne&&lane.handle===6817843);
   assert.deepEqual(Array.from(lane.origin),[9674,12056]);
   assert.deepEqual(Array.from(lane.dest),[10079,12746]);
   assert.deepEqual(Array.from(by(at(2702.534).areas,kick)[0].point),[10234,13064]);
   assert.equal(by(at(2702.534,'dire').areas,kick).length,0);
  }
  console.log(id,'walls',walls.length,'balls',balls.length,'passengers',controls(rider).length,
   'punch / kick / pull serials',controls(air(punch)).length,controls(air(kick)).length,controls(pull).length);
 }
 if(old){
  const {at}=load(read(old,a));
  assert.equal(at(10.49).snowballs.length,0);
  assert.ok(by(at(10.49).flights,snow).length);
  assert.equal(by(at(86.4).areas,ice).length,0);
 }
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(...process.argv.slice(2));console.log('Tusk OK')
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
