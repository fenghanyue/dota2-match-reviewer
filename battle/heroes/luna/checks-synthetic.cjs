'use strict';
module.exports=function synthetic(
 {fixture,load,assert,hits,eclipse,zones,orbit,point,beam,marks,stun,passive,glaive,night,shield}
){
 const d=fixture(),{at,index,run}=load(d),p=index.p;
 // Android opens these short extracts without calling packState first.
 // Luna is on the roster even though the only cast is Io's Tether.
 const sample=require('../../../scripts/fixtures/battle/connections.json').find(({replay})=>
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
 const {checkVision}=require('../../../scripts/check-battle-vision.cjs');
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
};
