// node scripts/test-battle-magnus.cjs [directory of 7.42 exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hero='magnataur',wave=hero+'_shockwave',skewer=hero+'_skewer',horn=hero+'_horn_toss',
 rp=hero+'_reverse_polarity',empower=hero+'_empower',impact='modifier_'+skewer+'_impact',
 pull='modifier_'+wave+'_pull',dash='modifier_'+skewer+'_movement',air='modifier_'+horn,
 stun='modifier_stunned',gather='modifier_'+rp+'_stun';
const marks=(s,kind,k)=>Array.from(s.magnus).filter(m=>m.kind===kind&&(!k||m.key===k));
const targets=(s,kind,k)=>marks(s,kind,k).filter(m=>!m.ended).map(m=>m.target).sort();
const waves=s=>s.flights.filter(f=>f.key===wave&&f.magnusWave);
function fixture(){
 const names=[wave,skewer,horn,rp,empower,pull,dash,impact,air,stun,gather];
 const heroNames=[hero,'axe','invoker','faceless_void','omniknight','rubick'];
 const frames=(t,mask=15,source=15)=>[Math.round(t*30),t,heroNames.map((_,j)=>
  [12000+j*100,13000,100,100,0,0,1,j===1?mask:j===0?source:15,[],[]])];
 const cast=(at,k)=>[at,k,0,-1,15,500,600+k,0,Math.round(at*.03),k===3?3:4,k===2?2:0,
  k===0?5:8,0,12000,13000,30,0,0,0,at];
 const casts=[cast(1000,0),cast(3200,3),cast(4000,1),cast(6200,2),cast(6700,1),cast(8800,3),cast(9500,4)];
 const region=(i,r)=>[casts[i][0],casts[i][0],i,500,12000,13000,r,0,15,2063,casts[i][0],[],[],0,casts[i][0],0];
 const links=[],moves=[];
 const status=(i,j,mod,from,end,normal,origin,dest)=>{
  const serial=300+links.length;
  links.push([from,j,names.indexOf(mod),0,0,serial,500+j,500,casts[i][1],end,normal,casts[i][6],15,i]);
  if(origin)moves.push([from,mod===gather?from:end,i,j,...origin,...dest,15,500+j,0,serial]);
 };
 status(0,1,pull,1170,1370,200,[12250,13000],[12100,13000]);
 status(0,1,pull,2200,2360,160,[12400,13000],[12250,13000]);
 for(const j of [1,2,3])status(1,j,gather,3200,j===1?4450:6000,3000,[12000+j*100,13100],[12000+j*20,13000]);
 status(2,0,dash,4000,5200,1200,[12000,13000],[13050,13000]);
 status(2,1,impact,4100,5200,1100,[12020,13000],[13100,13000]);
 status(2,2,impact,4400,4800,800,[12040,13000],[12500,13000]);
 status(3,1,air,6200,6700,-1000,[13100,13000],[12700,13200]);
 status(3,2,air,6200,6800,-1000,[13050,13000],[12650,13250]);
 status(3,1,stun,6700,7300,750);status(3,2,stun,6800,7500,700);
 status(4,0,dash,6700,7900,1200,[12700,13000],[11700,13000]);
 status(4,1,impact,6700,7900,1200,[12700,13200],[11600,13000]);
 const events=['modifier_remove','modifier_add'].map(type=>[129,4.3,type,hero,heroNames[3],impact,1,.9,null,skewer,15,null,16]);
 const hit=(t,j,n)=>[t,1,0,j,15,12000+j*100,13000,128,500+j,n,0,0,512,-1];
 return {id:'9500000000',duration:11,mapBuild:'dota_v7055',heroNames,teams:[2,3,3,3,2,3],events,
  frames:[frames(0),frames(4.6,10),frames(4.7),frames(7.1,15,5),frames(7.2)],
  battle:{version:1,names,casts,regions:[region(1,470),region(5,430)],links,moves,
   flights:[[1000,1800,0,0,-1,2,0,500,0,800,12000,13000,1500,0,0,0,1200,0,200,200],
    [1800,2750,0,0,-1,2,0,500,0,802,13200,13000,-1200,90,0,0,1300,0,200,200]],
   paths:[[-1,12000,13000,4000,0,0,1200,1050,0],[-1,12250,13000,1170,0,0,200,-150,0,
     1830,-80,0,900,0,0,1100,1080,0,1000,0,0,500,-400,200,1200,-1100,-200],[],[],[],[]],
   life:heroNames.map(()=>[0,1]),hits:[hit(4300,3,96),hit(4600,1,26),hit(4700,1,26),hit(5200,1,373)],
   channels:[],globals:[],shields:[]}};
}
function synthetic(...args){
 return require('./checks-synthetic.cjs')(
  {fixture,load,waves,assert,targets,marks,rp,wave,skewer,horn,gather,empower,hero},...args);
}

const ids=['9166522960','9166828402','9167119976','9167179997','9167599923','9167618065',
 '9168509880','9169723650','9169799833','9169799958','9169949906'];
// ActiveModifiers serials independently read from the original replays.
// Combat-log ADD and REMOVE coincide. These 12 pulls and three impacts
// linger in the entity table for two ticks and must not absorb a step.
const instantSerials={
 '9166522960':[51896], '9167119976':[73806,95304], '9167179997':[96708,106511],
 '9167599923':[68225,90570], '9167618065':[148899,190304,253341], '9169723650':[17088],
 '9169799958':[15880], '9169949906':[17490,113545,113559]
};
// The exported pull ends exactly as the target dies or leaves the map.
// Check the last visible millisecond independently of the endpoint audit.
const interruptedPulls={
 '9167119976':[[1539400,'ringmaster',17562,16044]],
 '9167599923':[[1953900,'life_stealer',13865,17631]],
 '9169799833':[[197467,'riki',11041,20355,'riki_tricks_of_the_trade'],[1879667,'skeleton_king',14568,10613]],
 '9169282064':[[1669933,'phantom_lancer',9934,13286,'phantom_lancer_doppelwalk'],
  [3323167,'pudge',12903,16110],[3844034,'skeleton_king',19168,22260]]
};
function examples(...args){
 return require('./checks-examples.cjs')(
  {hero,assert,targets,interruptedPulls,wave,marks,rp,waves,horn,skewer,empower,dash},...args);
}

function audit(...args){
 return require('./checks-audit.cjs')(
  {ids,fs,path,load,hero,assert,wave,rp,horn,skewer,dash,gather,instantSerials,pull,impact,waves,marks,examples,air,stun},...args);
}
function refreshed(dir){
 const d=JSON.parse(fs.readFileSync(path.join(dir,'9165893347.json'),'utf8')),b=d.battle;
 const {index,at,slot}=load(d),shaker=slot('earthshaker'),snake=slot('medusa'),fish=slot('slark');
 const casts=b.casts.flatMap((c,i)=>c[2]===slot(hero)&&c[0]>=5325000&&c[0]<=5327334?[[i,c]]:[]);
 assert.deepEqual(casts.map(([,c])=>[b.names[c[1]],c[0]]),[[rp,5325000],['item_refresher',5325867],[rp,5327334]]);
 const victims=i=>b.links.filter(r=>r[13]===i&&b.names[r[2]]===gather).map(r=>r[1]).sort();
 assert.deepEqual(victims(casts[0][0]),[shaker,fish].sort());
 assert.deepEqual(victims(casts[2][0]),[shaker,snake].sort());
 assert.deepEqual(targets(at(5325.033),'stun',rp),[shaker,fish].sort());
 assert.deepEqual(targets(at(5327.333),'stun',rp),[shaker]);
 assert(index.alive(shaker,5327333)&&!index.alive(shaker,5327334));
 assert(d.events.some(e=>e[2]==='death'&&e[4]==='earthshaker'&&e[5]==='witch_doctor_death_ward'&&Math.round(e[1]*1000)===5327334));
 const fatal=b.moves.find(m=>m[2]===casts[2][0]&&m[3]===shaker);
 assert.deepEqual(fatal.slice(0,2),[5327334,5327334]);
 assert.deepEqual(fatal.slice(4,8),[9847,12557,9864,12536]);
 for(const side of ['all','rad','dire']){
  const hit=at(5327.334,side),ring=marks(hit,'ring',rp);
  assert.equal(ring.length,1);assert.equal(ring[0].cast,casts[2][0]);
  assert.equal(ring[0].count,side==='all'?2:1);
  assert.deepEqual(targets(hit,'stun',rp),[snake]);
  assert.deepEqual(marks(hit,'gather',rp).map(m=>m.target),[snake]);
  assert(!hit.magnus.some(m=>m.target===shaker));
  assert(!hit.moves.some(m=>m.cast===casts[2][0]&&m.actor===shaker));
  assert.equal(marks(at(5327.934,side),'ring',rp).length,0);
  assert.deepEqual(targets(at(5327.935,side),'stun',rp),[snake]);
  assert.deepEqual(targets(at(5331.633,side),'stun',rp),[]);
 }
 console.log('9165893347 Refresher, same-frame death and partial counts passed');
}
module.exports={synthetic,audit,refreshed};

function runFromCli(){
 synthetic();
  console.log('Magnus synthetic playback passed');
  if(process.argv[2])console.log(audit(process.argv[2]));
  if(process.argv[3]){
   refreshed(process.argv[3]);
   const extra=audit(process.argv[3],['9165893347','9169282064']);
   assert.deepEqual([extra.waves,extra.flights,extra.returns,extra.repeatPulls,extra.overlapTrails],[240,279,39,10,2]);
   assert.deepEqual(extra.widths,{200:179,240:37,260:63});
   assert.deepEqual(extra.radii,{430:27,470:6,490:10});
   assert.deepEqual(extra.speeds,{1440:179,1500:37,1531:63});
   console.log('Two additional Magnus matches, interrupted pulls and lethal Reverse Polarity passed',extra);
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
