// node scripts/test-battle-mars.cjs [new exports] [old exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('../../../scripts/battle-tests/records.cjs'),{load}=require('../../../scripts/battle-tests/player.cjs');
const spear='mars_spear',rebuke='mars_gods_rebuke',shield='mars_bulwark',arena='mars_arena_of_blood';
const pin='modifier_'+spear+'_stun',impale='modifier_'+spear+'_impale',active='modifier_'+shield+'_active';
const wall='modifier_'+arena+'_spear',knock='modifier_knockback',burn='modifier_special_mars_spear_burning_trail_burn';
const skills=[spear,rebuke,shield,arena],cues=(s,kind,key)=>Array.from(s.mars).filter(m=>m.kind===kind&&(!key||m.key===key));
const one=(s,kind,key)=>cues(s,kind,key)[0],rings=s=>Array.from(s.areas).filter(z=>z.mars);
const shots=s=>Array.from(s.flights).filter(f=>f.mars),targets=(s,kind,key)=>cues(s,kind,key).map(m=>m.target).sort();
const snap=s=>JSON.stringify([s.mars,rings(s),shots(s)]);
const modes=({run},mode)=>run("for(const g of ['skill','state'])BattleIndex.select(battle.p,g,'"+mode+"')");
function make(){
 const names=[...skills,pin,impale,active,wall,knock,burn,'modifier_black_king_bar_immune','item_black_king_bar'];
 const d=fixture(['mars','axe','lion','sand_king','drow_ranger'],names),b=d.battle;
 d.frames=d.frames.slice(0,1);b.diagnostics={marsEvidence:1};
 const cast=(t,key,flags=0)=>[t,names.indexOf(key),0,-1,15,500,600+names.indexOf(key),0,t/10,4,flags,5,0,12000,13000,t/10-3,0,0,0,t];
 b.casts=[cast(500,arena),cast(1000,spear,4),cast(1900,rebuke),cast(2700,shield),cast(2700,shield),
  cast(3800,arena,2),cast(4200,shield),cast(4200,shield),cast(7000,spear),cast(9600,spear)];
 const flight=(id,end)=>[b.casts[id][0],end,0,0,-1,2,id,500,0,300+id,12000,13000,1400,0,0,0,1200,0,125,125];
 b.flights=[flight(1,1450),flight(8,7800),flight(9,10420)];
 const arenaRow=(id,end,x)=>[b.casts[id][0],end,id,900+id,x,13000,550,end-b.casts[id][0],15,71,
  b.casts[id][0]+100,[],[],1,b.casts[id][0],200+id,0,0,b.casts[id][0]];
 b.regions=[arenaRow(0,6100,12000),arenaRow(5,10400,12500),
  [1450,1450,1,301,12630,13000,0,0,0,3082,1450,[],[],0,1450,0,0,0,1450,-1,0,0,1000,1450,-1],
  [1900,1900,2,1001,12000,13000,575,0,15,2062,1900,[],[],4,1900,0,11400,13600,1900]];
 b.regions[0][12]=[1490,12550,13000,2,1490,12000,12450,4];
 const link=(t,end,mod,id,j,serial,normal=end-t)=>[t,j,names.indexOf(mod),0,0,serial,500+j,500,
  b.casts[id][1],end,normal,b.casts[id][6],15,id];
 b.links=[
  link(1000,1500,impale,1,1,10,-1000),link(1070,1500,impale,1,2,11,-1000),
  link(1450,3500,pin,1,1,12,2700),link(1450,1700,pin,1,2,13,2200),
  link(1490,1640,wall,0,2,14),link(1900,2200,knock,2,2,15),link(1900,2200,knock,2,3,16),
  link(1900,2050,knock,2,4,17),link(2700,4200,active,3,0,18,-1000),
  link(7040,7340,impale,8,1,19,-1000),link(7090,7740,impale,8,2,20,-1000),
  link(7150,7400,knock,8,3,21)
 ];
 b.life[1].push(1900,0,2300,1);b.life[0].push(3950,0,4000,1);
 const move=(t,end,id,j,s,x1,y1,x2,y2)=>[t,end,id,j,x1,y1,x2,y2,15,500+j,0,s];
 b.moves=[
  move(1000,1450,1,1,10,12100,13000,12580,13000),move(1070,1450,1,2,11,12200,13000,12580,13000),
  move(1490,1640,0,2,14,12580,13000,12430,13000),
  move(1900,2200,2,2,15,12430,13000,12410,13145),move(1900,2200,2,3,16,12600,13000,12460,13050),
  move(1900,2050,2,4,17,12800,13000,12740,13030),move(7040,7340,8,1,19,12100,13000,12400,13000),
  move(7150,7400,8,3,21,12460,13050,12460,13200)
 ];
 const hit=(t,id,j,x=12200,y=13000)=>[t,id<0?0:b.casts[id][1],0,j,15,x,y,t/10,500+j,10,0,0,512,id];
 b.hits=[hit(1000,1,1),hit(1070,1,2),hit(1490,0,2),hit(1490,0,2),hit(1550,-1,2),
  hit(1900,2,2),hit(1900,2,3),hit(1900,2,4),hit(2000,-1,2),hit(7150,8,3),hit(7210,8,4),hit(7320,-1,4),hit(9700,-1,1)];
 b.phases=[[2700,3100,0,2,500,0,12000,13000,13000,13000,15,18,0],
  [3100,4200,0,2,500,0,11800,13000,11800,14000,15,18,90000]];
 b.paths[0]=[0,12000,13000,2700,0,0,400,-200,0];
 b.paths[1]=[0,12100,13000,1000,0,0,450,480,0,5590,-480,0,300,300,0];
 b.paths[2]=[0,12200,13000,1070,0,0,380,380,0,40,0,0,150,-150,0,260,0,0,300,-20,145];
 b.paths[3]=[0,12600,13000,1900,0,0,300,-140,50,4950,0,0,250,0,150];
 b.paths[4]=[0,12800,13000,1900,0,0,150,-60,30];
 d.events=[[155,1.55,'modifier_add','mars','lion',burn,1,2,null,spear,15,null],
  [355,3.55,'modifier_remove','mars','lion',burn,1,2,null,spear,15,null]];
 return d;
}
// The game sends the same tip + velocity for a tree, a building and a
// cliff. The obstacle below is the test setup, never an input class tag.
// In the Arena case only a separate wall strike can establish a second hit.
function collisions(){
 for(const [fixtureName,dx,dy] of [['tree',1,0],['building',.6,.8],['cliff',0,-1],['arena',-1,0]]){
  const d=fixture(['mars','axe'],[...skills,pin,impale]),b=d.battle;
  const along=n=>[12000+n*dx,13000+n*dy],tip=along(560),body=along(515),start=along(140);
  b.diagnostics={marsEvidence:1};
  b.casts=[[1000,0,0,-1,15,500,600,0,100,1,0,5,0,12000,13000,95,0,0,0,1000]];
  b.flights=[[1000,1400,0,0,-1,2,0,500,0,301,12000,13000,1400*dx,1400*dy,0,0,900,0,125,125]];
  b.regions=[[1400,1400,0,301,...tip,0,0,0,3082,1400,[],[],0,1400,0,0,0,1400,-1,0,0,1000,1400,-1]];
  b.links=[[1100,1,5,0,0,10,501,500,0,1433,-1000,600,15,0],[1400,1,4,0,0,11,501,500,0,2400,1300,600,15,0]];
  b.moves=[[1100,1400,0,1,...start,...body,15,501,0,10]];
  b.paths[1]=[0,...start,1100,0,0,300,body[0]-start[0],body[1]-start[1]];
  b.hits=[[1100,0,0,1,15,...start,110,501,90,0,0,512,0]];
  if(fixtureName==='arena'){
   b.casts.push([500,3,0,-1,15,500,603,0,50,2,0,5,0,12000,13000,45,0,0,0,500]);
   b.regions.push([500,6100,1,901,...along(10),550,5600,15,79,600,[],[1433,...tip,1],1,500,201,0,0,500]);
   b.hits.push([1433,3,0,1,15,...body,143,501,110,0,0,512,1]);
  }
  const complete=load(d).at;
  assert.equal(shots(complete(1.399)).length,1,fixtureName);
  assert.deepEqual(targets(complete(1.399),'carry'),[1]);
  const landed=complete(1.4);
  assert.deepEqual(Array.from(one(landed,'impact').point),tip,fixtureName);
  assert.deepEqual(targets(landed,'pin'),[1]);
  assert(!shots(landed).length&&!one(landed,'push')&&!one(landed,'drag'));
  assert(!one(complete(2.4),'pin'));
  if(fixtureName==='arena'){
   assert.deepEqual(Array.from(one(complete(1.433),'contact',arena).wall),tip);
   assert(!one(complete(1.433),'push'));
  }
  const missingParticle=structuredClone(d);
  missingParticle.battle.regions.shift();
  const statusOnly=load(missingParticle).at(1.4);
  assert(one(statusOnly,'pin')&&!one(statusOnly,'impact'));
  const missingStun=structuredClone(d);
  missingStun.battle.links.pop();
  const released=load(missingStun).at(1.4);
  assert(!one(released,'pin'));
  assert.deepEqual(Array.from(one(released,'release').dest),body,fixtureName);
  missingStun.battle.moves=[];
  assert(!one(load(missingStun).at(1.4),'release'));
 }
}
function synthetic(...args){
 return require('./checks-synthetic.cjs')(
  {collisions,make,load,modes,assert,rings,targets,shots,cues,arena,one,snap,spear,rebuke,shield,pin,active},...args);
}
const doubles={
 9166189874:[[3106367,'sand_king','alchemist'],[3419867,'drow_ranger','viper']],
 9166799960:[[2314334,'marci','undying']],9168079887:[[1874367,'wisp','drow_ranger']]
};
function scenes(...args){
 return require('./checks-scenes.cjs')(
  {modes,doubles,assert,targets,cues,shots,snap,spear,one,pin,arena,rebuke,burn,rings},...args);
}
const ids=[9165559999,9166189874,9166799960,9168079887,9166189909,9168349947];
const read=(dir,id)=>JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8'));
function overlappingArenas(dir){
 const d=read(dir,'9165777206'),b=d.battle,{at,slot,index}=load(d);
 const walls=b.regions.filter(r=>b.names[b.casts[r[2]][1]]===arena);
 const damage=b.hits.filter(h=>h[2]===slot('mars')&&b.names[h[1]]===arena&&h[3]>=0&&h[9]>0);
 assert.equal(walls.length,14);
 assert.equal(walls.filter(r=>b.casts[r[2]][10]&2).length,7);
 const strikes=damage.filter(h=>h[13]>=0),pushes=b.links.filter(l=>l[3]===slot('mars')&&b.names[l[2]]===wall);
 assert.equal(strikes.length,40);assert.equal(pushes.length,26);
 const expected=new Set([...strikes.map(h=>[h[13],h[3],h[0]].join('/')),...pushes.map(l=>[l[13],l[1],l[0]].join('/'))]);
 assert.equal(expected.size,46);
 assert.equal(walls.reduce((n,z)=>n+z[12].length/4,0),46);
 for(const z of walls)for(let i=0;i<z[12].length;i+=4){
  const [t,x,y,target]=z[12].slice(i,i+4);
  assert(expected.delete([z[2],target,t].join('/')));
  assert(z[10]<=t&&t<z[1]&&Math.abs(Math.hypot(x-z[4],y-z[5])-z[6])<2);
  for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);
   const flashes=cues(s,'contact',arena).filter(m=>m.cast===z[2]&&m.target===target&&m.phase===0);
   assert(flashes.length<=1);
   if(side==='all')assert.equal(flashes.length,1);
   if(index.alive(target,t)&&!index.hero(target,t,side))assert.equal(flashes.length,0);
   for(const m of flashes)if(side==='all'||m.wall){
    assert(rings(s).some(r=>r.cast===m.cast));
    assert.deepEqual(Array.from(m.wall),[x,y]);
   }
  }
 }
 assert.equal(expected.size,0);
 const pair=walls.filter(z=>z[0]>=2807500&&z[0]<2813000),[first,second]=pair;
 assert.deepEqual(pair.map(z=>[z[0],z[10],z[1],z[6]]),[
  [2807533,2807667,2814134,550],[2812733,2812867,2819334,550]]);
 assert.notEqual(first[3],second[3]);assert.notDeepEqual(first.slice(4,6),second.slice(4,6));
 const bone=slot('clinkz');
 // Even a public damage log must not disclose a hidden contact point.
 assert(strikes.some(h=>h[0]===2535067&&h[3]===bone&&h[4]===15));
 assert(!targets(at(2535.067,'rad'),'contact',arena).includes(bone));
 assert(targets(at(2535.067,'dire'),'contact',arena).includes(bone));
 assert(!damage.some(h=>h[0]===2812900&&h[3]===bone));
 assert.deepEqual(damage.filter(h=>h[0]===2813333).map(h=>h[9]),[1,5,5]);
 for(const side of ['all','rad','dire']){
  const scene=t=>at(t,side);
  // The first cast was hidden from Dire. Seeing the second must not reveal it.
  const visible=side==='dire'?[second]:pair;
  assert.deepEqual(rings(scene(2812.732)).map(z=>z.cast),side==='dire'?[]:[first[2]]);
  assert.deepEqual(rings(scene(2812.733)).map(z=>[z.cast,z.warning]),visible.map(z=>[z[2],z===second]));
  assert.deepEqual(rings(scene(2812.867)).map(z=>[z.cast,z.warning]),visible.map(z=>[z[2],false]));
  for(const [t,x,y] of [[2812.9,16352,23071],[2813.9,16521,22928]]){
   const s=scene(t);
   assert.deepEqual(rings(s).map(z=>z.cast),visible.map(z=>z[2]));
   assert.deepEqual(rings(s).map(z=>z.remaining),visible.map(z=>z[1]-Math.round(t*1000)));
   assert.deepEqual(cues(s,'contact',arena).map(m=>[m.cast,m.target,...m.wall]),[[second[2],bone,x,y]]);
   assert.deepEqual(cues(s,'push',arena).map(m=>[m.cast,m.target]),[[second[2],bone]]);
  }
  assert(!one(scene(2813.333),'contact',arena));
  assert.deepEqual(rings(scene(2814.134)).map(z=>z.cast),[second[2]]);
  assert.equal(rings(scene(2819.334)).length,0);
 }
 index.p.overrides['skill:'+arena]=false;
 assert.equal(rings(at(2812.9)).length,0);assert(!at(2812.9).mars.some(m=>m.key===arena));
 console.log('9165777206 overlapping arenas passed');
}
function real(...args){
 return require('./checks-real.cjs')(
  {ids,read,assert,skills,spear,active,pin,shield,impale,knock,rebuke,arena,load,burn,cues,shots,one,rings,wall,scenes},...args);
}
module.exports={synthetic,overlappingArenas};

function runFromCli(){
 synthetic();
  if(process.argv[2])real(process.argv[2],process.argv[3]);
  if(process.argv[4])overlappingArenas(process.argv[4]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
