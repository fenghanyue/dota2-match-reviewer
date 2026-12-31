// node scripts/test-battle-clockwerk.cjs [new export directory] [legacy export directory]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const cg='rattletrap_',hook=cg+'hookshot',cogs=cg+'power_cogs',flare=cg+'rocket_flare',
 jet=cg+'jetpack',over=cg+'overclocking',battery=cg+'battery_assault';
const of=(rows,k)=>rows.filter(r=>r.key===k);
const states=(s,k)=>of([...s.clockStates.values()],k);
function synthetic(){
 const names=[jet,over,'modifier_'+jet,'modifier_'+over,'modifier_rattletrap_overheated',hook,'modifier_stunned'];
 const link=(start,end,serial,kind,k,ms,j=0)=>[start,j,kind,0,0,serial,11+j,11,k,end,ms,55,13];
 const d={id:1,heroNames:['rattletrap','axe'],teams:[2,3],duration:10,mapBuild:'dota_v7055',events:[],
  frames:[[0,0,[12000,13000].map(x=>[x,15000,100,100,10,10,10,13,[],[]])]],
  battle:{version:1,names,life:[[0,1,5000,0],[0,1]],paths:[[],[]],moves:[],channels:[],globals:[],regions:[],hits:[],
   flights:[],casts:[[500,0,0,-1,13,11,55,0,14,1,4,8,0,12000,15000,0],
    [1700,5,0,-1,13,11,55,0,51,1,4,8,0,12000,15000,0]],
   links:[link(500,1000,1,2,0,-1),link(1300,1500,2,2,0,-1),link(1600,5500,3,2,0,-1),
    link(1300,2400,4,3,1,18000),link(2400,3400,5,4,1,3000),link(2000,2700,6,6,5,1800,1)]}};
 d.battle.regions.push([2000,2000,1,0,13000,15000,262.5,0,0,2056,2000,[],[],0,2000,0,0,0,2000,-1,0,262.5,2000,2000,-1]);
 const {at,index}=load(d);
 const airborne=t=>states(at(t),jet).length;
 assert.deepEqual([.499,.5,1,1.3,1.5,1.6,5].map(airborne),[0,1,0,1,0,1,0]);
 assert.equal(of(at(1.01).casts,jet).length,0,'an early toggle removes the whole marker');
 assert.equal(states(at(2.3),over)[0].remaining,17000,'no early removal spoiler');
 assert.equal(states(at(2.4),over)[0].hot,true);
 assert.equal(of(at(2.1).areas,hook).find(z=>z.impact).radius,262.5);
 assert.equal(of(at(2.1,'dire').areas,hook).length,0);
 assert.equal(states(at(2.1),hook)[0].remaining,1700);
 assert.equal(states(at(2.7),hook).length,0);
 assert.equal(states(at(3.4),over).length,0);
 assert.equal(states(at(2,'dire'),jet).length,0);
 const redacted=[...at(2,'dire').clockStates.values()];
 assert.ok(redacted.length===1&&redacted[0].key===null,'hidden caster with visible own stun');
 assert.ok(!JSON.stringify([...at(2,'dire').clockStates]).includes(hook));
 index.p.overrides['state:modifier_'+jet]=false;
 assert.equal(airborne(1.4),0);
 d.battle.links=[];
 const old=load(d);
 assert.equal(old.at(.6).clockStates.size,0);
 assert.equal(of(old.at(.6).casts,jet).length,1);
 console.log('PASS simulated repeated toggle, death, early end, enhanced hook, overheat, fog, state switch, legacy cast');
}
function real(dir){
 const d=JSON.parse(fs.readFileSync(path.join(dir,'9165149911.json'))),b=d.battle;
 const {at,index,slot,run}=load(d),name=i=>b.names[i],key=i=>name(b.casts[i][1]);
 const rings=(t,k,s='all')=>of(at(t,s).areas,k),gears=t=>rings(t,cogs).filter(z=>z.unit);
 const flights=(t,k,s='all')=>of(at(t,s).flights,k);
 const rockets=b.flights.filter(r=>name(r[2])===flare);
 const lights=b.regions.filter(r=>key(r[2])===flare&&(r[9]&8));
 assert.equal(gears(41.3).length,8);
 assert.ok(gears(41.3).every(z=>z.charged));
 assert.equal(new Set(gears(41.3).map(z=>z.owner)).size,8);
 const pushed=gears(42.467).find(z=>z.trail&&!z.charged);
 assert.ok(pushed);
 assert.notDeepEqual(gears(42.7).find(z=>z.owner===pushed.owner).point,pushed.point);
 assert.equal(gears(46.334).length,0);
 assert.ok(of(at(45.8).moves,cogs).some(m=>m.actor===slot('earthshaker')&&!m.ended));
 assert.ok(states(at(45.8),cogs).some(m=>m.target===slot('earthshaker')));
 const killed=gears(780).find(z=>!gears(784.11).some(other=>other.owner===z.owner));
 assert.ok(killed&&gears(784.11).length>0,'destroyed before neighbours');
 // A second Nevermore handle, separate from the selected Shadow Fiend.
 const pushedCopy=(t,side)=>rings(t,cogs,side).find(z=>z.owner===1476635);
 assert.deepEqual([...pushedCopy(862.5,'all').point],[20246.094,16385.375]);
 assert.ok(pushedCopy(862.7,'all').point[0]>20246.1);
 assert.ok(!pushedCopy(863.233,'all')&&!pushedCopy(862.7,'rad')&&!pushedCopy(862.7,'dire'));
 assert.equal(flights(312.065,flare).length,1);
 assert.equal(rings(312.1,flare)[0].normal,6000);
 assert.equal(rings(312.1,flare)[0].radius,600);
 assert.equal(rings(318.1,flare).length,0);
 assert.equal(flights(661.02,hook).length,1);
 assert.equal(flights(661.02,hook)[0].target,-1,'anchor remains private in flight');
 assert.equal(rings(661.1,hook).find(z=>z.latch).target,slot('nevermore'));
 const travel=of(at(661.2).moves,hook)[0];
 assert.equal(travel.actor,slot('rattletrap'));
 assert.ok(!travel.ended&&travel.dest[0]<travel.origin[0]);
 const hit=of(at(661.333).hits,hook)[0];
 assert.ok(hit.arrival&&hit.amount===53&&hit.target===slot('nevermore'));
 assert.equal(states(at(661.38),hook).length,1,'repeated stuns on one target');
 assert.ok(rings(661.333,hook).some(z=>z.radius===175));
 assert.equal(gears(661.72).length,8);
 assert.ok(rings(858.16,hook).some(z=>z.ally&&z.target===slot('axe')));
 assert.ok(!states(at(858.16),hook).some(z=>z.target===slot('axe')));
 assert.ok(rings(941.96,hook).some(z=>z.latch&&!z.owner));
 assert.equal(of(at(941.96).moves,hook).length,0);
 assert.ok(rings(1196.02,hook).some(z=>z.unitKey?.includes('ranged')));
 assert.ok(of(at(1196.25).hits,hook).some(z=>z.collision&&z.target===slot('silencer')));
 assert.equal(states(at(1422.5),jet).length,1);
 assert.equal(states(at(1425.833),jet).length,0);
 assert.equal(states(at(1957.067),over)[0].remaining,18000);
 assert.equal(states(at(1959.2),battery)[0].remaining,13000);
 assert.equal(of(at(1960.6).hits,battery).length,0);
 assert.equal(gears(1960.234).length,8);
 assert.ok(gears(1960.234).every(z=>z.enhanced));
 assert.equal(flights(1968.333,flare).length,1);
 assert.equal(flights(1968.8,flare).length,3);
 assert.ok(states(at(1969.167),flare).some(s=>s.target===slot('bex')&&s.remaining===540));
 assert.ok(!states(at(1969.433),flare).some(s=>s.target===slot('bex')),'first slow ended early');
 assert.ok(states(at(1969.5),flare).some(s=>s.target===slot('drow_ranger')&&s.remaining===540));
 assert.ok(!states(at(1969.51,'rad'),flare).length,'mask 14 hides rocket source');
 assert.equal(rings(1969.3,flare).length,1);
 assert.equal(rings(1969.4,flare).length,2);
 const three=rings(1969.51,flare);
 assert.equal(new Set(three.map(z=>String(z.point))).size,3);
 assert.ok(three.every(z=>z.radius===600&&z.normal===8100));
 assert.equal(rings(1977.3,flare).length,2);
 assert.equal(states(at(1975.16),over)[0].hot,true);
 assert.equal(states(at(1978.11),over).length,0);
 assert.equal(rockets.length,116);assert.equal(lights.length,116);
 assert.equal(lights.filter(z=>z[7]===8100).length,19);
 assert.equal(b.flights.filter(r=>name(r[2])===hook).length,21);
 assert.equal(b.moves.filter(r=>key(r[2])===hook).length,19);
 assert.equal(b.regions.filter(r=>key(r[2])===hook&&r[6]===175).length,17);
 assert.equal(b.regions.filter(r=>key(r[2])===cogs&&(r[9]&16)).length,328);
 for(const f of rockets){
  const [start,end]=f,t=(start+end)/2000;
  assert.ok(lights.some(z=>z[0]===end&&z[2]===f[6]&&Math.abs(z[4]-f[10]-f[12]*f[16]/2250)<1&&
   Math.abs(z[5]-f[11]-f[13]*f[16]/2250)<1),'independent CP1 and illumination');
  assert.ok(flights(t,flare).some(v=>v.handle===f[9])||start===end);
 }
 const snapshot=()=>JSON.stringify([flights(1968.8,flare),rings(1969.51,flare),states(at(1969.51),over)]);
 const observed=snapshot();
 for(const side of ['rad','dire','all']){
  assert.equal(flights(1968.8,flare,side).length,side==='rad'?0:3);
  assert.equal(rings(1969.51,flare,side).length,side==='rad'?0:3);
  assert.equal(flights(661.02,hook,side).length,side==='rad'?0:1);
 }
 at(2310);at(0);assert.equal(snapshot(),observed);
 for(const g of ['skill','state'])run('BattleIndex').select(index.p,g,'all');
 assert.equal(snapshot(),observed);
 for(const [t,k] of [[661.18,hook],[45.81,cogs],[1969.63,flare],[1961,battery],[1423,jet],[1976,over]]){
  index.p.overrides['skill:'+k]=false;
  const s=at(t);
  assert.ok(![...s.casts,...s.areas,...s.moves,...s.flights,...s.hits,...s.clockStates.values()].some(r=>r.key===k));
  delete index.p.overrides['skill:'+k];
 }
 index.p.layers.states=false;assert.equal(at(1961).clockStates.size,0);
 index.p.layers.flights=false;assert.equal(flights(1968.8,flare).length,0);assert.equal(of(at(661.16).moves,hook).length,0);
 assert.equal(rings(1969.51,flare).length,3);
 index.p.layers.areas=false;assert.equal(gears(1960.6).length,0);assert.equal(rings(1969.51,flare).length,0);
 console.log('PASS 9165149911, 21 hooks, 19 pulls, 328 cogs, 116 flare/illumination pairs, three views and filters');
}
function legacy(dir){
 const {at}=load(JSON.parse(fs.readFileSync(path.join(dir,'9165149911.json'))));
 const gears=of(at(41.5).areas,cogs);
 assert.equal(gears.length,8);
 assert.ok(gears.every(g=>g.charged===null),'old entities have no charge history');
 assert.equal(of(at(661.055).casts,hook).length,1);
 for(const team of ['all','rad','dire'])for(const t of [661.055,661.2,661.39,1423,1968.9,1969.63,1975.43]){
  const s=at(t,team);
  assert.equal(s.clockStates.size,0);
  assert.ok(!s.flights.some(f=>f.key===hook||f.key===flare));
 }
 console.log('PASS legacy 9165149911, three views, independent cogs without invented charge or flights');
}
module.exports={synthetic,real};

function runFromCli(){
 synthetic();
  if(process.argv[2])real(process.argv[2]);
  if(process.argv[3])legacy(process.argv[3]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
