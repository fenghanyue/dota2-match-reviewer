'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const blink='antimage_blink',shield='antimage_counterspell',ult='antimage_mana_void';
const bolt='zuus_lightning_bolt',dagger='phantom_assassin_stifling_dagger';
const of=(rows,k)=>Array.from(rows).filter(r=>r.key===k);
function synthetic(){
 const heroNames=['antimage','zuus'],names=[blink,shield,ult,bolt];
 const frame=mask=>[15,mask].map((m,i)=>[12000+500*i,13000,100,100,30,100,1,m,[],[]]);
 const cast=(t,k,j=-1,trigger=false)=>[t,names.indexOf(k),0,j,15,10,21,j===1?11:0,Math.round(t*.03),3,trigger?256:0,
  0,0,12000,13000,-1,j===1?1:0,12500,13000,t];
 const d={id:1,duration:5,mapBuild:'dota_v7055',heroNames,teams:[2,3],events:[],frames:[[0,0,frame(15)],[41,1.35,frame(14)]],
  battle:{version:1,names,paths:[[],[]],life:[[0,1],[0,1]],links:[],regions:[],flights:[],hits:[],channels:[],globals:[],
   casts:[cast(1000,blink),cast(1200,blink),cast(1250,shield,1,true),cast(1800,ult,1)],
   moves:[[1000,1000,0,0,11000,13000,12000,13000,15],[1200,1200,1,0,12000,13000,12400,13100,15]]}};
 const {at}=load(d);
 assert.equal(at(1.199).moves[0].cast,0);
 assert.deepEqual(Array.from(at(1.2).moves,m=>m.cast),[1]);
 assert.equal(at(1.2,'dire').moves.length,0);
 assert.equal(at(1.25).reflections[0].spell,null,'unknown spell only flashes');
 assert.equal(at(1.8).areas.length,0,'a blocked or unconfirmed cast alone cannot explode');
 assert.equal(at(1.8,'rad').casts.find(c=>c.key===ult).aim,null,'hidden target');
 d.battle.moves=[];
 assert.equal(load(d).at(1).moves.length,0,'legacy stream without measured motion');
 // A refreshed buff, early removal and a reflected level-three Void.
 // The reflected effect lands on the caster. The original order remains.
 const effect=(tick,t,op,src,dst,kind,skill,duration)=>
  [tick,t,'modifier_'+op,src,dst,kind,0,duration,null,skill,15,null];
 const buff=(t,op)=>effect(Math.round(t*30),t,op,'antimage','antimage','modifier_'+shield,shield,1.3);
 const stun=(t,op)=>effect(Math.round(t*30),t,op,'zuus','antimage','modifier_stunned',ult,1.1);
 d.events=[buff(.2,'add'),buff(.9,'add'),buff(1.4,'remove'),stun(1.8,'add'),stun(2.9,'remove')];
 d.battle.regions=[[1800,1800,3,10,12000,13000,500,500,15,2056,1800,[],[],0,1800,0]];
 d.battle.hits=[[1800,2,1,0,15,12000,13000,54,10,190,0,1,512,-1]];
 const replay=load(d);
 assert.equal(replay.at(.9).shields.get(0).remaining,1300);
 assert.equal(replay.at(1.4).shields.size,0);
 const reflected=replay.at(1.8);
 assert.equal(reflected.areas[0].owner,10);
 assert.equal(reflected.areas[0].radius,500);
 assert.equal(reflected.hits[0].target,0);
 assert.equal(replay.at(2.899).badges.get(0)[0].skill,ult);
 assert.ok(!replay.at(2.9).badges.has(0));
 console.log('Anti-Mage synthetic checks passed');
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
 for(const id of process.argv[2]?['9165658871','9166522899','9166399965']:[]){
  const d=JSON.parse(fs.readFileSync(path.join(process.argv[2],id+'.json'))),b=d.battle;
  const {at,slot,index,run}=load(d),j=slot('antimage'),p=index.p;
  const jumps=b.moves.filter(r=>b.names[b.casts[r[2]][1]]===blink&&r[3]===j);
  assert.equal(jumps.length,b.casts.filter(c=>b.names[c[1]]===blink&&c[2]===j).length);
  for(const row of jumps){
   const m=of(at(row[0]/1000).moves,blink)[0];
   assert.deepEqual([...m.origin,...m.dest],row.slice(4,8));
  }
  const checkUlt=(t,target,radius,hits)=>{
   const s=at(t),a=of(s.areas,ult);
   assert.equal(a.length,1);assert.equal(a[0].radius,radius);
   assert.equal(b.casts[a[0].cast][3],slot(target));
   assert.ok(of(s.casts,ult)[0].aim);
   assert.deepEqual(Object.fromEntries(of(s.hits,ult).map(h=>[d.heroNames[h.target],h.amount])),hits);
   for(const hero of Object.keys(hits))assert.equal(s.badges.get(slot(hero)).filter(m=>m.skill===ult).length,1);
   assert.equal(of(at(t+.28).areas,ult).length,0);
   p.layers.areas=false;assert.equal(of(at(t).areas,ult).length,0);p.layers.areas=true;
   p.overrides['skill:'+ult]=false;assert.equal(of(at(t).hits,ult).length,0);delete p.overrides['skill:'+ult];
  };
  if(id==='9165658871'){
   assert.deepEqual([...at(77.8).moves[0].origin,...at(77.8).moves[0].dest],[10673,20276,10863,20467]);
   const talent=d.skillUpgrades.find(u=>u[2]===j&&u[3]==='special_bonus_unique_antimage_3');
   assert.equal(talent[1],1965.133);
   for(const [time,distance] of [[1961.767,1099],[1969.267,1226],[1990.633,1282]]){
    const {origin,dest}=of(at(time).moves,blink)[0];
    assert.equal(Math.round(Math.hypot(origin[0]-dest[0],origin[1]-dest[1])),distance);
   }
   assert.equal(at(303.7).shields.get(j).remaining,1300);assert.equal(at(304).reflections.length,0);
   assert.equal(at(305).shields.size,0);
   checkUlt(566.067,'omniknight',400,{omniknight:264});
   checkUlt(2101.167,'omniknight',500,{omniknight:97,mirana:99});
   const s=at(1652.467);
   assert.equal(at(1651.867).shields.get(j).remaining,1300);
   assert.equal(s.reflections[0].spell,bolt);assert.equal(s.reflections[0].target,slot('zuus'));
   assert.equal(of(s.hits,bolt).length,1);assert.equal(of(s.hits,bolt)[0].amount,239);
   assert.equal(s.badges.get(slot('zuus')).filter(m=>m.skill===bolt).length,1);
   assert.equal(of(at(1652.567).moves,blink).length,1);
   p.layers.flights=false;assert.equal(at(77.8).moves.length,0);assert.equal(at(1652.47).reflections[0].aim,null);
   p.layers.flights=true;p.layers.states=false;assert.equal(at(304).shields.size,0);p.layers.states=true;
   p.overrides['skill:'+shield]=false;assert.equal(at(1652.47).reflections.length,0);delete p.overrides['skill:'+shield];
   p.overrides['skill:'+blink]=false;assert.equal(at(77.8).moves.length,0);delete p.overrides['skill:'+blink];
  }else if(id==='9166522899'){
   const f=at(2272.46);
   assert.ok(f.flights.some(q=>q.reflected&&q.key===dagger));assert.equal(f.reflections[0].aim,null);
   assert.equal(at(2409.467).shields.get(j).remaining,1300);
   assert.equal(at(2409.5).reflections.length,1);
   const keys=t=>Array.from(at(t).reflections,m=>m.spell);
   const pair=['dark_willow_cursed_crown','ogre_magi_fireblast'];
   assert.deepEqual(keys(2409.567),pair);
   run("BattleIndex.select(battle.p,'skill','all')");
   assert.deepEqual(keys(2409.567),pair);assert.deepEqual(keys(2409.499),[]);
   assert.deepEqual(keys(2409.567),pair);
  }else checkUlt(1817.4,'clinkz',450,{sniper:196,omniknight:654,clinkz:511});
  console.log(id,jumps.length,'measured blinks, impact and filter checks passed');
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
