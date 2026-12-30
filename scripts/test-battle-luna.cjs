// node scripts/test-battle-luna.cjs [directory of 12 exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const beam='luna_lucent_beam',orbit='luna_lunar_orbit',glaive='luna_moon_glaive',eclipse='luna_eclipse';
const shield='modifier_luna_moon_glaive_shield',night='modifier_'+eclipse,stun='modifier_stunned';
const hits=(s,k)=>s.hits.filter(h=>h.luna&&(!k||h.key===k));
const zones=(s,k)=>s.areas.filter(z=>z.luna&&(!k||z.key===k));
const marks=s=>[...s.badges].flatMap(([target,list])=>list.filter(m=>m.detail==='luna-stun').map(m=>[target,m.remaining])).sort();
const passive=s=>s.flights.filter(f=>f.key===glaive);
const point=z=>Array.from(z.point);
function fixture(){
 const frame=(mask=15,other=15,ally=15)=>[mask,other,15,15,ally]
  .map((m,j)=>[12000+200*j,13000,100,100,0,0,1,m,[],[]]);
 const cast=(t,k,j=-1,flags=0,owner=j<0?0:500+j)=>[t,k,0,j,15,500,600+k,owner,Math.round(t*.03),
  1,flags,j>=0?6:8,0,12000,13000,30,0,0,0,t];
 const region=(t,end,i,h,r,n,follow=true,steps=[])=>[t,end,i,h,12700,13100,r,n,15,follow?39:7,t,[],steps,0,t,700+i];
 const hit=(t,i,j,a=0,mask=15)=>[t,0,a,j,mask,12000+j*200,13000,Math.round(t*.03),500+j,100,0,a,512,i];
 const link=(t,j,d,stop=t+d,a=0)=>[t,j,4,a,0,800+j+t,500+j,500+a,0,stop,d,600,15];
 const unit=region(12200,13200,9,999,675,1875);
 unit[11]=[12400,12750,13120,15,12800,12950,13120,15];
 const collision=hit(1800,1,1); // duplicate log row, not a second hit
 const wrong=hit(3500,-1,1);
 return {id:'9500000048',duration:16,mapBuild:'dota_v7055',
  heroNames:['luna','axe','lich','antimage','pudge'],teams:[2,3,3,3,2],events:[],
  frames:[[0,0,frame()],[58,1.92,frame(15,10)],[64,2.1,frame()],[99,3.3,frame(5)],[108,3.6,frame()],
   [246,8.2,frame(15,15,5)],[252,8.4,frame()]],
  battle:{version:1,names:[beam,orbit,eclipse,glaive,stun,'modifier_black_king_bar_immune','item_black_king_bar'],
   diagnostics:{lunaEvidence:1},casts:[
    cast(1000,2),cast(1800,0,1),cast(2000,1),cast(3500,0,1),cast(4200,0,3),
    cast(6000,2,-1,2),cast(8000,2,4,2),cast(10000,2,0,2),cast(10500,2,-1,2),cast(12200,2,-1,2,999),
    cast(13500,0,1),cast(14500,0,1),cast(15000,0,1),cast(15500,2)],
   regions:[region(1000,4767,0,500,675,3750),region(2000,7000,2,500,200,5000,true,
    [2000,0,0,230,2067,0,0,260,2533,0,0,452]),
    region(6000,7875,5,500,675,1875,false),region(8000,9875,6,504,675,1875),
    region(10000,11875,7,500,675,1875),region(10500,11700,8,500,675,1875,false),unit],
   hits:[hit(1000,0,1),hit(1625,0,1),collision,collision.slice(),hit(1800,1,2),hit(1800,1,3),
    hit(2250,0,2),hit(3350,0,3),wrong,hit(4200,4,0,3),hit(10600,7,2),hit(10700,8,1),
    hit(14500,11,1,0,5),[15000,0,0,1,15,12200,13000,450,501,80,0,0,128,12],hit(15500,13,2)],
   links:[[1600,3,5,3,0,800,503,503,6,3100,1500,606,15],link(1800,1,1100),
    link(1800,2,600,1980),link(1800,3,1100),link(4200,0,600,4800,3),link(13500,1,600)],
   flights:[[2100,2600,3,-1,1,1,-1,0,501,1200,12000,13000,900,[-2101,12000,13000,500,200,0],0,1,0]],
   life:[[0,1],[0,1],[0,1],[0,1],[0,1,9000,0,9400,1]],
   paths:[[0,12000,13000,16000,1600,0],[],[],[],[0,12800,13000,16000,0,1600]],
   moves:[],channels:[],globals:[],shields:[]}};
}
function synthetic(){
 const d=fixture(),{at,index,run}=load(d),p=index.p;
 // Android opens these short extracts without calling packState first.
 // Luna is on the roster even though the only cast is Io's Tether.
 const sample=require('./fixtures/battle/connections.json').find(({replay})=>
  replay.heroNames.includes('luna')&&replay.battle.names[replay.battle.casts[0][1]]==='wisp_tether');
 assert.ok(sample);
 const api=run('BattleIndex'),extract=api.create(structuredClone(sample.replay),[],[],[]);
 api.select(extract.p,'skill','all');
 const tether=extract.at(1312.72,'all');
 assert.deepEqual(Array.from(tether.connections,c=>c.handle),[6261393]);
 assert(!tether.areas.some(z=>z.luna));
 assert.equal(extract.at(1319.467,'all').connections.length,0);
 assert.equal(hits(at(.999)).length,0);
 assert.equal(hits(at(1),eclipse).length,1);
 assert.equal(hits(at(1.26)).length,0);
 assert.equal(hits(at(1.625),eclipse).length,1);
 const leaving=fixture();
 leaving.battle.paths[0]=[0,12000,13000,3100,100,0,200,400,100];
 const nearFogModel=load(leaving),nearFog=nearFogModel.at;
 const {checkVision}=require('./check-battle-vision.cjs');
 checkVision(leaving,nearFogModel,true);
 // Deliberately leak the observer's interpolation into the enemy view.
 // Equal cast IDs and radii alone must not make this a valid circle.
 const observer=load(d);
 assert.throws(()=>checkVision(d,{...observer,at(t,side){
  const frame=observer.at(t,side);
  if(side==='dire'&&t===1)
   zones(frame,eclipse)[0].point=zones(observer.at(t),eclipse)[0].point;
  return frame;
 }},true),/unknown area at 1000/);
 for(const key of [orbit,eclipse]){
  assert.deepEqual(point(zones(nearFog(3.2,'dire'),key)[0]),[12100,13000]);
  assert.deepEqual(point(zones(nearFog(3.2),key)[0]),[12300,13050]);
  assert.equal(zones(nearFog(3.3,'dire'),key).length,0);
 }
 const active=at(1.8);
 assert.deepEqual(Array.from(hits(active,beam),h=>h.target).sort(),[1,2,3]);
 assert.equal(hits(active,eclipse).length,1); // the preceding flash is still fading
 assert.deepEqual(marks(active),[[1,'1.1'],[2,'0.6']]);
 assert.deepEqual(marks(at(1.98)),[[1,'0.9']]);
 assert.deepEqual(marks(at(2.9)),[]);
 assert.equal(hits(at(1.95,'rad')).some(h=>h.target===1),false);
 assert.equal(hits(at(1.95,'dire')).some(h=>h.target===1),true);
 assert.equal(zones(at(1.999),orbit).length,0);
 assert.equal(zones(at(2),orbit)[0].radius,230);
 assert.equal(zones(at(2.067),orbit)[0].radius,260);
 assert.equal(zones(at(2.533),orbit)[0].radius,452);
 assert.equal(zones(at(2.533),orbit)[0].remaining,4467);
 assert.equal(zones(at(2.533),eclipse)[0].remaining,2217);
 assert.deepEqual(point(zones(at(2.533),orbit)[0]),[12253.3,13000]);
 assert.equal(hits(at(3.35,'dire')).length,0);
 assert.equal(zones(at(3.35,'dire')).length,0);
 assert.equal(zones(at(3.35,'rad')).length,2);
 assert.equal(hits(at(3.5),beam).length,0); // unpaired damage row, no proved contact
 assert.deepEqual(marks(at(3.5)),[]);
 assert.equal(hits(at(4.2),beam)[0].target,0);
 assert.equal(at(4.2).hits.filter(h=>h.key===beam).length,1);
 assert.deepEqual(marks(at(4.2)),[[0,'0.6']]);
 assert.equal(zones(at(4.767),eclipse).length,0);
 assert.equal(zones(at(4.767),orbit).length,1);
 assert.equal(zones(at(7),orbit).length,0);
 for(const t of [6,7.4]){
  assert.deepEqual(point(zones(at(t),eclipse)[0]),[12700,13100]);
  assert.equal(zones(at(t,'dire'),eclipse).length,0);
 }
 assert.deepEqual(point(zones(at(8.1),eclipse)[0]),[12800,13810]);
 assert.equal(zones(at(8.2,'dire'),eclipse).length,0);
 assert.equal(zones(at(8.4,'dire'),eclipse).length,1);
 assert.equal(zones(at(8.999),eclipse)[0].remaining,876);
 for(const t of [9,9.4])assert.equal(zones(at(t),eclipse).length,0);
 assert.deepEqual(Array.from(zones(at(10.7),eclipse),point),[[13070,13000],[12700,13100]]);
 assert.equal(hits(at(10.7),eclipse).length,2);
 assert.equal(zones(at(11.7),eclipse).length,1);
 assert.deepEqual(point(zones(at(12.4),eclipse)[0]),[12750,13120]);
 assert.deepEqual(point(zones(at(12.8),eclipse)[0]),[12950,13120]);
 assert.equal(zones(at(13.2)).length,0);
 assert.equal(hits(at(13.5),beam).length,1); // control confirms a hit even under a damage barrier
 assert.equal(hits(at(14.5,'dire')).length,0);
 assert.equal(hits(at(15),beam).length,0); // illusion
 assert.equal(hits(at(15.5),eclipse).length,1); // instant removal still leaves one proved impact
 assert.equal(zones(at(15.5)).length,0);
 // A later stun on the same target may be removed within one packet.
 // Require an independently matched Beam hit before keeping the log pair.
 const partial=fixture();
 partial.events=[
  [435,14.5,'modifier_add','luna','axe',stun,0,.6,null,beam,15,null],
  [435,14.533,'modifier_remove','luna','axe',stun,0,.6,null,beam,15,null],
  [450,15,'modifier_add','luna','axe',stun,0,.6,null,beam,15,null],
  [453,15.1,'modifier_remove','luna','axe',stun,0,.6,null,beam,15,null]];
 const short=load(partial);
 assert.deepEqual(marks(short.at(14.532)),[[1,'0.6']]);
 assert.deepEqual(marks(short.at(14.533)),[]);
 assert.deepEqual(marks(short.at(15.05)),[]); // a hit on an illusion
 const respawn=fixture();
 respawn.battle.life[1]=[0,1,1000,0,1100,1];
 const fatal=load(respawn).at;
 assert.equal(hits(fatal(1),eclipse).length,1);
 assert.equal(hits(fatal(1.1),eclipse).length,0);
 const evasion=fixture();
 evasion.heroNames[1]='puck';
 evasion.battle.hits=evasion.battle.hits.filter(h=>h[0]!==3500);
 evasion.events=[
  [104,3.467,'modifier_add','puck','puck','modifier_puck_phase_shift',0,.3,null,'puck_phase_shift',15,null],
  [113,3.767,'modifier_remove','puck','puck','modifier_puck_phase_shift',0,.3,null,'puck_phase_shift',15,null]];
 const dodge=load(evasion);
 for(const t of [3.5,3.7,3.8]){
  assert.equal(hits(dodge.at(t),beam).length,0);
  assert.deepEqual(marks(dodge.at(t)),[]);
 }
 assert.equal(passive(at(2.3)).length,0);
 p.skillMode='all';assert.equal(passive(at(2.3)).length,1);
 p.skillMode='none';p.overrides['skill:'+glaive]=true;
 assert.equal(passive(at(2.3)).length,1);assert.equal(zones(at(2.3)).length,0);
 p.overrides={['skill:'+orbit]:true};
 assert.equal(passive(at(2.3)).length,0);assert.equal(zones(at(2.3),orbit).length,1);
 assert.equal(hits(at(2.3)).length,0);assert.deepEqual(marks(at(2.3)),[]);
 p.overrides={['skill:'+eclipse]:true};
 assert.equal(hits(at(1.8),eclipse).length,1);assert.equal(hits(at(1.8),beam).length,0);
 assert.deepEqual(marks(at(1.8)),[]);
 p.overrides={['skill:'+beam]:true};
 assert.equal(hits(at(1.8),eclipse).length,0);assert.equal(hits(at(1.8),beam).length,3);
 assert.equal(zones(at(1.8)).length,0);
 p.layers.states=false;assert.deepEqual(marks(at(1.8)),[]);
 p.layers.areas=false;assert.equal(hits(at(1.8)).length,0);
 const both=fixture(),one=both.battle.hits[2];
 both.battle.hits=[one,one.slice(),[...one.slice(0,9),39,0,0,512,0]];
 both.battle.links=both.battle.links.filter(l=>l[1]===1);
 const paired=load(both);
 assert.equal(hits(paired.at(1.8)).length,2);
 assert.deepEqual(marks(paired.at(1.8)),[[1,'1.1']]);
 paired.index.p.overrides['skill:'+beam]=false;
 assert.deepEqual(Array.from(hits(paired.at(1.8)),h=>[h.key,h.amount]),[[eclipse,39]]);
 assert.deepEqual(marks(paired.at(1.8)),[]);
 const simultaneous=fixture(),unknown=simultaneous.battle.hits.find(h=>h[0]===10700);
 unknown[12]|=1<<27;unknown[13]=-1;
 simultaneous.battle.hits.push(unknown.slice()); // two separately confirmed impacts
 simultaneous.battle.casts[8][4]=5;
 const eclipses=load(simultaneous);
 assert.deepEqual(Array.from(hits(eclipses.at(10.7),eclipse),h=>h.cast),[7,-1,-1]);
 assert.deepEqual(Array.from(hits(eclipses.at(10.7,'dire')),h=>h.cast),[7]);
 assert.deepEqual(Array.from(hits(eclipses.at(10.7,'rad')),h=>h.cast),[7,-1,-1]);
 assert.equal(hits(eclipses.at(10.96)).length,0);
 eclipses.index.p.overrides['skill:'+eclipse]=false;
 assert.equal(hits(eclipses.at(10.7)).length,0);
 const held=fixture(),grab='primal_beast_pulverize';
 held.heroNames[1]='primal_beast';
 held.events=[[57,1.9,'modifier_add','primal_beast','luna','modifier_'+grab,0,1,null,grab,15,null],
  [87,2.9,'modifier_remove','primal_beast','luna','modifier_'+grab,0,1,null,grab,15,null]];
 const pickup=load(held);
 assert.equal(zones(pickup.at(2.01,'rad')).length,0);
 assert.equal(zones(pickup.at(2.01,'dire')).length,2);
 assert.equal(zones(pickup.at(2.01)).length,2);
 assert.equal(zones(pickup.at(2.11,'rad')).length,2);
 held.battle.paths[0][1]=16425;
 assert.equal(zones(load(held).at(2.11)).length,0);
 const old=fixture();
 delete old.battle.diagnostics;
 old.battle.regions=[];old.battle.links=[];
 old.battle.hits.forEach(h=>h[13]=-1);
 old.events=[
  [30,1,'modifier_add','luna','luna',night,0,-1,null,eclipse,15,null],
  [54,1.8,'modifier_add','luna','axe',stun,0,.6,null,beam,15,null],
  [60,2,'modifier_add','luna','luna',shield,0,5,null,orbit,15,null],
  [68,2.25,'modifier_stack_event','lich','lich','modifier_item_prophets_pendulum',20,-1,null,'item_prophets_pendulum',15,null],
  [72,2.4,'modifier_remove','luna','axe',stun,0,.6,null,beam,15,null],
  [143,4.767,'modifier_remove','luna','luna',night,0,-1,null,eclipse,15,null],
  [180,6,'modifier_add','luna','luna',night,0,-1,null,eclipse,15,null],
  [210,7,'modifier_remove','luna','luna',shield,0,5,null,orbit,15,null]];
 const legacy=load(old);
 assert.equal(hits(legacy.at(1),eclipse).length,1);
 assert.equal(hits(legacy.at(1.8),beam).length,1);
 assert.deepEqual(marks(legacy.at(1.8)),[[1,'0.6']]);
 assert.equal(zones(legacy.at(2.3)).length,2);
 assert.equal(hits(legacy.at(2.3)).length,0);
 assert.equal(zones(legacy.at(6.5),eclipse).length,0);
}
const ids=['9165559999','9166639742','9166799984','9166999993','9167179997','9167618065',
 '9167749591','9168509880','9168539206','9169723650','9169799833','9169987940'];
const extras=['9168402863','9169282064'];
function acceptance(id,{at,slot,index},events){
 if(id==='9165559999'){
  const axe=slot('axe'),p=index.p;
  assert.equal(passive(at(91.233)).length,0);
  p.skillMode='all';
  assert.ok(passive(at(91.233)).length);
  assert.ok(at(91.233).hits.some(h=>h.key===glaive&&h.at===91233&&h.target===axe));
  p.skillMode='none';p.overrides['skill:'+glaive]=true;
  assert.ok(passive(at(91.233)).length);assert.equal(zones(at(1003.533)).length,0);
  p.skillMode='default';delete p.overrides['skill:'+glaive];
  assert.equal(zones(at(519.032)).length,0);
  for(const t of [519.033,519.867,521.533,522.167]){
   const s=at(t);
   assert.equal(zones(s,eclipse)[0].radius,675);
   assert.deepEqual(Array.from(hits(s),h=>[h.key,h.target,h.amount]),[[t===519.867?beam:eclipse,axe,161]]);
   assert.deepEqual(marks(s),t===519.867?[[axe,'0.6']]:[]);
  }
  assert.equal(hits(at(520.3)).length,0);
  assert.deepEqual(marks(at(520.466)),[[axe,'0.1']]);
  assert.deepEqual(marks(at(520.467)),[]);
  assert.equal(zones(at(522.799),eclipse).length,1);
  assert.equal(zones(at(522.8),eclipse).length,0);
  assert.equal(zones(at(999.799),orbit).length,0);
  const opened=zones(at(999.8),orbit)[0],mid=zones(at(1003.533),orbit)[0];
  assert.deepEqual([opened.radius,opened.remaining,mid.radius,mid.remaining],[230,5000,452,1267]);
  assert.notDeepEqual(point(opened),point(mid));
  assert.deepEqual(marks(at(1003.533)),[[axe,'0.6']]);
  assert.equal(hits(at(1003.533),beam)[0].target,axe);
  assert.equal(zones(at(1004.8),orbit).length,0);
 }
 if(id==='9166639742'){
  assert.equal(zones(at(1431.333),eclipse).length,1);
  assert.equal(zones(at(1431.999),orbit).length,0);
  assert.equal(zones(at(1432),orbit)[0].remaining,8000);
  for(const [time,name] of [[1431.333,'tidehunter'],[1431.967,'rattletrap'],[1432.567,'tidehunter'],
   [1433.2,'jakiro'],[1433.833,'jakiro'],[1435.067,'jakiro'],[1435.7,'earthshaker']]){
   const s=at(time);
   assert.deepEqual(Array.from(hits(s),h=>[h.key,h.target]),[[eclipse,slot(name)]]);
   assert.deepEqual(marks(s),[]);
  }
  for(const t of [1434.467,1436.333])assert.equal(hits(at(t)).length,0); // creeps
  assert.equal(zones(at(1433.2),eclipse)[0].remaining,3758);
  assert.equal(zones(at(1433.2),orbit)[0].remaining,6800);
  assert.equal(zones(at(1436.966)).length,2);
  assert.deepEqual(Array.from(zones(at(1436.967)),m=>m.key),[orbit]);
  assert.equal(zones(at(1440)).length,0);
 }
 if(id==='9166799984'){
  const riki=slot('riki');
  assert.deepEqual(Array.from(hits(at(1480.8),beam),h=>[h.target,h.amount]),[[riki,207]]);
  assert.deepEqual(marks(at(1480.832)),[[riki,'0.6']]);
  assert.deepEqual(marks(at(1480.833)),[]);
  assert.equal(hits(at(1480.833),beam).length,0);
  const first=zones(at(2417.467),orbit)[0];
  assert.deepEqual(point(first),[12160,22378]);assert.equal(first.radius,452);
  assert.deepEqual(point(zones(at(2417.467),eclipse)[0]),point(first));
  assert.deepEqual(Array.from(at(2417.467).casts.find(c=>c.key==='primal_beast_pulverize').aim),point(first));
  for(const time of [2417.467,2417.8,2418.434,2419.6]){
   const [x,y]=point(zones(at(time),orbit)[0]),[a,b]=index.hero(slot('primal_beast'),Math.round(time*1000),'all');
   assert.ok(Math.hypot(x-a,y-b)<331);
  }
  assert.equal(zones(at(2419.734)).length,0);
 }
 if(id==='9167179997'||id==='9168509880'||id==='9168402863'){
  const [t,target,one,two]=id==='9167179997'?[2296.834,'sand_king',189,189]:
   id==='9168509880'?[1974.833,'tiny',208,39]:[3684.3,'drow_ranger',242,242];
  const s=at(t);
  for(const [key,amount] of [[beam,one],[eclipse,two]]){
   const list=hits(s,key).filter(h=>h.target===slot(target)&&h.at===Math.round(t*1000));
   assert.equal(list.length,1);assert.equal(list[0].amount,amount);
  }
 }
 if(id==='9166999993'||id==='9168539206'){
  const [t,j,n]=id==='9166999993'?[1303.633,slot('slark'),185]:[1218.667,slot('bex'),148];
  assert.deepEqual(Array.from(hits(at(t),beam),h=>[h.target,h.amount]),[[j,n]]);
  assert.deepEqual(marks(at(t)),[]);
 }
 if(id==='9165893347'){
  const medusa=slot('medusa'),shaker=slot('earthshaker');
  const shots=t=>Array.from(hits(at(t),eclipse),h=>[h.at,h.target,h.amount,h.cast]);
  assert.deepEqual(shots(2113.599),[]);
  assert.deepEqual(shots(2113.6),[[2113600,medusa,5,-1]]);
  assert.deepEqual(shots(2113.633),[[2113600,medusa,5,-1],[2113633,medusa,5,-1]]);
  assert.deepEqual(shots(2113.86),[[2113633,medusa,5,-1]]);
  // Two distinct particles hit the very same hero on tick 106928.
  const pair=zones(at(3290.333),eclipse),double=[3290367,shaker,253,-1];
  assert.equal(pair.length,2);assert.notDeepEqual(point(pair[0]),point(pair[1]));
  assert.deepEqual(shots(3290.366),[]);
  assert.deepEqual(shots(3290.367),[double,double]);
  assert.deepEqual(marks(at(3290.367)),[]);
  assert.deepEqual(shots(3290.627),[]);
  assert.deepEqual(shots(3290.867),[[3290667,shaker,253,-1]]);
  assert.deepEqual(Array.from(hits(at(3290.867),beam),h=>[h.target,h.amount]),[[shaker,253]]);
  assert.deepEqual(marks(at(3290.867)),[[shaker,'1.1']]);
  assert.deepEqual(marks(at(3291.3)),[]);
  assert.equal(index.alive(shaker,3291300),false);
  assert.deepEqual(Array.from(zones(at(3293.5),eclipse),z=>z.cast),[pair[1].cast]);
  assert.equal(zones(at(3296),eclipse).length,0);
 }
 if(id==='9168562300'){
  const puck=slot('puck');
  // Puck dodges the wind-up with Phase Shift, then takes a later beam.
  const phase=events.filter(e=>e[4]==='puck'&&e[5]==='modifier_puck_phase_shift'&&
   (1193<=e[1]&&e[1]<=1196||1218<=e[1]&&e[1]<=1220));
  assert.deepEqual(phase.map(e=>[e[1],e[2]]),[[1193.533,'modifier_add'],[1195.433,'modifier_remove'],[1219.267,'modifier_add']]);
  for(const t of [1193.4,1193.533,1193.6,1194,1195.432,1195.433]){
   const s=at(t);
   assert.ok(!s.casts.some(c=>c.key===beam));
   assert.equal(hits(s,beam).length,0);
   assert.deepEqual(marks(s),[]);
  }
  assert.deepEqual(Array.from(hits(at(1198.467),beam),h=>[h.target,h.amount]),[[slot('monkey_king'),208]]);
  assert.equal(hits(at(1218.599),beam).length,0);
  assert.deepEqual(Array.from(hits(at(1218.6),beam),h=>[h.target,h.amount]),[[puck,21]]);
  assert.deepEqual(marks(at(1218.6)),[[puck,'0.6']]);
  assert.deepEqual(marks(at(1219.199)),[[puck,'0.1']]);
  assert.deepEqual(marks(at(1219.2)),[]);
  assert.deepEqual(marks(at(1219.267)),[]);
  // The carrier dies one tick before the particle vanishes. Orbit is on Luna.
  const seer=slot('dark_seer'),before=at(3249.566),last=zones(before,eclipse)[0];
  assert.equal(last.target,seer);
  assert.deepEqual(point(last),Array.from(index.hero(seer,3249566,'all')));
  assert.equal(last.remaining,1026);
  assert.equal(zones(before,orbit)[0].target,slot('luna'));
  assert.ok(!index.alive(seer,3249567));
  for(const t of [3249.567,3249.599,3249.6]){
   assert.deepEqual(Array.from(zones(at(t)),z=>z.key),[orbit]);
  }
 }
 if(id==='9168988955'){
  const targets=[slot('techies'),slot('void_spirit'),slot('juggernaut')];
  const first=at(2442.134),later=at(2442.267),triple=hits(first,beam);
  assert.equal(hits(at(2442.133),beam).length,0);
  assert.equal(new Set(triple.map(h=>h.cast)).size,1);
  assert.deepEqual(Array.from(triple,h=>[h.target,h.amount]).sort(),targets.map((j,i)=>[j,[204,194,241][i]]));
  assert.deepEqual(marks(first),targets.map(j=>[j,'1.1']));
  assert.deepEqual(marks(later),targets.slice(1).map(j=>[j,'1.0']));
  assert.deepEqual(Array.from(hits(later,eclipse),h=>[h.target,h.amount]),[[slot('void_spirit'),194]]);
  assert.deepEqual(marks(at(2443.266)),targets.slice(1).map(j=>[j,'0.1']));
  assert.deepEqual(marks(at(2443.267)),[]);
 }
 if(id==='9167749591'){
  assert.deepEqual(marks(at(0)),[[slot('bex'),'0.4']]);
  assert.deepEqual(marks(at(.466)),[[slot('bex'),'0.1']]);
  assert.deepEqual(marks(at(.467)),[]);
  assert.equal(hits(at(0),beam).length,0);
  assert.equal(hits(at(2036.6),eclipse).filter(h=>h.at===2036600).length,0);
  assert.equal(hits(at(2476.933)).length,0);
  // A 3-point deferred loss and a 54-point impact share one tick and victim.
  const same=hits(at(2614),eclipse).filter(h=>h.at===2614000&&h.target===slot('dawnbreaker'));
  assert.deepEqual(Array.from(same,h=>h.amount),[54]);
 }
 if(id==='9169723650'){
  const s=at(1749.4);
  assert.ok(s.actions.some(a=>a.key==='item_sphere'&&a.actor===slot('ember_spirit')));
  assert.equal(hits(s,beam).length,0);
  assert.deepEqual(marks(s),[]);
 }
 if(id==='9167618065'){
  const s=at(705.633);
  assert.deepEqual(Array.from(hits(s,eclipse),h=>[h.target,h.amount]),[[slot('legion_commander'),159]]);
  assert.equal(zones(s,eclipse).length,0);
  assert.equal(zones(at(706),eclipse).length,0);
  const dark=at(1997.5);
  assert.ok(dark.casts.some(c=>c.key==='lycan_howl'&&c.scope==='全图'));
  assert.equal(zones(dark,eclipse)[0].from,1996634);
  assert.equal(zones(at(2004.133),eclipse).length,1);
  assert.equal(zones(at(2004.134),eclipse).length,0); // temporary night lasts longer
 }
 if(id==='9168402863'){
  const ground=zones(at(1374.333),eclipse)[0];
  assert.equal(ground.target,null);
  assert.ok(Math.hypot(ground.point[0]-8248.675,ground.point[1]-14888.049)<.01);
  assert.deepEqual(point(zones(at(1376),eclipse)[0]),point(ground));
  const ally=zones(at(2082.8),eclipse)[0];
  assert.equal(ally.target,slot('pudge'));
  assert.deepEqual(point(ally),Array.from(index.hero(slot('pudge'),2082800,'all')));
  assert.notDeepEqual(point(zones(at(2085),eclipse)[0]),point(ally));
  assert.equal(zones(at(3167.3),eclipse)[0].target,slot('luna'));
 }
 if(id==='9167910844'){
  // Pendulum deductions keep the original ability name. Four of the
  // ticks occur inside Eclipse but have no new beam impact on Ringmaster.
  for(const [start,amount,counts] of [[2682167,7,[3,4,4,3]],[3105933,9,[1,1,1,1,1,1]]]){
   for(const [i,count] of counts.entries()){
    const ms=start+1000*i,rows=events.filter(e=>e[4]==='ringmaster'&&!e[11]&&Math.round(e[1]*1000)===ms);
    assert.equal(rows.filter(e=>e[2]==='damage'&&e[3]==='luna'&&e[5]===beam&&e[6]===amount).length,count);
    if(i===counts.length-1)assert.ok(rows.some(e=>e[2]==='death'));
    else assert.ok(rows.some(e=>e[2]==='modifier_stack_event'&&e[5]==='modifier_item_prophets_pendulum'));
    assert.equal(zones(at(ms/1000),eclipse).length,start===2682167?1:0);
    for(const side of ['all','rad','dire'])
     assert.ok(!hits(at(ms/1000,side)).some(h=>h.at===ms&&h.target===slot('ringmaster')));
   }
  }
  assert.deepEqual(marks(at(2465.966)),[[slot('omniknight'),'0.5']]);
  assert.deepEqual(marks(at(2465.967)),[]);
  for(const [t,damage,clock,stop] of [[2085.933,195,'0.6',2086.533],[4280.167,169,'1.4',4281.567]]){
   const s=at(t);
   assert.deepEqual(Array.from(hits(s,beam),h=>[h.actor,h.target,h.amount]),[[slot('antimage'),slot('luna'),damage]]);
   assert.deepEqual(marks(s),[[slot('luna'),clock]]);
   assert.deepEqual(marks(at(stop)),[]);
   assert.equal(s.hits.filter(h=>h.key===beam).length,1);
  }
  assert.equal(zones(at(4200.866),eclipse).length,1);
  assert.deepEqual(Array.from(zones(at(4200.867),eclipse),z=>z.remaining).sort(),[3533,7500]);
  for(const t of [4200.867,4201.3])
   assert.ok(hits(at(t)).every(h=>h.at<Math.round(t*1000))); // Ringmaster's double
  assert.equal(hits(at(4201.3)).length,0);
  assert.equal(zones(at(4204.399),eclipse).length,2);
  assert.equal(zones(at(4204.4),eclipse).length,1);
  assert.equal(zones(at(4208.3),eclipse).length,0);
 }
 if(id==='9169282064'){
  for(const t of [644.367,947.033]){
   const s=at(t);
   assert.deepEqual(Array.from(hits(s,beam),h=>[h.target,h.amount]),[[slot('pudge'),undefined]]);
   assert.deepEqual(marks(s),[[slot('pudge'),'0.6']]);
  }
  for(const t of [3104.6,3123.5]){
   assert.equal(hits(at(t),beam).length,0);
   assert.deepEqual(marks(at(t)),[]);
  }
  for(const t of [3104.6,3123.534,3690.067])
   assert.ok(at(t).actions.some(a=>a.key==='item_sphere'&&a.actor===slot('queenofpain')));
  assert.deepEqual(Array.from(hits(at(3690.067),beam),h=>h.target),[slot('phantom_lancer')]);
  assert.deepEqual(marks(at(3690.067)),[[slot('phantom_lancer'),'1.1']]);
  const s=at(3319.167),targets=[slot('skeleton_king'),slot('pudge')];
  assert.deepEqual(Array.from(hits(s,beam),h=>h.target).sort(),targets);
  assert.deepEqual(marks(s),[[slot('pudge'),'1.1']]); // Skeleton King has debuff immunity
  assert.deepEqual(marks(at(3320.3)),[]);
  assert.deepEqual(marks(at(3825.8)),[[slot('hoodwink'),'1.1']]);
  assert.deepEqual(marks(at(3826.467)),[[slot('hoodwink'),'0.4'],[slot('pudge'),'0.4']]);
  const both=[slot('phantom_lancer'),slot('pudge')];
  assert.deepEqual(Array.from(hits(at(3978.333),beam),h=>h.target).sort(),both);
  assert.deepEqual(marks(at(3978.333)),both.map(j=>[j,'1.1']));
  assert.deepEqual(marks(at(3978.534)),[[slot('pudge'),'0.9']]);
  assert.deepEqual(marks(at(3979.433)),[]);
  const creep=zones(at(4194.7),eclipse)[0];
  assert.equal(creep.target,-1);assert.equal(creep.owner,5393577);
  assert.notDeepEqual(point(creep),point(zones(at(4195.5),eclipse)[0]));
 }
}
function audit(dir,matches=ids){
 const totals={active:0,orbits:0,eclipses:0,flights:0,orbitZones:0,ordinary:0,ground:0,self:0,ally:0,
  unit:0,instant:0,orbitHits:0,beamHits:0,eclipseHits:0,stuns:0,unpaired:0,short:0,checks:0};
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,j=d.heroNames.indexOf('luna');
  assert.equal(b.diagnostics.lunaEvidence,1);
  const model=load(d),{at,index}=model,types=new Map(),moments=new Set();
  const mark=(...ts)=>{for(const t of ts)if(t>0){moments.add(t-1);moments.add(t)}};
  for(const [i,c] of b.casts.entries()){
   if(c[2]!==j||c[10]&(1|32))continue;
   const key=b.names[c[1]];
   if(key===beam)totals.active++;else if(key===orbit)totals.orbits++;else if(key===eclipse)totals.eclipses++;else continue;
   types.set(i,key);mark(c[0]);
  }
  for(const f of b.flights)if(b.names[f[2]]===glaive)totals.flights++;
  const intervals=new Map();
  for(const z of b.regions){
   const key=types.get(z[2]),c=b.casts[z[2]];
   if(!key)continue;
   const info=id+' '+key+' '+z[0];
   assert.ok(!intervals.has(z[2]),info+' duplicate');
   intervals.set(z[2],z);
   assert.ok(z[0]===c[0]&&z[1]>z[0]&&z[15]>0&&(z[9]&7)===7,info);
   mark(z[0],z[1],Math.floor((z[0]+z[1])/2));
   if(key===orbit){
    totals.orbitZones++;
    assert.equal(z[6],200);assert.equal(z[3],c[5]);
    assert.equal(z[7],4000+1000*c[9],info);
    assert.ok(z[12].length>=4&&z[12].length%4===0,info);
    let previous=0;
    for(let i=0;i<z[12].length;i+=4){
     const t=z[12][i],outer=z[12][i+3];
     assert.ok(t>=z[0]&&t<z[1]&&outer>previous&&outer<=452,info+' '+outer);
     previous=outer;
    }
    if(previous<452)totals.short++;
   }else{
    assert.equal(key,eclipse);assert.equal(z[6],675);
    if(!(c[10]&2)){totals.ordinary++;assert.ok(z[9]&32);assert.equal(z[3],c[5]);}
    else if(!(z[9]&32))totals.ground++;
    else if(z[3]===c[5])totals.self++;
    else if(c[3]>=0)totals.ally++;
    else totals.unit++;
   }
   assert.equal(zones(at(z[1]/1000)).some(m=>m.cast===z[2]),false,info+' not removed');
  }
  for(const h of b.hits){
   if(h[2]!==j||h[3]<0||!(h[9]>0)||h[12]&(32|128))continue;
   if(b.names[h[1]]===orbit)totals.orbitHits++;
   if(b.names[h[1]]!==beam)continue;
   const ambiguous=h[13]===-1&&h[12]&(1<<27);
   const k=ambiguous?eclipse:types.get(h[13]);
   if(!k){totals.unpaired++;continue}
   if(k===beam){
    assert.equal(b.casts[h[13]][0],h[0]);totals.beamHits++;
   }else{
    assert.equal(k,eclipse);totals.eclipseHits++;
    const z=intervals.get(h[13]);
    if(ambiguous)assert.ok([...intervals.values()].filter(r=>types.get(r[2])===eclipse&&r[0]<=h[0]&&h[0]<r[1]).length>1);
    else if(z)assert.ok(z[0]<=h[0]&&h[0]<z[1],id+' late impact '+h[0]);
    else{
     const events=d.events.filter(e=>e[0]===h[7]&&e[5]===night&&e[3]==='luna');
     assert.ok(events.some(e=>e[2]==='modifier_add')&&events.some(e=>e[2]==='modifier_remove'));
     assert.equal(b.casts[h[13]][0],h[0]);totals.instant++;
    }
   }
   const flashes=hits(at(h[0]/1000),k).filter(m=>m.at===h[0]&&m.target===h[3]&&m.cast===h[13]);
   const expected=ambiguous?b.hits.filter(r=>r[0]===h[0]&&r[1]===h[1]&&r[2]===j&&r[3]===h[3]&&
    r[13]===-1&&r[12]&(1<<27)).map(r=>r[9]):[h[9]];
   assert.deepEqual(Array.from(flashes,m=>m.amount).sort(),expected.sort(),id+' '+k+' '+h[0]+' '+d.heroNames[h[3]]);
   mark(h[0],h[0]+260);
  }
  for(const l of b.links)if(l[3]===j&&b.names[l[8]]===beam&&b.names[l[2]]===stun){
   assert.ok(l[5]>0&&l[9]>=l[0]&&l[10]>0&&l[12]!==undefined,id+' '+l);
   totals.stuns++;mark(l[0],l[9]);
  }
  for(const t of moments)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side),team=side==='rad'?2:3;
   totals.checks++;
   assert.ok(!s.hits.some(h=>h.actor===j&&[beam,eclipse,orbit].includes(h.key)&&!h.luna));
   assert.ok(!s.areas.some(z=>z.actor===j&&[orbit,eclipse].includes(z.key)&&!z.luna));
   assert.ok(!s.hits.some(h=>h.actor===j&&h.key===orbit));
   for(const z of zones(s)){
    const row=intervals.get(z.cast);
    assert.ok(row&&row[0]<=t&&t<row[1]);
    if(z.target!=null&&z.target>=0){
     assert.deepEqual(point(z),Array.from(index.hero(z.target,t,side)));
    }else assert.ok(side==='all'||d.teams[j]===team,id+' hidden center '+t);
    assert.equal(z.remaining,Math.max(0,row[0]+row[7]-t));
   }
   for(const h of hits(s)){
    assert.ok(h.at<=t&&t<h.at+260&&h.target>=0);
    if(side!=='all'&&index.alive(h.target,t))assert.ok(index.hero(h.target,t,side),id+' hidden beam '+t);
   }
  }
  acceptance(id,model,d.events);
  console.log(id,'ok');
 }
 console.log(totals);return totals;
}
module.exports={synthetic,audit};
if(require.main===module){
 synthetic();
 if(process.argv[2]){
  const m=audit(process.argv[2]);
  assert.deepEqual([m.active,m.orbits,m.eclipses,m.flights],[400,173,72,45346]);
  assert.deepEqual([m.orbitZones,m.ordinary,m.ground,m.short,m.instant],[173,71,0,1,1]);
  assert.deepEqual([m.beamHits,m.eclipseHits,m.stuns,m.unpaired,m.orbitHits],[285,323,266,88,1263]);
  if(process.argv[3]){
   const x=audit(process.argv[3],extras);
   assert.deepEqual([x.ordinary,x.ground,x.self,x.ally,x.unit],[13,14,7,1,1]);
   assert.deepEqual([x.active,x.orbits,x.eclipses,x.beamHits,x.eclipseHits,x.stuns,x.orbitHits],[134,79,36,96,198,100,310]);
   const r=audit(process.argv[3],['9167910844']);
   assert.equal(r.unpaired,20);
   assert.deepEqual([r.active,r.orbits,r.eclipses,r.beamHits,r.eclipseHits,r.stuns,r.orbitHits],[46,37,13,25,55,26,192]);
   const t=audit(process.argv[3],['9168988955']);
   assert.deepEqual([t.active,t.orbits,t.eclipses,t.beamHits,t.eclipseHits,t.stuns,t.orbitHits],[74,33,18,64,123,67,154]);
   assert.deepEqual([t.ordinary,t.ground,t.unpaired],[10,8,0]);
   const p=audit(process.argv[3],['9168562300']);
   assert.deepEqual([p.active,p.orbits,p.eclipses,p.beamHits,p.eclipseHits,p.stuns,p.orbitHits],[40,51,19,36,105,39,233]);
   assert.deepEqual([p.ordinary,p.ground,p.self,p.ally,p.unit,p.unpaired],[5,2,5,7,0,0]);
   const z=audit(process.argv[3],['9165893347']);
   assert.deepEqual([z.active,z.orbits,z.eclipses,z.beamHits,z.eclipseHits,z.stuns,z.orbitHits],[53,85,45,48,370,45,87]);
   assert.deepEqual([z.ordinary,z.ground,z.self,z.ally,z.unit,z.unpaired],[3,39,0,3,0,0]);
  }
 }
 console.log('Luna OK');
}
