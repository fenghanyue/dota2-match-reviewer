'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {fixture}=require('../../../scripts/battle-tests/records.cjs'),{load}=require('../../../scripts/battle-tests/player.cjs');
const image='terrorblade_conjure_image',reflect='terrorblade_reflection',meta='terrorblade_metamorphosis',
 sunder='terrorblade_sunder',wave='terrorblade_terror_wave',form='modifier_'+meta;
const badge=(s,j,detail)=>s.badges.get(j)?.find(m=>m.detail==='tb-'+detail);
const areas=(s,key)=>s.areas.filter(a=>a.key===key);
function synthetic(){
 const d=fixture(['terrorblade','lion','axe'],[image,reflect,meta,sunder,wave,
  form+'_transform_aura',form,'modifier_terrorblade_reflection_slow','modifier_terrorblade_fear',
  'item_black_king_bar','modifier_black_king_bar_immune']);
 const b=d.battle;
 const cast=(t,id,j=-1,target=0,flags=0)=>[t,id,0,j,15,500,600+id,target,t/10,1,flags,target?6:8,0,12000,13000,t/10,0,0,0,t];
 b.casts=[cast(100,4),cast(300,1),cast(600,3,1,501),cast(800,3,-1,902,128),cast(2500,3,2,502)];
 b.regions=[[300,300,1,0,12100,13000,400,0,15,2057,300,[],[],0,300,0],
  [700,700,0,500,12000,13000,1600,1600,15,2057,700,[],[],1,700,0]];
 b.replicas=[
  [100,1500,0,0,0,902,49,0,500,-1,[100,12000,13000,3215,1000,12400,13000,1615,1200,12500,13000,1605]],
  [1500,3000,0,0,0,902,50,0,500,-1,[1500,12100,13000,3215]],
  [200,1200,0,0,0,903,51,-1,500,-1,[200,12000,13000,3215]]
 ];
 b.links=[
  [100,0,5,0,0,7,500,500,2,1500,1400,602,15],
  [450,0,6,0,0,8,500,500,2,1650,0,602,15],
  [500,-1,6,-1,0,9,902,902,2,850,0,612,15],
  [1100,-1,6,-1,0,10,902,902,2,1500,0,612,15],
  [300,1,7,0,0,11,501,500,1,1300,7000,601,15],
  [300,2,7,0,0,12,502,500,1,2500,5000,601,15],
  [900,1,8,0,0,13,501,500,4,1900,2000,604,15],
  [1200,2,8,0,0,14,502,500,4,2400,2000,604,15],
  [1000,1,10,1,0,15,501,501,9,1100,100,609,15]
 ];
 b.life[2]=[0,1,1800,0];
 b.sunders=[[600,2,501,0,15,15,251,1000,1600,2000,1000,1000,251,1000],
  [800,3,902,49,15,15,0,1000,350,1000,200,500,250,500]];
 const {at,index,run}=load(d);
 // Two models can occupy a point. Only the image has its own form interval.
 assert.equal(at(.499).replicas.length,2);
 assert.ok(!at(.499).replicas[0].meta);
 assert.ok(at(.5).replicas[0].meta);
 assert.ok(!at(.5).replicas[1].meta);
 assert.equal(at(.5).replicas[1].key,undefined);
 assert.ok(!at(.85).replicas[0].meta);
 assert.equal(at(1).replicas[0].hp,50);
 assert.ok(at(1.1).replicas[0].meta);
 assert.ok(!at(1.5).replicas[0].meta);
 assert.ok(!badge(at(.449),0,'form'));
 assert.equal(badge(at(.45),0,'form').remaining,'1.1');
 assert.equal(badge(at(1.5),0,'form').remaining,null);
 assert.ok(!badge(at(1.65),0,'form'));
 assert.ok(at(.7,'dire').replicas.every(q=>q.anonymous&&!q.meta&&!q.handle&&!q.key));
 assert.ok(!badge(at(.7,'dire'),0,'form'));
 assert.equal(at(1.2,'dire').replicas.length,0);
 assert.equal(areas(at(.3),reflect).length,1);
 assert.equal(badge(at(.3),1,'slow').remaining,'7.0');
 assert.equal(badge(at(.3),2,'slow').remaining,'5.0');
 assert.ok(!badge(at(1),1,'slow')&&!badge(at(1),1,'fear'));
 assert.ok(badge(at(1.1),1,'slow')&&badge(at(1.1),1,'fear'));
 assert.ok(!badge(at(1.3),1,'slow')&&badge(at(1.3),1,'fear'));
 assert.ok(!badge(at(1.8),2,'slow')&&!badge(at(1.8),2,'fear'));
 assert.ok(!areas(at(.699),wave).length);
 assert.equal(areas(at(1.5),wave)[0].phase,.5);
 assert.ok(!areas(at(2.3),wave).length);
 assert.equal(at(.599).sunders.length,0);
 assert.deepEqual(Array.from(at(.6).sunders[0].source.health),[25,80]);
 assert.equal(at(.8).sunders.length,2);
 assert.equal(at(.8).sunders[1].source.health,null);
 assert.equal(at(.8).sunders[1].dest.handle,902);
 assert.deepEqual(Array.from(at(.8).sunders[1].dest.health),[40,50]);
 assert.equal(at(1.2,'rad').sunders[0].dest,null);
 assert.equal(at(.8,'dire').sunders[0].source,null);
 assert.equal(at(.8,'dire').sunders.length,1);
 assert.equal(at(1.5).sunders[1].dest,null);
 assert.equal(at(1.8).sunders.length,1);
 assert.equal(at(2).sunders.length,0);
 // A blocked cast without settlement keeps only the caption.
 assert.ok(at(2.5).casts.some(c=>c.key===sunder&&!c.aim));
 assert.equal(at(2.5).sunders.length,0);
 run("BattleIndex.select(battle.p,'skill','none')");
 const off=at(.91);
 assert.equal(off.replicas.length+off.areas.length+off.sunders.length,0);
 assert.ok(!badge(off,0,'form')&&!badge(off,1,'fear')&&!badge(off,1,'slow'));
 index.p.overrides['skill:'+wave]=true;
 assert.ok(badge(at(.91),1,'fear')&&!badge(at(.91),1,'slow'));
 run("BattleIndex.select(battle.p,'skill','all')");
 assert.ok(badge(at(.91),1,'slow')&&badge(at(.91),1,'fear'));
 assert.equal(at(.8).sunders.length,2);
 b.sunders[0][2]=502;assert.throws(()=>load(d),/sunders/);
 delete b.sunders;delete b.replicas;assert.equal(load(d).at(.8).sunders.length,0);
}
function checkPair(scene,pre,post){
 assert.equal(scene.sunders.length,1);
 const cue=scene.sunders[0];
 assert.deepEqual(Array.from(cue.source.health),pre);
 assert.deepEqual(Array.from(cue.dest.health),post);
 assert.ok(scene.casts.filter(c=>c.key===sunder).every(c=>!c.aim));
 return cue.dest;
}
function real(dir,ids){
 if(!ids.length)ids=['9169469888','9167119976','9166599965','9170099979'];
 for(const id of ids){
  const d=JSON.parse(require('node:fs').readFileSync(path.resolve(dir,id+'.json'))),b=d.battle;
  const j=d.heroNames.indexOf('terrorblade'),{at,run,index}=load(d);
  const casts=key=>b.casts.filter(c=>c[2]===j&&b.names[c[1]]===key);
  const images=b.replicas.filter(r=>r[3]===j&&b.names[r[7]]===image);
  const count=key=>b.regions.filter(r=>b.casts[r[2]][2]===j&&b.names[b.casts[r[2]][1]]===key).length;
  const exchanges=b.sunders.filter(r=>b.casts[r[1]][2]===j);
  assert.equal(images.length,casts(image).length,id+' image births');
  assert.equal(count(wave),casts(wave).length,id+' wave origins');
  assert.equal(exchanges.length,casts(sunder).length,id+' Sunder confirmations');
  for(const m of b.links)if(m[3]===j&&b.names[m[2]]==='modifier_terrorblade_reflection_slow'){
   const found=b.regions.some(r=>{
    const c=b.casts[r[2]];
    return c[2]===j&&b.names[c[1]]===reflect&&c[6]===m[11]&&Math.abs(m[0]-r[0])<=70;
   });
   assert.ok(found,id+' recipient without a confirmed Reflection '+m[0]);
  }
  for(const r of images){
   assert.equal(r[2],j);
   assert.ok(r[10].length>=4);
   assert.ok(casts(image).some(c=>c[5]===r[8]&&Math.abs(c[0]-r[0])<=70),id+' unbound image '+r[0]);
  }
  for(const r of exchanges){
   const c=b.casts[r[1]],s=at(r[0]/1000);
   assert.equal(b.names[c[1]],sunder);
   assert.ok(r.slice(6).every(x=>x>0),id+' incomplete Sunder '+r[0]);
   assert.ok(s.sunders.some(m=>m.cast===r[1]&&m.source?.actor===j),id+' missing exchange '+r[0]);
   if(r[3])assert.ok(images.some(q=>q[5]===r[2]&&q[6]===r[3]&&q[0]<=r[0]&&r[0]<q[1]));
  }
  if(id==='9169469888'){
   const first=s=>s.replicas.find(q=>q.handle===12356013);
   assert.equal(first(at(126.8)).key,image);
   assert.equal(first(at(126.8)).hp,100);
   assert.notDeepEqual(first(at(126.8)).point,first(at(130.934)).point);
   assert.ok(!first(at(130.934)).meta&&!badge(at(130.934),j,'form'));
   assert.equal(badge(at(131.3),j,'form').remaining,'34.6');
   assert.ok(first(at(131.3)).meta);
   assert.equal(at(150.3).replicas.filter(q=>q.meta).length,2);
   assert.equal(first(at(160.8)),undefined);
   assert.equal(badge(at(165.933),j,'form').remaining,null);
   assert.ok(!badge(at(166.067),j,'form')&&!at(166.067).replicas.some(q=>q.meta));
   assert.equal(at(1547.166).sunders.length,0);
   assert.equal(checkPair(at(1547.167),[37,100],[100,36]).actor,7);
   assert.equal(at(1547.167,'rad').sunders.length,0);
   assert.equal(checkPair(at(1547.167,'dire'),[37,100],[100,36]).actor,7);
   assert.equal(at(1548.367).sunders.length,0);
   const circle=areas(at(1553.4),reflect);
   assert.equal(circle.length,1);assert.equal(circle[0].radius,400);
   assert.deepEqual(Array.from(circle[0].point),[21188.416,11207.053]);
   for(const k of [0,2,3]){
    assert.equal(badge(at(1553.4),k,'slow').remaining,'5.0');
    assert.ok(!badge(at(k?1556.2:1558.4),k,'slow'));
   }
   assert.equal(at(1553.4).replicas.length,0);
   assert.equal(checkPair(at(1748.467),[100,65],[65,100]).actor,1);
   assert.equal(areas(at(1749.132),wave).length,0);
   const front=areas(at(1749.3),wave)[0];
   assert.equal(front.radius,1600);assert.equal(front.phase,167/1600);
   assert.deepEqual(Array.from(front.point),[13784.285,10469]);
   assert.ok(!badge(at(1749.299),1,'fear'));
   assert.equal(badge(at(1749.3),1,'fear').remaining,'2.0');
   assert.ok(!badge(at(1749.966),3,'fear'));
   assert.equal(badge(at(1749.967),3,'fear').remaining,'2.0');
   assert.equal(at(1750.4).replicas.filter(r=>r.meta).length,3);
   assert.ok(badge(at(1750.4),1,'fear')&&badge(at(1750.4),1,'slow'));
   assert.equal(areas(at(1750.733),wave).length,0);
   assert.equal(badge(at(1748.533),j,'form').remaining,'63.8');
   assert.ok(!badge(at(1834.3),j,'form'));
   assert.equal(badge(at(1834.667),j,'form').remaining,'14.6');
   assert.equal(badge(at(1849.3),j,'form').remaining,null);
   assert.ok(!badge(at(1849.4),j,'form'));
   assert.equal(at(2056.8).sunders.length,0);
   assert.equal(checkPair(at(2056.834),[29,90],[90,28]).actor,5);
   assert.equal(b.casts[at(2056.834).sunders[0].cast][8],68504);
   run("BattleIndex.select(battle.p,'skill','all')");
   assert.equal(areas(at(1553.4),reflect).length,1);
   assert.equal(areas(at(1750.4),wave).length,1);
   index.p.overrides['skill:'+image]=false;
   assert.equal(at(1750.4).replicas.length,0);
   assert.ok(badge(at(1750.4),j,'form'));
  }else if(id==='9167119976'){
   const s=at(2267.533);
   assert.equal(s.replicas.length,3);
   assert.equal(checkPair(s,[13,25],[25,25]).handle,8063313);
   assert.ok(s.replicas.some(r=>r.handle===8063313&&r.serial===81153&&r.hp===25));
   assert.equal(at(2267.533,'dire').sunders.length,0);
  }else if(id==='9166599965'){
   assert.ok(!badge(at(255.7),j,'form')&&badge(at(256.067),j,'form'));
   assert.ok(at(258.067).replicas.some(q=>q.handle===1509537&&q.meta));
   assert.equal(checkPair(at(1139.667),[24,99],[100,35]).actor,6);
  }else if(id==='9170099979'){
   assert.equal(images.length,78);
   assert.equal(at(31.8).replicas.filter(r=>r.key===image).length,1);
   assert.ok(badge(at(113.5),j,'form'));
   assert.equal(at(594.333).sunders[0].dest.actor,8);
  }else throw Error('Unknown sample '+id);
  console.log(id,'Reflection centers/casts',count(reflect)+'/'+casts(reflect).length,
   'images',images.length,'other copies',b.replicas.filter(r=>r[3]===j&&r[7]===-1).length,
   'Metamorphosis',casts(meta).length,'Sunder pairs/casts',exchanges.length+'/'+casts(sunder).length,'waves',count(wave));
 }
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(process.argv[2],process.argv.slice(3))
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
