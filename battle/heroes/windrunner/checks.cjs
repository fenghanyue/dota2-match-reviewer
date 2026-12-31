// node scripts/test-battle-windrunner.cjs [directory with the three compact DEM exports] [match IDs...]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const shackle='windrunner_shackleshot',shot='windrunner_powershot',windrun='windrunner_windrun',
 focus='windrunner_focusfire',gale='windrunner_gale_force',root='modifier_windrunner_shackle_shot',
 stun='modifier_stunned',running='modifier_'+windrun,firing='modifier_'+focus;
const rope=s=>s.connections.filter(v=>v.key===shackle),field=s=>s.areas.find(v=>v.key===gale),
 badge=(s,j,k)=>s.badges.get(j)?.find(m=>m.skill===k),charge=s=>s.channels.find(c=>c.key===shot),
 flight=(s,k)=>s.flights.find(f=>f.key===k);
function synthetic(){
 const names=[shackle,shot,windrun,focus,gale,root,stun,running,firing];
 const heroNames=['windrunner','legion_commander','zuus'],handles=[11,12,13];
 const frame=(ms,v=15)=>[Math.round(ms*.03),ms/1000,
  handles.map((_,j)=>[15000+j*500,12000,100,100,100,100,1,j===2?v:15,[],[]])];
 const cast=(ms,i,j=-1,h=handles[j]||0)=>[ms,i,0,j,15,11,20+i,h,Math.round(ms*.03),1,0,
  h?6:8,0,15000,12000,0,h?3:0,15500,12000,ms];
 const link=(from,end,duration,j,mod,skill,id)=>[from,j,mod,0,0,id,handles[j],11,skill,end,duration,20+skill,15];
 const arc=(start,end,id)=>[start,end,1,0,-1,2,id,11,0,id,15000,12000,3000,0,0,0,3000,0,125,125];
 const target=(from,end,id,type,first,h,j,second,x,y,v=15)=>[from,end,id,type,
   type===2?11:12,type===2?0:1,first,h,j,second,[from,type===2?15000:15500,12000,15,x,y,v]];
 const d={id:1,duration:15,mapBuild:'dota_v7055',heroNames,teams:[2,3,3],events:[],
  frames:[frame(0),frame(1500,14),frame(1800),frame(5200,14),frame(5500)],
  battle:{version:1,names,life:heroNames.map(()=>[0,1]),paths:heroNames.map(()=>[]),
   casts:[cast(500,0,1),cast(2000,0,1),cast(3000,0,1),cast(4000,0,1),cast(4800,3,2),
    cast(5700,3,-1,25),cast(6800,2),cast(8000,1),cast(9000,1),cast(10200,1),cast(11500,4),cast(11700,0,1)],
   links:[link(1000,1900,3000,1,5,0,1),link(1000,1600,3000,2,5,0,2),link(2300,2700,2000,1,5,0,3),
    link(3300,3800,2000,1,5,0,4),link(4300,4900,600,1,6,0,5),link(4800,5700,20000,0,8,3,6),
    link(5700,6600,20000,0,8,3,6),link(6800,7000,3000,0,7,2,8),link(7000,7800,6500,0,7,2,8)],
   windTargets:[target(1000,1600,0,1,1,13,2,2,16000,12000),target(2300,2700,1,0,3,0,-1,0,15360,12288,0),
    target(3300,3800,2,1,4,22,-1,11,15750,12010),target(4800,5700,4,2,6,13,2,0,16000,12000),
    target(5700,6600,5,2,6,25,-1,0,14500,12000)],
   channels:[[8000,8300,7,1000,21,0,0],[9000,10000,8,1000,21,0,0],[10200,10500,9,1000,21,0,0]],
   flights:[arc(8300,9300,7),arc(10000,11000,8),
    [11700,11900,0,0,1,1,11,11,12,21,15000,12000,1650,[11700,15000,12000,100,165,0],15,2,20]],
   regions:[[11500,14500,10,123,15500,12000,900,3000,15,519,11500,[],[],0,11500,15,15500,12900,11500]],
   hits:[],globals:[],moves:[]}};
 const {index,at,run}=load(d);
 assert.equal(rope(at(.999)).length,0);
 assert.equal(rope(at(1))[0].target,2);
 assert.equal(rope(at(1.5,'rad')).length,0);
 assert.equal(rope(at(1.5,'dire')).length,1);
 assert.equal(rope(at(1.6)).length,0);
 assert.ok(!badge(at(1.6),2,shackle));
 assert.equal(badge(at(1.6),1,shackle).remaining,'2.4','independent status and no early dispel prediction');
 assert.equal(rope(at(2.3))[0].tree,true);
 assert.equal(rope(at(2.3,'dire')).length,0);
 assert.deepEqual([...rope(at(2.3,'rad'))[0].dest],[15360,12288]);
 assert.equal(rope(at(3.3))[0].handle,22);
 assert.equal(rope(at(4.3)).length,0);assert.equal(badge(at(4.3),1,shackle).detail,'wr-stun');
 assert.equal(at(4.8).focusTargets[0].target,2);
 assert.equal(at(5.2,'rad').focusTargets.length,0,'enemy lost from view');
 assert.equal(badge(at(5.4,'rad'),0,focus).remaining,'19.4','self state outlives target visibility');
 assert.equal(at(5.5,'rad').focusTargets[0].target,2);
 assert.equal(at(5.7).focusTargets.length,1);assert.equal(at(5.7).focusTargets[0].handle,25);
 assert.equal(at(6.6).focusTargets.length,0);
 assert.equal(badge(at(6.9),0,windrun).remaining,'2.9');
 assert.equal(badge(at(7),0,windrun).remaining,'6.5');
 assert.equal(badge(at(7.8),0,windrun),undefined);
 assert.ok(charge(at(8.1)).charge);assert.ok(!flight(at(8.299),shot));
 assert.ok(flight(at(8.3),shot));assert.ok(!charge(at(8.3)));
 assert.equal(charge(at(9.9)).elapsed,900);
 assert.ok(flight(at(10),shot));assert.ok(!charge(at(10)));
 assert.ok(charge(at(10.5)).interrupted);assert.ok(!flight(at(11),shot));
 assert.deepEqual([...field(at(11.5)).axis],[15500,12900]);
 assert.ok(flight(at(11.8),shackle));assert.ok(!flight(at(11.9),shackle));
 assert.equal(rope(at(11.9)).length,0);assert.ok(!badge(at(11.9),1,shackle));
 const snap=()=>JSON.stringify([at(1.2).connections,at(5.5).focusTargets,at(8.1).channels]);
 const before=snap();at(12);at(1,'dire');assert.equal(before,snap());
 const p=index.p,api=run('BattleIndex');
 api.select(p,'skill','all');assert.equal(snap(),before);
 api.select(p,'skill','none');
 assert.equal(rope(at(1.2)).length,0);assert.equal(at(5.5).focusTargets.length,0);
 assert.ok(!badge(at(7),0,windrun));assert.ok(!charge(at(8.1)));assert.ok(!field(at(11.5)));
 p.overrides['skill:'+shackle]=true;
 assert.equal(rope(at(1.2)).length,1);assert.equal(at(5.5).focusTargets.length,0);
 api.select(p,'skill','default');p.layers.states=false;
 assert.equal(rope(at(1.2)).length,0);assert.equal(at(5.5).focusTargets.length,0);
 assert.ok(!badge(at(7),0,windrun));assert.ok(charge(at(8.1)));
 p.layers.states=true;p.layers.flights=false;assert.ok(!flight(at(8.4),shot));
 p.layers.areas=false;assert.ok(!field(at(11.5)));
 const clone=structuredClone(d);
 clone.battle.windTargets[0][10][6]=16;
 assert.throws(()=>load(clone),/windTargets/);
 delete clone.battle.windTargets;
 clone.battle.regions[0][9]=7;
 const legacy=load(clone);
 assert.equal(field(legacy.at(11.5)).axis,null,'a point alone has no wind direction');
 assert.ok(!legacy.at(5).focusTargets.length&&!rope(legacy.at(1)).length,'no target inference for old files');
 const hidden=structuredClone(d);
 hidden.battle.windTargets[0][9]=999;
 hidden.battle.windTargets[4][10].push(5900,15000,12000,15,14500,12000,10);
 const watch=load(hidden);
 assert.ok(!rope(watch.at(1)).length,'a different modifier cannot prove the second endpoint');
 assert.equal(watch.at(5.9,'rad').focusTargets.length,0,'building in fog');
 assert.equal(watch.at(5.9).focusTargets.length,1);
 assert.ok(badge(watch.at(5.9,'rad'),0,focus));
}
function audit(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{index,slot,at}=load(d);
 const actor=slot('windrunner'),team=d.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
 const {windTargets:targets}=b;
 assert.ok(targets?.length);
 const n=(k,rows=b.casts)=>rows.filter(c=>b.names[c[1]]===k&&c[2]===actor).length;
 const arrows=b.flights.filter(r=>b.names[r[2]]===shot&&r[3]===actor);
 const bars=b.channels.filter(r=>b.names[b.casts[r[2]][1]]===shot&&b.casts[r[2]][2]===actor);
 const status=k=>b.links.filter(l=>b.names[l[8]]===k&&l[3]===actor);
 const times=new Set();
 let early=0,interrupted=0;
 for(const r of bars){
  const [from,end,id,normal]=r;
  if(end<=from)continue;
  const cue=charge(at((end-1)/1000));
  assert.ok(cue?.charge&&cue.normal===normal&&!cue.interrupted);
  const flight=arrows.find(q=>q[6]===id);
  if(flight){
   assert.ok(!charge(at(end/1000))?.interrupted);
   if(end-from<normal-30)early++;
  }else if(end-from<normal-30&&r[7]!==-3){
   assert.ok(charge(at(end/1000))?.interrupted);interrupted++;
  }
  times.add(from);times.add(end);
 }
 const counts={id,shackle:n(shackle),trees:0,heroes:0,units:0,short:status(shackle).filter(l=>b.names[l[2]]===stun).length,
  dodges:b.flights.filter(r=>b.names[r[2]]===shackle&&r[3]===actor&&r[15]===2).length,
  shot:n(shot),charges:bars.length,arrows:arrows.length,early,interrupted,
  windrun:status(windrun).length,focus:n(focus),marks:0,gale:n(gale),directions:0};
 for(const r of targets){
  const [from,end,id,type,a,j,first,h,k,second,samples]=r,c=b.casts[id];
  assert.ok(from>=c[0]&&c[2]===actor);
  if(type===2)counts.marks++;
  else if(type===0)counts.trees++;
  else if(j>=0&&k>=0)counts.heroes++;
  else counts.units++;
  if(j>=0)assert.ok(b.links.some(l=>l[1]===j&&l[5]===first&&l[6]===a&&l[7]===c[5]));
  if(type===1&&k>=0)assert.ok(b.links.some(l=>l[1]===k&&l[5]===second&&l[6]===h&&l[7]===c[5]));
  const live=scene=>(type===2?scene.focusTargets:rope(scene)).some(m=>m.cast===id);
  assert.ok(!live(at((from-1)/1000))&&!live(at(end/1000)));
  assert.ok(live(at((from+end)/2000)),`missing target ${from}..${end}`);
  for(let i=0;i<samples.length;i+=7)times.add(samples[i]);
  times.add(from);times.add(end);times.add(end-1);
 }
 for(const z of b.regions.filter(r=>b.names[b.casts[r[2]][1]]===gale)){
  if(z[9]&512)counts.directions++;
  times.add(z[0]);times.add(z[1]);
 }
 for(const t of times)for(const side of ['all',team,enemy]){
  const scene=at(t/1000,side);
  for(const m of [...rope(scene),...scene.focusTargets]){
   const r=targets.find(r=>r[2]===m.cast&&r[0]<=t&&t<r[1]&&r[7]===m.handle);
   assert.ok(r,'live target evidence');
   if(r[3]===0)assert.notEqual(side,enemy);
   for(const j of [r[5],r[8]])if(j>=0)assert.ok(index.hero(j,t,side),'only visible living endpoints');
   if(side!=='all'){
    const mask=side==='rad'?5:10,track=r[10];
    let i=0;while(i+7<track.length&&track[i+7]<=t)i+=7;
    for(const [j,col] of [[r[5],3],[r[8],6]]){
     if(col===6&&r[3]===0||j>=0&&d.teams[j]===(side==='rad'?2:3))continue;
     assert.equal(track[i+col]&mask,mask);assert.equal(track[col]&mask,mask);
    }
   }
  }
 }
 if(id==='9165034472'){
  const legion=slot('legion_commander'),zeus=slot('zuus');
  assert.ok(flight(at(51.12),shackle));assert.equal(rope(at(51.532)).length,0);
  const scene=at(51.533);
  assert.equal(rope(scene).length,1);assert.equal(rope(scene)[0].source,legion);
  assert.equal(rope(scene)[0].target,zeus);
  assert.ok(!flight(scene,shackle));
  for(const j of [legion,zeus]){
   assert.equal(badge(scene,j,shackle).remaining,'1.8');
   assert.ok(!badge(at(53.3),j,shackle));
  }
  assert.equal(rope(at(53.3)).length,0);
  const tree=rope(at(92.55))[0];
  assert.ok(tree?.tree);assert.deepEqual([...tree.dest],[22336,12736]);
  const creep=rope(at(2018))[0];
  assert.equal(creep.handle,13420165);assert.equal(creep.source,legion);
  assert.ok(index.unitsAt(2018000,[]).some(u=>u.handle===creep.handle));
  const frog=rope(at(937.5))[0];
  assert.equal(frog.handle,5587941);
  assert.ok(index.unitsAt(937500,[]).some(u=>u.handle===frog.handle&&u.key==='npc_dota_neutral_grown_frog'));
  assert.equal(rope(at(149.633)).length,0);
  assert.equal(badge(at(149.633),zeus,shackle).detail,'wr-stun');
  assert.equal(badge(at(149.633),zeus,shackle).remaining,'0.6');
  assert.equal(charge(at(150.867)).elapsed,0);assert.equal(charge(at(151.199)).elapsed,332);
  assert.ok(!flight(at(151.199),shot));assert.ok(flight(at(151.2),shot));
  assert.ok(!at(151.266).hits.some(h=>h.key===shot));
  assert.ok(at(151.267).hits.some(h=>h.key===shot&&h.target===zeus));
  assert.equal(at(552.067).focusTargets[0].target,legion);
  assert.equal(badge(at(552.067),actor,focus).remaining,'20.0');
  assert.equal(at(792.066,team).focusTargets[0].target,slot('sniper'));
  assert.equal(at(792.067,team).focusTargets.length,0,'Sniper left vision');
  assert.equal(at(792.067).focusTargets[0].target,slot('sniper'));
  assert.equal(badge(at(792.067,team),actor,focus).remaining,'19.4');
  assert.equal(at(793,team).focusTargets[0].target,slot('sniper'));
  assert.equal(at(1560.167).focusTargets.length,0,'same-tick add and remove');
  assert.ok(!badge(at(1560.167),actor,focus));
  for(const t of [1281.167,1555.167]){
   assert.equal(badge(at(t-.001),actor,windrun)?.remaining,'3.5','no early purge countdown');
   assert.ok(!badge(at(t),actor,windrun));
  }
  assert.equal(bars.length,57);assert.equal(early,13);
 }
 if(id==='9166189874'){
  const tower=at(609).focusTargets[0];
  assert.ok(tower&&tower.target===-1&&tower.handle%16384===982);
  assert.ok(d.events.some(e=>e[1]===609&&e[5]===focus&&e[4]==='npc_dota_goodguys_tower1_top'));
  assert.ok(at(613.266).focusTargets.length);assert.equal(at(613.267).focusTargets.length,0,'tower destroyed');
  assert.ok(badge(at(613.267),actor,focus));assert.ok(!badge(at(613.3),actor,focus));
  const z=field(at(2546.5));
  assert.equal(z.radius,900);assert.equal(z.normal,3000);
  assert.ok(z.axis&&Math.abs(z.axis[0]-z.point[0]-46.95)<1&&Math.abs(z.axis[1]-z.point[1]-898.77)<1);
  assert.equal(counts.directions,4);
  assert.ok(!field(at(2546.399)));assert.ok(field(at(2546.4))?.axis);
  assert.ok(!field(at(2549.434)));
 }
 if(id==='9168899966'){
  assert.equal(badge(at(2495.067),actor,windrun)?.remaining,'6.8');
  assert.equal(badge(at(2496.067),actor,windrun)?.remaining,'5.8');
  assert.equal(badge(at(2501.832),actor,windrun)?.remaining,'0.1');
  assert.ok(!badge(at(2501.833),actor,windrun));
 }
 if(id==='9167099957'){
  assert.equal(counts.dodges,3);
  for(const t of [852.267,2406.934,2456.400]){
   assert.ok(flight(at(t-.001),shackle));assert.ok(!flight(at(t),shackle));
   assert.ok(!badge(at(t),slot('storm_spirit'),shackle));assert.equal(rope(at(t)).length,0);
  }
  for(const t of [1461.267,2679.933]){
   assert.equal(at(t).focusTargets.length,0,'avoid mapping an illusion to its owner');
   assert.ok(badge(at(t),actor,focus));
  }
 }
 console.log(counts);
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  console.log('Windrunner synthetic controls, visibility, charge, filters and rewind passed');
  const dir=process.argv[2];
  if(dir){
   const ids=process.argv.length>3?process.argv.slice(3):['9165034472','9166189874','9168899966'];
   if(process.argv.length===3&&fs.existsSync(path.join(dir,'9167099957.json')))ids.push('9167099957');
   for(const id of ids)assert.ok(fs.existsSync(path.join(dir,id+'.json')),'Missing Windrunner replay '+id+'.json');
   for(const id of ids)audit(dir,id);
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
