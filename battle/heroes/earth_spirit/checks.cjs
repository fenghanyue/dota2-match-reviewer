'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const esStone='earth_spirit_stone_caller',esSmash='earth_spirit_boulder_smash',
 esRoll='earth_spirit_rolling_boulder',esGrip='earth_spirit_geomagnetic_grip',
 esMag='earth_spirit_magnetize',esPetrify='earth_spirit_petrify';
const esKinds=['modifier_'+esMag,'modifier_'+esGrip+'_debuff','modifier_earthspirit_petrify','modifier_stunned'];
const marks=(s,mode)=>[...s.earthSpiritStates.values()].filter(m=>mode==null||m.mode===mode);
const flows=(s,mode)=>s.earthSpiritFlows.filter(f=>mode==null||f.mode===mode);
const of=(rows,key)=>rows.filter(r=>r.key===key);
const plain=x=>JSON.parse(JSON.stringify(x));

function synthetic(){
 const names=[esStone,esSmash,esRoll,esGrip,esMag,esPetrify,'npc_dota_earth_spirit_stone'];
 const heroNames=['earth_spirit','lion','necrolyte','riki'],teams=[3,3,2,2];
 const cast=(t,k,j=-1,type=5,vis=15,tgtH=0)=>[t,names.indexOf(k),0,j,vis,10,51,tgtH,t/10|0,4,12,type,0,12000,13000,0,j<0?0:3,12500,13000,t];
 const frames=(esVis,necroVis)=>[
  [12000,13000,100,100,50,100,25,esVis,[],[]],
  [11600,13000,100,100,50,100,18,15,[],[]],
  [12600,13000,100,100,50,100,20,necroVis,[],[]],
  [12900,13100,100,100,50,100,20,15,[],[]]
 ];
 const stoneRegion=(from,end,castId,handle,x,y,changes=[])=>
  [from,end,castId,handle,x,y,0,60000,15,17,from,changes,[],0,from,0,0,0,from,-1,0,0,from,end,-1,names.indexOf('npc_dota_earth_spirit_stone')];
 const instantRing=(at,castId,owner,x,y,r,vis,flags)=>
  [at,at,castId,owner,x,y,r,0,vis,flags,at,[],[],0,at,at,0,0,at,-1,r,r,at,at,-1];
 const d={id:9576543299,duration:20,mapBuild:'dota_v7055',heroNames,teams,events:[
  // Verify slow and innate modifiers never clutter map badges
  [10,1.0,'modifier_add','earth_spirit','earth_spirit','modifier_earth_spirit_stone_caller_innate',1,-1,false,esStone,15,null],
  [11,1.1,'modifier_add','earth_spirit','necrolyte','modifier_earth_spirit_boulder_smash_debuff',1,4,false,esSmash,15,null],
  [51,5.1,'modifier_remove','earth_spirit','necrolyte','modifier_earth_spirit_boulder_smash_debuff',1,4,false,esSmash,15,null]
 ],
  frames:[[0,0,frames(15,15)],[150,5.0,frames(10,15)],[240,8.0,frames(15,15)]],
  battle:{version:1,names,casts:[
   /*0*/cast(500,esStone,-1,5,15),
   /*1*/cast(600,esStone,-1,5,15),
   /*2*/cast(900,esSmash,-1,5,15),           // point kick stone
   /*3*/cast(1400,esGrip,-1,5,15),           // pull stone back
   /*4*/cast(1800,esRoll,-1,5,15),           // roll + mid-roll stone + stun
   /*5*/cast(3000,esMag,-1,8,15),            // magnetize cast + lvl 25 self + refresh
   /*6*/cast(4000,esGrip,1,6,15,11),         // pull ally Lion
   /*7*/cast(5200,esRoll,-1,5,10),           // fogged prep-interrupted roll (Dire only)
   /*8*/cast(8200,esPetrify,0,6,15,10),      // self petrify
   /*9*/cast(8500,esSmash,-1,8,15),          // self-petrified kick (type=8)
   /*10*/cast(11000,esPetrify,-1,6,10,91),   // petrify stone remnant (in fog -> only Dire/all)
   /*11*/cast(12000,esSmash,3,6,15,13)       // unit-target enemy hero kick
  ],
   paths:heroNames.map(()=>[]),life:[[0,1],[0,1],[0,1,13500,0],[0,1]],
   regions:[
    stoneRegion(500,15000,0,91,12100,13000,[900,12100,13000,15,1300,12700,13000,15,1400,12700,13000,15,1750,12150,13000,15]),
    stoneRegion(600,14000,1,92,12350,13120),
    instantRing(3000,5,10,12000,13000,390,15,2|8|4|2048),
    instantRing(6500,5,92,12350,13120,640,15,2|8|4|2048|256),
    instantRing(10600,8,10,12800,13400,450,15,1|2|8|4|2048)
   ],
   flights:[],channels:[],links:[],globals:[],
   moves:[
    [4000,4500,6,1,11600,13000,11950,13000,15],
    [8500,10800,9,0,12000,13000,12900,13450,15],
    [12000,12600,11,3,12900,13100,13500,13100,15]
   ],
   hits:[
    // Periodic magnetize DoT must be suppressed on map
    [3500,names.indexOf(esMag),0,2,15,12600,13000,105,12,40,2,-1,0,-1],
    // Real Boulder Smash hit on enemy hero shows; illusion hit suppressed
    [1100,names.indexOf(esSmash),0,2,15,12600,13000,33,12,180,2,-1,0,-1],
    [1100,names.indexOf(esSmash),0,2,15,12600,13000,33,99,180,2,-1,32,-1],
    // Petrify explosion hit
    [10600,names.indexOf(esPetrify),0,2,15,12600,13000,318,12,300,2,-1,0,-1]
   ],
   earthSpiritStates:[
    // Magnetize on Necro: initial 3000..6500 (nominal 6000), refreshed at 6500..12500 (nominal 6000 -> total 9.5s!)
    [3000,6500,0,2,0,12,201,6000,15,15,0,[]],
    [6500,12500,0,2,0,12,201,6000,15,15,0,[]],
    // Lvl 25 Magnetize self on ES
    [3000,9000,0,0,0,10,202,6000,15,15,2,[]],
    // Direct silence on Riki + magnetize-propagated silence on Necro
    [4100,7100,1,3,0,13,203,3000,15,15,0,[]],
    [4100,7100,1,2,0,12,204,3000,15,15,1,[]],
    // Self petrify 8200..10600 (ends BEFORE self kick 8500..10800!)
    [8200,10600,2,0,0,10,205,2400,15,15,1,[]],
    // Stone remnant petrify 11000..13400 (in fog, mask=10 Dire only)
    [11000,13400,2,-1,0,91,206,2400,10,10,4,[11000,12150,13000,10]],
    // Rolling Boulder stone-enhanced stun on Necro (1800ms with stun talent)
    [2900,4700,3,2,0,12,207,1800,15,15,1,[]]
   ],
   earthSpiritFlows:[
    // Stone kick out 900..1350, then pull back 1400..1750
    [900,1350,2,1,0,91,0,0,0,15,12100,13000,12700,13000,[900,12100,13000,15,1150,12450,13000,15,1350,12700,13000,15]],
    [1400,1750,3,2,0,91,0,0,0,15,12700,13000,12150,13000,[1400,12700,13000,15,1600,12400,13000,15,1750,12150,13000,15]],
    // Rolling Boulder 1800..2900: 600ms prep (2400), mid-roll stone at 2550, hero hit at 2900
    [1800,2900,4,0,0,10,2400,2550,1,15,13000,13000,12350,13120,[1800,12000,13000,15,2450,12120,13000,15,2550,12300,13000,15,2900,12580,13000,15]],
    // Fogged prep-interrupted roll 5200..5600 (400ms < 600ms -> outcome=2, mask=10 Dire only)
    [5200,5600,7,0,0,10,5600,-1,2,10,12600,13000,0,0,[5200,12000,13000,10,5600,12000,13000,10]]
   ]
  }
 };
 const {at,index,run}=load(d);
 // 1. Stone Caller: 2 concurrent stones shown by default; slow/innate badges omitted
 assert.equal(of(at(.7).areas,esStone).length,2,'two concurrent stones visible by default');
 assert.equal(of(at(.7).casts,esStone).length,0,'stone cast caption suppressed');
 assert.equal(at(1.2).badges.size,0,'innate and smash slow badges omitted on map');
 // 2. Boulder Smash & Geomagnetic Grip stone trajectories (progressive, no future leak)
 const kMid=flows(at(1.16),1)[0];
 assert.ok(kMid&&kMid.handle===91&&kMid.points.length===2&&kMid.head[0]===12450,'progressive stone kick track');
 const pMid=flows(at(1.61),2)[0];
 assert.ok(pMid&&pMid.handle===91&&pMid.head[0]===12400,'progressive stone pull track');
 // Smash hits: real enemy hit kept once, illusion filtered
 assert.equal(of(at(1.15).hits,esSmash).length,1,'only real enemy hero hit kept');
 // 3. Rolling Boulder: 0.6s prep, mid-roll stone upgrade without future leak, stun countdown
 const rPrep=flows(at(2.0),0)[0];
 assert.ok(rPrep&&rPrep.phase==='prep'&&rPrep.prepRemaining===400&&!rPrep.enhanced&&rPrep.outcome===-1);
 const rBeforeStone=flows(at(2.5),0)[0];
 assert.ok(rBeforeStone&&rBeforeStone.phase==='roll'&&!rBeforeStone.enhanced&&!rBeforeStone.stonePoint,'no future stone leak');
 const rAfterStone=flows(at(2.6),0)[0];
 assert.ok(rAfterStone&&rAfterStone.enhanced&&rAfterStone.stonePoint[0]===12350,'enhanced after stoneAt');
 assert.equal(marks(at(2.95),3)[0].remaining,1750,'rolling boulder stun countdown');
 // Fogged prep-interrupted roll: hidden in Radiant, visible in Dire, prepRemaining never leaks 400ms early stop
 assert.equal(flows(at(5.3,'rad'),0).length,0,'fogged roll hidden from Radiant');
 const rIntPrep=flows(at(5.3,'dire'),0)[0];
 assert.equal(rIntPrep.prepRemaining,500,'prep countdown uses nominal 600ms, never previews early interrupt');
 assert.equal(flows(at(5.65,'dire'),0)[0].outcome,2,'prep interrupted outcome after stop');
 // 4. Geomagnetic Grip ally pull & silence (direct + magnetize-propagated)
 assert.ok(of(at(4.2).moves,esGrip)[0]?.ally,'ally Lion pull arrow');
 const silNecro=marks(at(4.2),1).find(m=>m.target===2),silRiki=marks(at(4.2),1).find(m=>m.target===3);
 assert.ok(silNecro&&(silNecro.flags&1)&&silNecro.label==='磁化沉默','magnetize-propagated silence');
 assert.ok(silRiki&&!(silRiki.flags&1)&&silRiki.label==='地磁沉默','direct grip silence');
 // 5. Magnetize: 390 cast ring, 640 spread ring, lvl 25 self-mag, no future refresh preview, >6s real duration, no DoT hits
 assert.ok(of(at(3.05).areas,esMag).some(z=>z.radius===390&&!z.secondary),'cast ring 390');
 assert.equal(of(at(3.55).hits,esMag).length,0,'magnetize periodic DoT suppressed');
 assert.ok(marks(at(3.2),0).some(m=>m.target===0&&(m.flags&2)&&m.label==='磁化自身'),'lvl 25 self-magnetize');
 assert.equal(marks(at(6.4),0).find(m=>m.target===2).remaining,2600,'before refresh: does not preview future refresh');
 assert.ok(!of(at(6.4).areas,esStone).find(z=>z.owner===92).magnetized,'stone not magnetized before spread');
 assert.ok(of(at(6.55).areas,esMag).some(z=>z.radius===640&&z.secondary),'stone spread ring 640');
 assert.ok(of(at(6.55).areas,esStone).find(z=>z.owner===92).magnetized,'stone glows after spread');
 assert.equal(marks(at(6.55),0).find(m=>m.target===2).remaining,5950,'countdown resets on actual refresh');
 assert.equal(marks(at(10.0),0).find(m=>m.target===2).remaining,2500,'Magnetize continues past base 6s');
 // Hero details packState also preserves refreshed Magnetize past 6s
 assert.match(run('seekTime=10.0;statusIcons(2)'),/磁化/);
 // 6. Petrify: self-petrify + self-kick (type=8) + mid-kick explosion at 10.6s while kick runs to 10.8s + stone petrify in fog
 assert.ok(marks(at(8.6),2).some(m=>m.target===0&&(m.flags&1)),'self petrify active');
 const selfKick=of(at(10.65).moves,esSmash)[0];
 assert.ok(selfKick&&selfKick.self&&selfKick.castType===8&&!selfKick.ended,'self-kick still moving when petrify explodes');
 assert.ok(of(at(10.65).areas,esPetrify).some(z=>z.radius===450&&z.point[0]===12800),'petrify 450 explosion at exact point');
 assert.equal(of(at(10.65).hits,esPetrify).length,1,'petrify explosion hit feedback');
 assert.equal(marks(at(11.5,'rad'),2).filter(m=>m.stone).length,0,'fogged petrified stone hidden from Radiant');
 assert.equal(marks(at(11.5,'dire'),2).filter(m=>m.stone).length,1,'petrified stone visible to Dire');
 // Unit-target enemy kick
 assert.ok(of(at(12.2).moves,esSmash)[0]?.castType===6&&!of(at(12.2).moves,esSmash)[0].ally,'unit-target enemy kick');
 // Determinism across seek/rewind
 const snap=JSON.stringify([marks(at(6.55)),flows(at(2.6)),of(at(10.65).areas,esPetrify)]);
 at(14.5);at(0.2);
 assert.equal(JSON.stringify([marks(at(6.55)),flows(at(2.6)),of(at(10.65).areas,esPetrify)]),snap,'seek/rewind deterministic');
 // Skill & layer filters
 index.p.overrides['skill:'+esMag]=false;
 assert.equal(marks(at(6.55),0).length,0,'skill filter hides magnetize states');
 assert.equal(of(at(6.55).areas,esMag).length,0,'skill filter hides magnetize ring');
 index.p.overrides['skill:'+esMag]=true;
 index.p.layers.flights=false;
 assert.equal(flows(at(2.6)).length,0,'flights layer hides roll & stone flows');
 assert.equal(of(at(4.2).moves,esGrip).length,0,'flights layer hides hero pull arrows');
 index.p.layers.flights=true;
 // Validation rejects malformed rows
 const bad1=plain(d);bad1.battle.earthSpiritStates[0][10]=2;assert.throws(()=>load(bad1),/earthSpiritStates/);
 const bad2=plain(d);bad2.battle.earthSpiritFlows[2][7]=2950;assert.throws(()=>load(bad2),/earthSpiritFlows/);
 // Legacy fallback when earthSpiritStates/Flows absent
 const old=plain(d);delete old.battle.earthSpiritStates;delete old.battle.earthSpiritFlows;
 old.events.push([90,3.0,'modifier_add','earth_spirit','necrolyte','modifier_earth_spirit_magnetize',1,6,false,esMag,15,null]);
 old.events.push([270,9.0,'modifier_remove','earth_spirit','necrolyte','modifier_earth_spirit_magnetize',1,6,false,esMag,15,null]);
 const legacy=load(old);
 assert.equal(marks(legacy.at(4.0),0).length,1,'legacy fallback renders Magnetize state');
 console.log('PASS Earth Spirit synthetic states, flows, rings, fog, filtering, validation and legacy fallback');
}

function audit(dir){
 const summary=[];
 for(const id of ['9166522945','9169039906','9169999992']){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),{at,index}=load(d),b=d.battle;
  const actor=d.heroNames.indexOf('earth_spirit'),team=d.teams[actor],own=team===2?'rad':'dire',other=team===2?'dire':'rad';
  const spell=c=>b.names[c[1]];
  const states=b.earthSpiritStates,fls=b.earthSpiritFlows;
  assert.ok(Array.isArray(states)&&Array.isArray(fls),id+' missing native Earth Spirit arrays');
  const times=new Set(),add=t=>{if(0<=t&&t<=d.duration*1000)times.add(t)};
  for(const r of states){
   assert.equal(r[4],actor);
   [r[0]-1,r[0],r[0]+1,r[1]-1,r[1]].forEach(add);
  }
  for(const f of fls){
   assert.equal(f[4],actor);
   [f[0]-1,f[0],f[1]-1,f[1],f[1]+1].forEach(add);
   if(f[3]===0){add(f[6]-1);add(f[6]);if(f[7]>=0){add(f[7]-1);add(f[7]);}}
  }
  for(const r of b.regions){
   const k=spell(b.casts[r[2]]);
   if(k===esMag||k===esPetrify)[r[0]-1,r[0],r[0]+100,r[0]+420].forEach(add);
  }
  for(const m of b.moves){
   const k=spell(b.casts[m[2]]);
   if(k===esSmash||k===esGrip)[m[0]-1,m[0],m[1]-1,m[1]].forEach(add);
  }
  for(const t of times){
   for(const side of ['all',own,other]){
    const s=at(t/1000,side);
    assert.equal(of(s.hits,esMag).length,0,id+' leaked magnetize DoT hit at '+t);
    for(const m of marks(s)){
     const r=states.find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[2]===m.mode&&r[5]===m.handle);
     assert.ok(r,id+' unmatched state at '+t);
     assert.equal(m.remaining,Math.max(0,r[7]-(t-r[0])));
    }
    for(const f of s.earthSpiritFlows){
     const r=fls.find(r=>r[2]===f.cast&&r[3]===f.mode&&r[0]===f.from&&r[5]===f.handle);
     assert.ok(r,id+' unmatched flow at '+t);
     if(f.mode===0)assert.equal(f.enhanced,r[7]>=0&&t>=r[7],id+' future stone leak at '+t);
    }
   }
  }
  if(id==='9166522945'){
   const necro=d.heroNames.indexOf('necrolyte'),lion=d.heroNames.indexOf('lion'),riki=d.heroNames.indexOf('riki');
   // 1. 00:19.433 start roll, 00:20.267 place stone mid-roll
   assert.ok(flows(at(19.6),0)[0]?.phase==='prep');
   assert.ok(flows(at(20.2),0)[0]?.phase==='roll'&&!flows(at(20.2),0)[0].enhanced);
   assert.ok(flows(at(20.3),0)[0]?.enhanced&&flows(at(20.3),0)[0].stoneAt===20267);
   // 2. 13:21.200 magnetize Necrolyte, lasts until 13:32.200 (2 refreshes)
   assert.ok(of(at(801.25).areas,esMag).some(z=>z.radius===350&&!z.secondary));
   assert.ok(of(at(801.75).areas,esMag).some(z=>z.radius===600&&z.secondary));
   assert.ok(of(at(806.2).areas,esMag).some(z=>z.radius===600&&z.secondary));
   assert.ok(marks(at(806.1),0).find(m=>m.target===necro).remaining<2000,'before 2nd refresh no future leak');
   assert.ok(marks(at(806.2),0).find(m=>m.target===necro).remaining>5900,'2nd refresh resets countdown');
   assert.ok(marks(at(812.1),0).some(m=>m.target===necro),'still magnetized near 13:32.2');
   assert.ok(!marks(at(812.2),0).some(m=>m.target===necro),'magnetize ended by 13:32.2');
   // 3. 15:09.967 roll, 15:10.767 stone, 15:11.433 stun Necrolyte
   assert.ok(flows(at(910.7),0)[0]&&!flows(at(910.7),0)[0].enhanced);
   assert.ok(flows(at(910.8),0)[0]?.enhanced&&flows(at(910.8),0)[0].stoneAt===910767);
   assert.ok(marks(at(911.5),3).some(m=>m.target===necro&&m.normal===1400));
   // 4. 38:10.300 stone placed, kicked out then pulled back cleanly
   assert.ok(of(at(2290.4).areas,esStone).some(z=>z.owner===15682308));
   const kick38=flows(at(2291.5),1).find(f=>f.handle===15682308);
   const pull38=flows(at(2291.8),2).find(f=>f.handle===15682308);
   assert.ok(kick38&&pull38&&kick38.end<=pull38.from&&
    kick38.head[0]===pull38.origin[0]&&kick38.head[1]===pull38.origin[1]&&
    kick38.head[0]===22686&&kick38.head[1]===13316,'kick ends cleanly where pull starts');
   // 5. 38:22.967 self petrify, 38:23.200 kick self, 38:25.367 explode before kick ends 38:25.434
   assert.ok(marks(at(2303.1),2).some(m=>m.target===actor&&(m.flags&1)));
   assert.ok(of(at(2305.4).moves,esSmash).some(m=>m.actor===actor&&m.self&&m.castType===8&&!m.ended));
   assert.ok(of(at(2305.4).areas,esPetrify).some(z=>z.radius===450));
   // 6. 38:56.533 pull ally Lion
   assert.ok(of(at(2337.0).moves,esGrip).some(m=>m.actor===lion&&m.ally));
   // 7. 39:44.500 petrify Riki, 39:45.100 kick Riki, 39:46.900 explode mid-kick, 39:47.300 kick ends at (23766,23036)
   assert.ok(marks(at(2385.5),2).some(m=>m.target===riki&&m.normal===2400));
   assert.ok(of(at(2386.95).areas,esPetrify).some(z=>z.radius===450&&Math.hypot(z.point[0]-23546,z.point[1]-22789)<5));
   const rikiMove=of(at(2387.35).moves,esSmash).find(m=>m.actor===riki&&m.ended);
   assert.ok(rikiMove&&Math.hypot(rikiMove.dest[0]-23766,rikiMove.dest[1]-23036)<5,'Riki kick end not distorted by Blink Strike');
   // Bonus check: lvl 25 self-magnetize in real match
   assert.ok(states.some(r=>r[2]===0&&(r[10]&2)),'lvl 25 self-magnetize present');
  }else if(id==='9169039906'){
   const wyvern=d.heroNames.indexOf('winter_wyvern');
   assert.ok(marks(at(1457.5),1).some(m=>m.target===wyvern&&(m.flags&1)),'Magnetize-propagated silence on Winter Wyvern');
  }else if(id==='9169999992'){
   const radii=new Set(b.regions.filter(r=>spell(b.casts[r[2]])===esMag).map(r=>r[6]));
   assert.ok(radii.has(390)&&radii.has(410)&&radii.has(640)&&radii.has(660),'AoE bonus Magnetize radii 390/410/640/660');
   assert.ok(fls.some(f=>f[3]===0&&f[8]===2),'prep-interrupted roll present');
  }
  summary.push({
   id,times:times.size,
   stones:b.regions.filter(r=>spell(b.casts[r[2]])===esStone).length,
   states:[0,1,2,3].map(k=>states.filter(r=>r[2]===k).length),
   flows:[0,1,2].map(k=>fls.filter(f=>f[3]===k).length),
   moves:b.moves.filter(m=>[esSmash,esGrip].includes(spell(b.casts[m[2]]))).length,
   magRings:b.regions.filter(r=>spell(b.casts[r[2]])===esMag).length,
   petRings:b.regions.filter(r=>spell(b.casts[r[2]])===esPetrify).length
  });
 }
 console.log(JSON.stringify(summary,null,2));
 return summary;
}

module.exports={synthetic,audit};

function runFromCli(){
 synthetic();
  if(process.argv[2])audit(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
