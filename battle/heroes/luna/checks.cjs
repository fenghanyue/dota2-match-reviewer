// node scripts/test-battle-luna.cjs [directory of 12 exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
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
function synthetic(...args){
 return require('./checks-synthetic.cjs')(
  {fixture,load,assert,hits,eclipse,zones,orbit,point,beam,marks,stun,passive,glaive,night,shield},...args);
}
const ids=['9165559999','9166639742','9166799984','9166999993','9167179997','9167618065',
 '9167749591','9168509880','9168539206','9169723650','9169799833','9169987940'];
const extras=['9168402863','9169282064'];
function acceptance(...args){
 return require('./checks-acceptance.cjs')(
  {assert,passive,glaive,zones,eclipse,hits,beam,marks,orbit,point},...args);
}
function audit(...args){
 return require('./checks-audit.cjs')(
  {ids,fs,path,assert,load,beam,orbit,eclipse,glaive,zones,night,hits,stun,point,acceptance},...args);
}
module.exports={synthetic,audit};

function runFromCli(){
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
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
