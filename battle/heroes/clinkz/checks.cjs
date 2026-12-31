// node scripts/test-battle-clinkz.cjs [directory of compact replay exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const walk='clinkz_wind_walk',army='clinkz_burning_army',strafe='clinkz_strafe',
 barrage='clinkz_burning_barrage',pact='clinkz_death_pact',state='modifier_'+walk,
 archer='npc_dota_clinkz_skeleton_archer';
const archers=s=>Array.from(s.clinkzArchers,a=>a.handle).sort((a,b)=>a-b);
const active=s=>s.channels.filter(c=>c.key===barrage&&!c.interrupted);
const shots=s=>s.flights.filter(f=>f.key===barrage&&f.barrage);
const phase=s=>s.skillTimers.get(state)?.label;
function synthetic(){
 const names=[walk,strafe,pact,army,barrage,state,archer,'modifier_clinkz_strafe'];
 const cast=(t,k)=>[t,names.indexOf(k),0,-1,13,10,20+names.indexOf(k),0,t,1,0,5,1,10000,10500,t,0,0,0,t];
 const unit=(id,h,t,end,mask=13,path=[])=>[t,end,id,h,11000+h,10500,0,20000,mask,25,t,path,[],0,t,h,0,0,t,-1,0,0,t,end,-1,6];
 const arrow=(t,id)=>[t,t+1000,4,0,-1,2,4,10,0,id,10000,10500,1000,0,0,0,1000,0,200,200];
 const d={id:1,duration:12,mapBuild:'dota_v7055',heroNames:['clinkz','lion'],teams:[2,3],
  frames:[[0,0,[[10000,10500,500,500,50,100,1,13,[],[]],[10500,10500,500,500,50,100,1,15,[],[]]]]],
  events:[[30,1,'modifier_add','clinkz','clinkz',state,0,35,true,walk,13,null],
   [60,2,'modifier_add','clinkz','clinkz','modifier_'+strafe,0,4,true,strafe,13,null],
   [90,3,'modifier_remove','clinkz','clinkz',state,0,35,true,walk,13,null]],
  creeps:{version:1,names:['npc_dota_neutral_grown_frog'],tracks:[[101,0,4,4,12000,0,10500,10400,100]]},
  battle:{version:1,names,paths:[[],[]],life:[[0,1,6750,0,7800,1],[0,1]],globals:[],moves:[],
   casts:[cast(1000,walk),cast(2000,strafe),cast(2500,pact),cast(3233,army),cast(6000,barrage)],
   links:[[1000,0,5,0,0,3,10,10,0,3000,35000,20,13,1667]],
   regions:[unit(0,50,3000,4200,13,[3500,11000,10490,15,3700,11000,10490,13,3800,11000,10490,15]),
    unit(3,60,3200,9500),unit(3,61,3300,9300),unit(3,61,3300,9300),unit(1,62,2000,12000)],
   channels:[[6000,6600,4,2000,24,0,0,0,10300,10500]],flights:[arrow(6033,71),arrow(6366,72)],
   hits:[[6520,4,0,1,15,10500,10500,99,40,10,1,0,512,-1],[6520,4,0,-1,13,10500,10400,99,101,10,1,0,512,-1]]}};
 const {at,index,run}=load(d),p=index.p;
 assert.equal(phase(at(.999)),undefined);
 assert.equal(phase(at(1)),'渐隐');
 assert.equal(phase(at(1.666)),'渐隐');
 assert.equal(phase(at(1.667)),'隐身');
 assert.equal(phase(at(2.5)),'隐身');
 assert.equal(phase(at(3)),'破隐');
 assert.equal(phase(at(3.43)),undefined);
 assert.equal(phase(at(2,'dire')),undefined);
 assert.equal(at(2.2).casts.filter(c=>c.key===strafe).length,1);
 assert.equal(at(2.2,'dire').casts.length,0);
 assert.deepEqual(archers(at(2.9)),[]);
 assert.deepEqual(archers(at(3)),[50]);
 assert.deepEqual(archers(at(3.2)),[50,60]);
 assert.deepEqual(archers(at(3.3)),[50,60,61]);
 assert.deepEqual(archers(at(4.2)),[60,61]);
 assert.deepEqual(archers(at(7)),[60,61],'owner death is not an archer death');
 assert.deepEqual(archers(at(9.5)),[]);
 assert.deepEqual(archers(at(3.499,'dire')),[]);
 assert.deepEqual(archers(at(3.5,'dire')),[50]);
 assert.deepEqual(archers(at(3.7,'dire')),[]);
 assert.deepEqual(archers(at(3.8,'dire')),[50]);
 assert.equal(at(3.8,'dire').clinkzArchers[0].cast,undefined);
 assert.equal(active(at(6))[0].aim.width,0);
 assert.equal(active(at(6.033))[0].aim.width,200);
 assert.ok(!at(6.6).channels.some(c=>c.key===barrage));
 assert.equal(shots(at(6.032)).length,0);
 assert.equal(shots(at(6.033)).length,1);
 assert.equal(shots(at(6.366)).length,2);
 assert.equal(shots(at(6.8)).length,2,'in-flight arrows survive cancellation and death');
 assert.deepEqual([...shots(at(6.8))[0].head],[10767,10500]);
 assert.equal(shots(at(7.366)).length,0);
 assert.equal(at(6.55).hits.length,1);
 assert.equal(at(6.55).clinkzUnitHits.length,1);
 assert.equal(shots(at(6.55,'dire')).length,0);
 assert.equal(active(at(6.55,'dire')).length,0);
 assert.equal(shots(at(6.55,'rad')).length,2);
 for(const k of ['skill','state'])run('BattleIndex').select(p,k,'all');
 assert.equal(at(2.55).badges.get(0),undefined);
 assert.equal(at(2.55).casts.some(c=>c.key===pact),false);
 assert.equal(at(3.5).areas.length,0);
 assert.deepEqual(archers(at(3.5)),[50,60,61]);
 p.overrides['skill:'+walk]=false;
 assert.deepEqual(archers(at(3.5)),[60,61]);
 assert.equal(phase(at(1.8)),undefined);
 p.overrides['skill:'+army]=false;assert.deepEqual(archers(at(3.5)),[]);
 p.overrides['skill:'+strafe]=false;assert.equal(at(2.25).casts.length,0);
 p.overrides['skill:'+barrage]=false;
 assert.equal(shots(at(6.55)).length,0);assert.equal(active(at(6.55)).length,0);
 assert.equal(at(6.55).hits.length,0);assert.equal(at(6.55).clinkzUnitHits.length,0);
 p.overrides={};p.layers.areas=false;
 assert.deepEqual(archers(at(3.5)),[]);
 assert.equal(active(at(6.5))[0].aim.width,0);
 p.layers.areas=true;p.layers.flights=false;
 assert.equal(active(at(6.5))[0].aim,undefined);
 assert.equal(shots(at(6.55)).length,0);
 assert.equal(at(6.55).hits.length,0);
 p.layers.flights=true;p.layers.states=false;
 assert.equal(phase(at(2.25)),undefined);
 assert.equal(active(at(6.5)).length,0);
 assert.equal(shots(at(6.55)).length,2);
 p.layers.states=true;
 const initial=JSON.stringify(at(3.8).clinkzArchers);
 at(6.45);at(11.9);at(.333);
 assert.equal(JSON.stringify(at(3.8).clinkzArchers),initial);
 // The same walk can be forced visible and recover before the real break.
 const first=d.battle.links[0];
 d.battle.links=[
  [...first.slice(0,9),2000,35000,20,13,1667],
  [2000,...first.slice(1,9),2200,34000,20,15,-2],
  [2200,...first.slice(1,9),3000,33800,20,15,2200]
 ];
 const suppressed=load(d);
 assert.equal(phase(suppressed.at(1.999)),'隐身');
 assert.equal(phase(suppressed.at(2)),'显形');
 assert.equal(phase(suppressed.at(2.2)),'隐身');
 assert.equal(suppressed.at(2.2).skillTimers.get(state).remaining,33800);
 assert.deepEqual(archers(suppressed.at(2.2)),[]);
 assert.equal(phase(suppressed.at(3)),'破隐');
 d.battle.links=[first];
 d.battle.links[0].pop();d.battle.regions=d.battle.regions.filter(r=>r[2]===1);
 d.battle.channels[0].length=7;
 const legacy=load(d);
 assert.equal(phase(legacy.at(1.8)),undefined);
 assert.deepEqual(archers(legacy.at(3)),[]);
 assert.equal(shots(legacy.at(6.5)).length,2);
 console.log('PASS Clinkz synthetic fade, interruption, coexistence, vision changes, filters, seeks and legacy exports');
}
module.exports={synthetic};


function replay(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
 const {at,index,slot,run}=load(d),actor=slot('clinkz'),p=index.p;
 assert.notEqual(actor,-1);
 const own=d.teams[actor]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
 const ref=r=>b.names[b.casts[r[2]][1]],ms=(t,side)=>at(t/1000,side);
 const bodies=b.regions.filter(r=>b.names[r[25]]===archer&&b.casts[r[2]][2]===actor);
 const walks=b.links.filter(r=>r[1]===actor&&b.names[r[2]]===state&&r.length===14);
 const walkCount=new Set(walks.map(r=>r[5])).size;
 assert.ok(walks.length&&bodies.length);
 assert.ok(!b.regions.some(r=>ref(r)===strafe&&r[9]&16));
 for(const r of bodies){
  const [from,end,cast,h]=r;
  assert.ok([walk,army].includes(ref(r))&&(r[9]&25)===25&&r[15]>0);
  const unit=ms(from).clinkzArchers.find(a=>a.handle===h);
  assert.equal(unit?.cast,cast);
  assert.deepEqual([...unit.point],r.slice(4,6));
  assert.equal(archers(ms(end-1,own)).includes(h),true);
  assert.equal(archers(ms(end,own)).includes(h),false);
  const changes=[from,r[4],r[5],r[8],...r[11]],both=enemy==='rad'?5:10;
  for(let i=0;i<changes.length;i+=4){
   const t=changes[i];if(t>=end||t===changes[i+4])continue;
   const seen=archers(ms(t,enemy)).includes(h);
   assert.equal(seen,(changes[i+3]&both)===both,'archer visibility '+h+' at '+t);
  }
 }
 for(const r of walks){
  const t=r[13];
  if(t<r[0]||t>=r[9]||!index.alive(actor,t))continue;
  assert.equal(phase(ms(t,own)),'隐身');
  assert.equal(phase(ms(t,enemy)),undefined);
  if(t>r[0])assert.equal(phase(ms(t-1,own)),'渐隐');
  // The parser writes a frame on every mask change, independently of
  // the visibility of the skill itself. Detection can reveal the hero.
  const visible=index.known(actor,t,enemy);
  p.layers.states=false;p.overrides['skill:'+walk]=false;
  assert.equal(index.known(actor,t,enemy),visible);
  if(!visible){
   assert.equal(index.hero(actor,t,enemy),null);
   assert.ok(!ms(t,enemy).casts.some(c=>c.actor===actor));
  }
  p.layers.states=true;delete p.overrides['skill:'+walk];
 }
 const channels=b.channels.filter(r=>ref(r)===barrage&&b.casts[r[2]][2]===actor);
 const arrows=b.flights.filter(r=>b.names[r[2]]===barrage&&r[5]===2&&r[3]===actor);
 const counts={};
 for(const r of channels){
  const list=arrows.filter(f=>f[6]===r[2]);
  counts[list.length]=(counts[list.length]||0)+1;
  if(r[1]>r[0]&&index.alive(actor,r[0])){
   const channel=active(ms(r[0])).find(c=>c.cast===r[2]);
   assert.ok(channel?.bar);
   if(list.length&&r.length>=10){
    const {origin,end}=channel.aim;
    const [dx,dy]=end.map((x,i)=>x-origin[i]),[vx,vy]=list[0].slice(12,14);
    assert.ok(dx*vx+dy*vy>.99*Math.hypot(dx,dy)*Math.hypot(vx,vy));
   }
  }
  assert.ok(!ms(r[1]).channels.some(c=>c.cast===r[2]));
 }
 for(const f of arrows){
  if(f[1]===f[0]||f[6]<0)continue;
  const t=Math.max(f[0],b.casts[f[6]][0]),find=s=>shots(s).find(flight=>flight.handle===f[9]);
  if(t>=f[1])continue;
  const shot=find(ms(t,own));
  assert.equal(shot?.cast,f[6]);
  if(t===f[0])assert.deepEqual([...shot.head],f.slice(10,12));
  assert.equal(find(ms(t,enemy)),undefined);
  assert.ok(find(ms(f[1]-1)));
  assert.equal(find(ms(f[1])),undefined);
 }
 function checkChannel(from,end,count){
  const r=channels.find(r=>r[0]===from);
  assert.equal(r?.[1],end);
  const list=arrows.filter(f=>f[6]===r[2]).sort((a,b)=>a[0]-b[0]);
  assert.equal(list.length,count);
  const flying=list.filter(f=>f[1]>end);
  assert.ok(flying.length>0);
  assert.equal(shots(ms(end)).filter(f=>f.cast===r[2]).length,flying.length);
  return list;
 }
 if(id==='9165769863'){
  assert.equal(bodies.length,177);
  assert.equal(walkCount,51);
  assert.equal(channels.length,36);
  assert.equal(arrows.length,157);
  const full=checkChannel(1169933,1171967,6);
  assert.deepEqual(full.map(r=>r[0]),[1169967,1170300,1170633,1170967,1171300,1171633]);
  assert.equal(full[0][16],850);
  assert.ok(active(ms(1169933))[0].aim);
  assert.equal(ms(1170550).clinkzUnitHits.length,3);
  const interrupted=checkChannel(2376067,2376700,2);
  assert.deepEqual(interrupted.map(r=>r[0]),[2376100,2376434]);
  assert.equal(interrupted[0][16],1060);
  assert.equal(phase(ms(1945700)),'渐隐');
  assert.equal(phase(ms(1946367)),'隐身');
  assert.equal(phase(ms(1954500)),'隐身');
  assert.equal(phase(ms(1960766)),'隐身');
  assert.equal(phase(ms(1960767)),'破隐');
  assert.equal(index.hero(actor,1946367,enemy),null);
  assert.ok(index.hero(actor,1960767,enemy));
  assert.equal(archers(ms(1960766)).length,0);
  const ids=[4328681,4589730,7572744,16156828];
  assert.deepEqual(archers(ms(1960767)),ids);
  assert.deepEqual(archers(ms(1962133)),ids);
  assert.deepEqual(archers(ms(1960767,enemy)),ids.filter(h=>h!==4589730));
  assert.deepEqual(archers(ms(1961167,enemy)),ids);
  assert.deepEqual(archers(ms(1967167,enemy)),[]);
  assert.ok(!archers(ms(1981567)).some(h=>ids.includes(h)));
  assert.equal(ms(1962133).casts.filter(c=>c.key===strafe).length,1);
  assert.equal(ms(1962133,enemy).casts.filter(c=>c.key===strafe).length,0);
  for(const [forced,resume,broken] of [[1393767,1395433,1396567],[2628234,2629567,2632100]]){
   assert.equal(phase(ms(forced-1)),'隐身');
   assert.equal(phase(ms(forced)),'显形');
   assert.equal(phase(ms(resume-1)),'显形');
   assert.equal(phase(ms(resume)),'隐身');
   assert.equal(phase(ms(broken)),'破隐');
   // After the native bit returns the server still exposes Clinkz to both teams.
   assert.ok(index.hero(actor,resume,enemy));
  }
  for(const k of ['skill','state'])run('BattleIndex').select(p,k,'all');
  assert.ok(!ms(1954550).casts.some(c=>c.key===pact));
  assert.equal(ms(1962133).casts.filter(c=>c.key===strafe).length,1);
  assert.deepEqual(archers(ms(1962133)),ids);
  assert.ok(!ms(1962133).areas.some(a=>a.actor===actor));
  // Every observed visible-to-hidden transition changes at the packet,
  // even when the preceding sparse frame or cast icon was still visible.
  for(const enabled of [true,false]){
   p.layers.states=enabled;p.overrides['skill:'+walk]=enabled;
   for(const t of [1321167,1385433,1407767,1459833,1901833,1972967,2081167,2106900,
    2242367,2314034,2379034,2409900,2428500]){
    assert.ok(index.hero(actor,t-1,enemy));
    assert.equal(index.hero(actor,t,enemy),null);
    assert.ok(!ms(t,enemy).casts.some(c=>c.actor===actor));
   }
  }
 }else if(id==='9166249886'){
  assert.equal(walkCount,53);
  assert.equal(bodies.length,222);
  const list=checkChannel(2651133,2651233,1);
  assert.equal(list[0][0],2651134);
 }else if(id==='9168599952'){
  const deployed=bodies.filter(r=>ref(r)===army);
  assert.equal(deployed.length,18);
  assert.equal(new Set(deployed.map(r=>r[2])).size,3);
  assert.ok(archers(ms(2807467)).includes(10439633),'native birth precedes the 2807500 spell log');
 }else if(id==='9167449899'){
  // Two real packets release the last arrow and end the channel together.
  for(const [t,h] of [[2052433,13866],[3160967,23923]]){
   assert.ok(!active(ms(t)).length);
   assert.ok(shots(ms(t)).some(s=>s.from===t&&s.handle===h));
  }
  // Independent DEM observations. The second spell log is at 4019334,
  // but its first archer only enters the world in the following packet.
  const deployed=bodies.filter(r=>ref(r)===army).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(deployed.map(r=>[r[0],r[1],r[3],r[4],r[5]]),[
   [3827300,3857300,13306360,20173.531,19884.625],
   [3827434,3857434,11209337,20332.875,19959.5],
   [3827567,3857567,230179,20492.219,20034.375],
   [3827634,3857634,10094871,20651.594,20109.25],
   [3827767,3857767,821049,20810.938,20184.094],
   [3827834,3857834,11078462,20970.281,20258.969],
   [4019367,4049367,1820822,21613.875,19479.656],
   [4019434,4049434,5426117,21763.906,19566.031],
   [4019567,4049567,1196811,21913.938,19652.438],
   [4019700,4049700,14255634,22064,19738.812],
   [4019767,4049767,12339698,22214.031,19825.219],
   [4019900,4022434,6915970,22364.062,19911.594]
  ]);
  assert.equal(bodies.length,332);
  assert.equal(walkCount,78);
  assert.equal(new Set(deployed.map(r=>r[2])).size,2);
  const count=(t,k)=>ms(t).clinkzArchers.filter(a=>a.key===k).length;
  for(const [t,n] of [[3827300,1],[3827650,4],[3828150,6],[4019334,0],[4019900,6],[4022434,5]])
   assert.equal(count(t,army),n);
  const current=[543398,6097568,7832086,9193188,5408398,16352523].sort((a,b)=>a-b);
  assert.equal(count(4023233,walk),4);
  assert.equal(count(4023234,walk),6);
  assert.equal(phase(ms(4023233)),'渐隐');
  assert.equal(phase(ms(4023234)),undefined,'no invisible packet before the early break');
  assert.equal(archers(ms(4023350)).length,11);
  p.overrides['skill:'+army]=false;
  assert.deepEqual(archers(ms(4023350)),current);
  delete p.overrides['skill:'+army];
  p.overrides['skill:'+walk]=false;
  assert.deepEqual(archers(ms(4023350)),deployed.slice(6,11).map(r=>r[3]).sort((a,b)=>a-b));
 }
 console.log('PASS',id,'walks',walkCount,'archers',bodies.length,'channels',channels.length,
  'arrows',arrows.length,'arrows/channel',counts);
}

function runFromCli(){
 synthetic();
 if(process.argv[2]){
  const ids=process.argv.slice(3);
  for(const id of ids.length?ids:['9165769863','9166249886','9167449899'])replay(process.argv[2],id);
 }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
