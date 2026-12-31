// node scripts/test-battle-stolen-casts.cjs [directory with compact DEM exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wave='morphling_waveform',ball='storm_spirit_ball_lightning',spring='monkey_king_primal_spring';
const spike='lion_impale',hook='pudge_meat_hook',staff='monkey_king_boundless_strike',ship='kunkka_ghostship';
function mock(){
 const hero=(x,mask)=>[x,15000,100,100,100,100,1,mask,[]];
 const data={id:'123',duration:6,heroNames:['rubick','morphling'],teams:[2,3],events:[],scores:[0,0],
  frames:[[1,0,[hero(11000,5),hero(12000,15)]]]};
 const cast=(from,name,slot,flags,id)=>[from,name,slot,-1,slot?15:5,100+slot,id,0,from,4,flags,5,slot,11000,15000,from-1];
 const battle={version:1,names:[wave,ball,spring,'slark_pounce'],life:[[0,1],[0,1]],
  paths:[[-1,11000,15000],[-1,12000,15000]],flights:[],globals:[],regions:[],hits:[],links:[],heroMarks:[],
  casts:[cast(500,0,0,7,201),cast(500,0,1,0,202),cast(1600,1,0,1,203),cast(2600,2,0,1,204),
   cast(3500,0,0,0,205),cast(4100,0,0,33,206),cast(4800,0,0,1,0),cast(5500,3,0,1,207)],
  moves:[[500,900,0,0,11000,15000,11000,15500,5],[500,900,1,1,12000,15000,12000,15500,15],
   [1600,2100,2,0,11000,15000,11000,15900,5],
   ...[3.5,4.1,4.8].map((t,i)=>[t*1000,t*1000+300,4+i,0,11000,15000,11000,15300,5])],
  channels:[[2600,3000,3,1000,204,0,0,0,80,2,3000]]};
 const {at,index,run}=load({...data,battle});
 const ids=side=>Array.from(at(.65,side).moves,m=>m.cast).sort();
 assert.deepEqual(ids('all'),[0,1]);assert.deepEqual(ids('rad'),[0]);assert.deepEqual(ids('dire'),[1]);
 assert.equal(at(1.8).moves[0].key,ball);
 assert.ok(!at(1.8,'dire').moves.length);
 assert.equal(at(2.7,'rad').channels[0].cast,3);
 assert.equal(at(2.7,'dire').channels.length,0);
 for(const t of [3.6,4.2,4.9])assert.equal(at(t).moves.length,0,'not a real stolen button');
 assert.ok(!index.choices(5.49,'all').groups.get(0).has('slark_pounce'));
 assert.ok(!index.choices(5.51,'dire').groups.get(0).has('slark_pounce'));
 assert.ok(at(5.51).casts.some(c=>c.cast===7));
 assert.ok(!at(5.51,'dire').casts.some(c=>c.cast===7));
 for(const mode of ['all','none','default']){
  run("BattleIndex.select(battle.p,'skill','"+mode+"')");
  if(mode==='none')index.p.overrides['skill:'+wave]=true;
  assert.deepEqual(ids('all'),[0,1]);
  index.p.overrides['skill:'+wave]=false;assert.deepEqual(ids('all'),[]);
 }
 console.log('PASS independent casts, copied motion, channel visibility, handles, masks, overrides and backwards seek');
}
function real(dir){
 const open=id=>{
  const data=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=data.battle,model=load(data);
  const j=model.slot('rubick');
  const find=(key,time)=>{
   const i=b.casts.findIndex(c=>b.names[c[1]]===key&&c[2]===j&&Math.abs(c[0]-time)<=1);
   assert.ok(i>=0&&model.index.stolen(b.casts[i]),id+' '+key+' '+time);
   return i;
  };
  return {...model,find,b,j};
 };
 {
  const {b,find,at,j}=open('9166599927');
  for(const [ms,kind] of [[583300,6],[652667,5],[1390167,5]]){
   const key=ms===1390167?hook:spike,i=find(key,ms);
   assert.equal(b.casts[i][11],kind);
   const legs=b.flights.filter(r=>r[6]===i);
   assert.equal(legs.length,key===hook?2:1);
   for(const r of legs){
    assert.equal(r[3],j);
    const hit=at((r[0]+r[1])/2000).flights.find(f=>f.cast===i&&f.handle===r[9]);
    assert.equal(hit?.actor,j);assert.equal(hit.key,key);
   }
  }
 }
 {
  const {b,find,at,j}=open('9167699957'),i=find(staff,1049867);
  const r=b.regions.find(r=>r[2]===i&&r[13]===3);
  assert.ok(r&&r[6]>150&&r[6]===r[20]&&r[6]===r[21]);
  const s=at((r[0]+30)/1000).areas.find(z=>z.cast===i);
  assert.equal(s?.actor,j);assert.equal(s.radius,r[6]);
  assert.deepEqual(Array.from(s.axis),r.slice(16,18));
  // The charge modifier begins one tick before the cast log timestamp.
  const leap=find(spring,1331233),channel=b.channels.find(r=>r[2]===leap);
  assert.equal(channel[4],b.casts[leap][6]);
  assert.equal(channel[8],b.casts[leap][8]);
  assert.ok(!at(1331.199).channels.some(a=>a.cast===leap));
  assert.ok(at(1331.2).channels.some(a=>a.cast===leap&&a.actor===j));
  assert.ok(!at(1331.2,'rad').channels.some(a=>a.cast===leap));
  assert.ok(!at(1331.334).channels.some(a=>a.cast===leap));
  assert.ok(at(852.7,'dire').heroMarks.get(j)?.includes(0));
  assert.ok(!at(852.7,'rad').heroMarks.has(j));
  const ward=find('witch_doctor_death_ward',658067);
  assert.ok(at(658.217).areas.some(a=>a.cast===ward&&a.actor===j));
  assert.ok(at(658.217).channels.some(a=>a.cast===ward&&a.actor===j));
  for(const [time,radius] of [[2153734,810],[3558000,824]]){
   const i=find('monkey_king_wukongs_command',time),r=b.regions.find(a=>a[2]===i);
   const ring=(ms,side)=>at(ms/1000,side).areas.find(z=>z.cast===i);
   assert.equal(ring(time+150,'dire')?.radius,radius);
   assert.equal(ring(time+150,'all')?.actor,j);
   assert.ok(!ring(time+150,'rad')&&!ring(r[1],'all'));
  }
 }
 {
  const {b,find,at,j,index}=open('9166249957'),i=find(ship,3481767);
  assert.ok(b.casts[i][10]&2);
  for(const time of [3482,3484.6,3485.5]){
   const shots=at(time).flights.filter(f=>f.key===ship&&f.actor===j);
   assert.equal(shots.length,time===3484.6?2:1);
   assert.ok(shots.every(f=>f.cast===i));
  }
  const grave=find('undying_tombstone',1731800),summon=b.regions.find(r=>r[2]===grave);
  const present=(ms,side)=>at(ms/1000,side).tombstones.some(z=>z.handle===summon[3]);
  assert.ok(!present(summon[0]-1,'all')&&present(summon[0]+150,'dire'));
  assert.ok(!present(summon[1],'all')&&present(summon[1]-1,'all'));
  index.p.overrides['skill:'+ship]=false;
  assert.ok(!at(3484.6).flights.some(f=>f.key===ship));
 }
 console.log('PASS stolen unit/point Earth Spike, hook legs, channel, perch, ring, ward, tomb, strike and Scepter ships');
}

module.exports={synthetic:mock};

function runFromCli(){
 mock();
  if(process.argv[2])real(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
