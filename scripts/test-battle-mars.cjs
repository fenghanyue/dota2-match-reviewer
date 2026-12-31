// node scripts/test-battle-mars.cjs [new exports] [old exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./test-battle-earthshaker.cjs'),{load}=require('./test-battle.cjs');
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
function synthetic(){
 collisions();
 const d=make(),model=load(d),{at,index}=model;
 for(const mode of ['default','all']){
  modes(model,mode);
  assert.equal(rings(at(.55))[0].warning,true);
  assert.equal(rings(at(.6))[0].warning,false);
  assert.deepEqual(targets(at(1),'carry'),[1]);
  assert.deepEqual(targets(at(1.069),'carry'),[1]);
  assert.deepEqual(targets(at(1.07),'carry'),[1,2]);
  assert.equal(shots(at(1.26)).length,1);
  assert.equal(shots(at(1.26))[0].width,125);
  assert.deepEqual(targets(at(1.449),'drag'),[1,2]);
  const both=at(1.45);
  assert.equal(shots(both).length,0);assert.equal(cues(both,'carry').length,0);
  assert.deepEqual(cues(both,'pin').map(m=>m.remaining),[2700,2200]);
  assert.equal(cues(both,'impact').length,1);
  assert.deepEqual(targets(at(1.55),'contact',arena),[2]);
  assert.deepEqual(Array.from(one(at(1.55),'contact',arena).wall),[12550,13000]);
  assert.equal(rings(at(1.55))[0].radius,550);assert.equal(rings(at(1.55))[0].point[0],12000);
  assert(!snap(at(1.55)).includes('12450')); // no contact record for the other wall point
  assert.deepEqual(targets(at(1.55),'push',arena),[2]);
  assert.equal(one(at(1.55),'push').dest[0],12520);
  assert.equal(cues(at(1.55),'contact',spear).length,0);
  assert.equal(at(1.55).hits.length,0);assert.equal(at(1.55).badges.size,0);
  assert.deepEqual(targets(at(1.7),'pin'),[1]);
  assert.deepEqual(targets(at(1.9),'pin'),[]);assert.deepEqual(targets(at(2.31),'pin'),[]);
  assert.equal(one(at(1.9),'fan').radius,575);
  assert.equal(one(at(1.9),'fan').axis[0],11400);assert.equal(one(at(2.2),'fan').axis[1],13600);
  assert.deepEqual(targets(at(2.01),'push',rebuke),[2,3,4]);
  assert.equal(cues(at(2.05),'push').find(m=>m.target===4).ended,true);
  assert.equal(one(at(2.28),'fan'),undefined);assert.equal(one(at(2.44),'push'),undefined);
  assert.equal(cues(at(2.7),'shield').length,1);
  assert.equal(one(at(3.099),'shield').yaw,0);assert.equal(one(at(3.1),'shield').yaw,Math.PI/2);
  assert.equal(at(3.1).casts.length,0);assert.equal(at(3.1).toggles.length,0);
  assert.equal(one(at(3.95),'shield'),undefined);assert.equal(one(at(4.01),'shield'),undefined);
  assert.deepEqual(rings(at(4)).map(z=>z.remaining),[2100,6400]);
  assert.deepEqual(rings(at(6.1)).map(z=>z.remaining),[4300]);assert.equal(rings(at(10.4)).length,0);
  assert.deepEqual(targets(at(7.25),'carry'),[1]); // ordinary spear, ignore the spurious second serial
  assert.deepEqual(targets(at(7.25),'push'),[3]);
  assert.deepEqual(targets(at(7.25),'contact'),[3,4]); // includes damage without a controller
  assert.deepEqual(targets(at(7.34),'release'),[1]);
  assert.equal(shots(at(7.6)).length,1);assert.equal(cues(at(7.6),'carry').length,0);
  assert.equal(shots(at(9.7)).length,1);assert.equal(at(9.7).mars.length,0); // empty shot + burn
  assert.equal(shots(at(10.42)).length,0);
  const snapshot=snap(at(1.5));at(10);at(3.12);at(.5);assert.equal(snap(at(1.5)),snapshot);
  for(const [key,time,kind] of [[spear,1.5,'pin'],[rebuke,2,'fan'],[shield,3,'shield'],[arena,1.5,'contact']]){
   index.p.overrides['skill:'+key]=false;
   assert(!at(time).mars.some(m=>m.key===key));
   if(key===spear)assert.equal(shots(at(1.21)).length,0);
   if(key===arena)assert.equal(rings(at(4)).length,0);
   delete index.p.overrides['skill:'+key];assert(one(at(time),kind,key));
  }
 }
 modes(model,'none');assert(!at(1.5).mars.length);assert(!shots(at(1.2)).length);assert(!rings(at(4)).length);
 modes(model,'default');index.p.overrides['state:'+pin]=false;assert(!one(at(1.51),'pin'));
 assert(one(at(1.51),'impact'));index.p.layers.flights=false;assert(!one(at(1.51),'impact'));index.p.layers.flights=true;
 index.p.overrides['state:'+active]=false;assert(!one(at(3),'shield'));
 index.p.layers.areas=false;assert.equal(shots(at(1.1))[0].width,0);assert(!one(at(2),'fan'));assert(!rings(at(4)).length);

 const detached=make();
 detached.battle.moves[0][1]=detached.battle.links[0][9]=1350;
 detached.battle.moves[0][6]=12400;
 detached.battle.casts[2][0]=detached.battle.regions[3][0]=1350;
 detached.battle.paths[1]=[0,12100,13000,1000,0,0,270,220,0,80,80,0,300,150,0];
 detached.battle.links.push([1350,1,8,0,0,22,501,500,1,1650,300,601,15,2]);
 detached.battle.moves.push([1350,1650,2,1,12320,13000,12550,13000,15,501,0,22]);
 for(const [ms,mask] of [[1050,14],[1200,15]]){
  const frame=structuredClone(detached.frames[0]);
  frame[0]=ms/10;frame[1]=ms/1000;frame[2][1][7]=mask;detached.frames.push(frame);
 }
 const handover=load(detached).at;
 assert.deepEqual(targets(handover(1.35),'release'),[1]);
 assert.deepEqual(targets(handover(1.35),'carry'),[2]);
 assert(!one(handover(1.45),'release'));
 assert.deepEqual(targets(handover(1.45),'pin'),[1,2]);
 // No cross-view reuse of a release from a concealed flight.
 for(const side of ['all','rad','dire','rad','all']){
  const push=one(handover(1.54,side),'push',rebuke);
  assert.equal(push.origin[0],side==='rad'?12320:12400);
 }
 const obscured=structuredClone(detached);
 obscured.battle.links[0][12]=5;
 assert.equal(one(load(obscured).at(1.54,'dire'),'push',rebuke).origin[0],12320);
 const overlap=make();
 overlap.battle.regions[1][4]=12000;
 const same=load(overlap),labels=[];
 same.run('battle.heroRules.find(r=>r.id==="mars").draw')({scene:same.at(4),points:[],px:p=>p,unit:.1,zoom:8,size:32,
  inView:()=>true,label:(...args)=>labels.push(args),circle:()=>{},art:()=>'',clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
  ctx:{beginPath(){},arc(){},stroke(){}}});
 assert.equal(labels.length,2);
 assert.notDeepEqual(labels[0][1],labels[1][1]);assert.notEqual(labels[0][5],labels[1][5]);
 // Simultaneous wall strikes belong to their own ring and visibility mask.
 const walls=make(),b=walls.battle;
 b.regions[0][12].push(4500,12000,13550,3);
 b.regions[1][12].push(4500,12500,12450,4);
 b.hits.push([4500,3,0,3,10,12000,13540,450,503,100,0,0,512,0],
  [4500,3,0,4,15,12500,12460,450,504,100,0,0,512,5]);
 const concurrent=load(walls).at;
 const strikes=side=>cues(concurrent(4.5,side),'contact',arena).map(m=>[m.cast,m.target,...m.wall]);
 const both=[[0,3,12000,13550],[5,4,12500,12450]];
 assert.deepEqual(strikes('all'),both);assert.deepEqual(strikes('dire'),both);
 assert.deepEqual(strikes('rad'),both.slice(1));assert.equal(rings(concurrent(4.5,'rad')).length,2);
 assert(!snap(concurrent(4.5,'rad')).includes('13550'));
 assert.equal(cues(concurrent(4.73),'contact',arena).length,0);
 // A portrait covers the endpoint of a 150-unit push even at 8×.
 // The arrowhead must remain legible without moving the actual landing.
 for(const length of [4,22]){
  const segments=[],landings=[];
  const m={kind:'push',key:rebuke,origin:[100,100+length],dest:[100,100],target:2,ended:true,phase:0};
  same.run('battle.heroRules.find(r=>r.id==="mars").draw')({scene:{mars:[m],areas:[],flights:[]},points:[{i:2,u:100,v:100}],
   px:p=>p,size:32,ctx:{save(){},restore(){}},path:s=>segments.push(s),circle:(...a)=>landings.push(a)});
  const head=segments.find(s=>s.length===3);
  assert(head[1][1]>120&&head[0][1]>head[1][1]&&head[2][1]>head[1][1]);
  assert(landings.some(([x,y,r])=>x===100&&y===100&&r>16));
 }
 // A hidden target returning to vision does not disclose its earlier path.
 const hidden=make(),frame=hidden.frames[0],hide=(ms,j,mask)=>{
  const row=structuredClone(frame);row[0]=ms/10;row[1]=ms/1000;row[2][j][7]=mask;hidden.frames.push(row);
 };
 hide(1200,1,14);hide(1510,1,15);hide(2010,4,14);hide(2090,4,15);hide(2750,0,13);hide(2950,0,15);
 hidden.battle.paths[1]=[0,12100,13000,1000,0,0,100,80,45,350,400,-45];
 const view=load(hidden).at;
 assert.deepEqual(targets(view(1.1,'rad'),'carry'),[1,2]);
 const partial=one(view(1.15,'rad'),'drag');
 assert.deepEqual(Array.from(partial.dest),[12180,13045]);
 assert(partial.trail.every(([x])=>x<=12180));
 assert.equal(one(view(1.15),'drag').trail[1][1],13045);
 assert.deepEqual(targets(view(1.2,'rad'),'carry'),[2]);
 assert.deepEqual(targets(view(1.55,'rad'),'pin'),[2]);
 assert.deepEqual(targets(view(1.55,'all'),'pin'),[1,2]);
 assert.equal(shots(view(1.2,'dire')).length,0);
 assert(!targets(view(2.1,'rad'),'push').includes(4));assert(targets(view(2.1),'push').includes(4));
 assert(!one(view(2.8,'dire'),'shield'));assert(!one(view(3,'dire'),'shield'));assert(one(view(3,'rad'),'shield'));
 const emerging=make(),seen=structuredClone(emerging.frames[0]);
 emerging.frames[0][2][3][7]=14;
 seen[0]=190;seen[1]=1.9;emerging.frames.push(seen);
 const edge=load(emerging).at;
 assert(targets(edge(1.92,'rad'),'contact').includes(3));
 assert(!targets(edge(1.92,'rad'),'push').includes(3));
 assert(targets(edge(1.92),'push').includes(3));
 const unknown=make();
 unknown.frames[0][2][0][7]=13;
 const enemy=load(unknown).at(1.52,'dire');
 assert(!enemy.mars.length&&!rings(enemy).length&&!shots(enemy).length);
 assert.equal(enemy.badges.get(1)[0].skill,null);
 // Portraits can stay visible while the event or previous packet does not.
 const restricted=make();
 for(const h of restricted.battle.hits)h[4]=5;
 restricted.battle.moves[0][4]=11900;restricted.battle.moves[0][8]=10;
 const masked=load(restricted).at;
 assert.equal(one(masked(1.2,'rad'),'drag').origin[0],12100);
 assert.equal(one(masked(1.2),'drag').origin[0],11900);
 assert(!one(masked(1.51,'dire'),'contact'));
 assert.deepEqual(Array.from(one(masked(1.51,'rad'),'contact',arena).wall),[12550,13000]);
 // The push and its wall particle survive even when damage is absorbed.
 const absorbed=make(),ab=absorbed.battle;
 ab.hits=ab.hits.filter(h=>h[13]!==0);
 ab.links.find(l=>l[5]===14)[12]=5;
 const shielded=load(absorbed).at;
 assert.deepEqual(targets(shielded(1.49),'contact',arena),[2]);
 assert.deepEqual(Array.from(one(shielded(1.49,'rad'),'contact',arena).wall),[12550,13000]);
 assert(!one(shielded(1.49,'dire'),'contact',arena));
 assert(!one(shielded(1.72),'contact',arena));
 ab.regions[0][12]=[];
 assert(!one(load(absorbed).at(1.49),'contact',arena));
 const repeated=make();
 repeated.battle.links.push(repeated.battle.links[2].slice());
 assert.deepEqual(targets(load(repeated).at(1.5),'pin'),[1,2]);
 const lethal=make();
 lethal.battle.life[1]=[0,1,1000,0];
 const death=load(lethal).at;
 const kill=death(1);
 assert.deepEqual(targets(kill,'contact',spear),[1]);
 assert.equal(one(kill,'contact',spear).point[0],12200);
 assert(!kill.mars.some(m=>m.target===1&&m.kind!=='contact'));
 assert(!death(1.23).mars.some(m=>m.target===1));
 lethal.battle.hits[0][4]=5;
 assert(!one(load(lethal).at(1,'dire'),'contact'));
 const short=make();
 const link=short.battle.links.find(r=>r[2]===6);
 link[5]=0;link[9]=2733;
 short.battle.phases[0][11]=0;short.battle.phases[0][1]=2733;
 const again=link.slice();again[0]=3100;again[9]=3133;
 short.battle.links.push(again);
 short.battle.phases[1][11]=0;short.battle.phases[1][1]=3133;
 short.battle.phases.push(short.battle.phases[1].slice());
 const brief=load(short).at;
 assert.equal(cues(brief(2.732),'shield').length,1);assert(!one(brief(2.733),'shield'));
 assert.equal(cues(brief(3.1),'shield').length,1);assert.equal(one(brief(3.132),'shield').yaw,Math.PI/2);
 assert(!one(brief(3.133),'shield'));
 const noYaw=make();noYaw.battle.phases.shift();
 assert(!one(load(noYaw).at(2.707),'shield'));
 const malformed=make();
 malformed.battle.phases[0][11]=999;malformed.battle.phases[1][12]=0;
 malformed.battle.moves[0][9]=123;
 malformed.battle.links.push([1510,2,10,2,0,67,502,502,11,1620,110,611,15]);
 const broken=load(malformed).at;
 assert(!one(broken(2.75),'shield'));assert(!one(broken(3.5),'shield'));
 assert.deepEqual(targets(broken(1.24),'drag'),[2]);
 assert.deepEqual(targets(broken(1.51),'pin'),[1]);assert.deepEqual(targets(broken(1.62),'pin'),[1,2]);
 const purged=make();
 purged.events=[[145,1.45,'modifier_add','mars','lion',pin,1,2.2,false,spear,15,null],
  [164,1.64,'modifier_remove','mars','lion',pin,1,2.2,false,spear,15,null]];
 const early=load(purged).at;
 assert.deepEqual(targets(early(1.639),'pin'),[1,2]);
 assert.deepEqual(targets(early(1.64),'pin'),[1]);
 const old=make();
 old.events=purged.events;
 delete old.battle.diagnostics;delete old.battle.phases;
 old.battle.links=[];old.battle.moves=[];old.battle.regions=old.battle.regions.slice(0,2);
 for(const h of old.battle.hits)h[13]=-1;
 const previous=load(old).at;
 assert.equal(shots(previous(1.1)).length,1);assert.equal(rings(previous(4)).length,2);
 assert(!one(previous(3),'shield'));assert(!one(previous(1.56),'contact'));
 assert.deepEqual(targets(previous(1.5),'pin'),[2]);assert(!one(previous(1.64),'pin'));
 old.events[0][10]=5;
 const unseen=load(old).at(1.5,'dire');
 assert(!one(unseen,'pin'));assert.equal(unseen.badges.get(2)[0].skill,null);
 delete old.battle;assert.equal(load(old).index.enhanced,false);
}
const doubles={
 9166189874:[[3106367,'sand_king','alchemist'],[3419867,'drow_ranger','viper']],
 9166799960:[[2314334,'marci','undying']],9168079887:[[1874367,'wisp','drow_ranger']]
};
function scenes(d,model){
 const {at,slot,index}=model;
 for(const mode of ['default','all']){
  modes(model,mode);
  for(const [t,...names] of doubles[d.id]||[]){
   const expected=names.map(slot).sort(),both=at(t/1000),before=at((t-1)/1000);
   assert.deepEqual(targets(both,'pin'),expected);
   assert.equal(cues(both,'impact').length,1);
   assert.equal(shots(both).length,0);
   assert.equal(shots(before).length,1);
   assert.deepEqual(targets(before,'carry'),expected);
   const replay=snap(both);at(t/1000+2);at(t/1000-.4);
   assert.equal(snap(at(t/1000)),replay);
   index.p.overrides['skill:'+spear]=false;
   assert(!one(at(t/1000),'pin'));assert(!shots(at((t-1)/1000)).length);
   delete index.p.overrides['skill:'+spear];
  }
  if(+d.id===9166189874){
   // This same target was Shackled to a tree before the spear arrived.
   // Check the independent anchor in the replay without labelling terrain.
   const victim=slot('enchantress'),landed=at(464.867);
   assert.deepEqual(targets(at(464.755),'carry'),[victim]);
   assert.deepEqual(targets(landed,'pin'),[victim]);
   const tree=d.battle.windTargets.find(r=>r[3]===0&&r[5]===victim&&r[0]<=464867&&464867<r[1]);
   const stun=d.battle.links.find(r=>r[0]===464867&&r[1]===victim&&d.battle.names[r[2]]===pin);
   assert(tree&&stun&&tree[4]===stun[6]);
   const [x,y]=one(landed,'impact').point,point=tree[10];
   assert(Math.abs(Math.hypot(point[4]-x,point[5]-y)-49.9)<.1);
   assert(!one(at(465.767),'pin'));
   const sk=slot('sand_king'),alch=slot('alchemist');
   assert.deepEqual(targets(at(3106),'carry'),[sk]);
   assert.deepEqual(targets(at(3106.067),'carry'),[sk,alch].sort());
   assert.deepEqual(targets(at(3106.4),'contact',arena),[sk,alch].sort());
   assert.deepEqual(targets(at(3106.6),'pin'),[alch]);
   assert(!one(at(3106.7),'contact',spear));
   assert(!one(at(3107.067),'pin'));assert(one(at(3107.067),'fan'));
   assert(targets(at(3107.067),'contact',rebuke).includes(alch));
  }
  if(+d.id===9165559999){
   const axe=slot('axe'),lich=slot('lich'),three=['morphling','lich','venomancer'].map(slot).sort();
   assert.deepEqual(targets(at(228.7),'contact',spear),[slot('morphling')]);
   assert.deepEqual(targets(at(854.367),'push',rebuke),three);
   assert.deepEqual(targets(at(854.667),'push',rebuke),three);
   assert(cues(at(854.667),'push').every(m=>m.ended));
   assert.equal(one(at(854.367),'fan').radius,550);
   assert.equal(shots(at(1241.967)).length,1);
   assert.deepEqual(targets(at(1242.3),'pin'),[axe]);
   assert.deepEqual(targets(at(1242.333),'contact',arena),[axe]);
   assert(!one(at(1242.333),'push',arena));
   assert(!one(at(1242.933),'pin'));assert(one(at(1242.933),'fan'));
   assert(targets(at(1242.933),'contact',rebuke).includes(axe));
   assert.deepEqual(targets(at(1895.533),'carry'),[lich]);
   for(const t of [1896.634,1898.634]){
    const s=at(t);
    assert(!s.mars.some(m=>m.key===spear)&&!shots(s).length);
    assert(!s.hits.some(m=>m.key===spear)&&!s.badges.get(lich)?.some(m=>m.key===burn));
   }
   assert(targets(at(1898.634),'push',arena).includes(lich));
   assert(targets(at(1898.634),'contact',arena).includes(lich));
   assert.equal(cues(at(2145.2),'shield').length,1);assert(!one(at(2149.833),'shield'));
   assert.deepEqual(targets(at(2303.561),'carry'),[axe]);
   const nearTower=at(2303.701),[x,y]=one(nearTower,'impact').point;
   assert.deepEqual(targets(nearTower,'pin'),[axe]);
   assert(Math.abs(Math.hypot(17216-x,17232-y)-127.55)<.1);
   // A second spear can genuinely hit a hero still on the first trail.
   assert.deepEqual(targets(at(2315.167),'contact',spear),[lich]);
   assert.deepEqual(targets(at(2315.167),'carry'),[lich]);
   assert(!one(at(2315.467),'contact',spear));
   assert.equal(rings(at(2466.467))[0].remaining,6600);
   assert.equal(rings(at(2473.066))[0].remaining,1);assert.equal(rings(at(2473.067)).length,0);
  }
  if(+d.id===9166189909){
   // A one-packet offset in the destruction clock used to leave either
   // an extra frame of dragging or a gap before the stun.
   for(const [ms,kind,...names] of [[45733,'release','void_spirit'],[505733,'pin','hoodwink'],
    [573567,'pin','void_spirit'],[2019500,'release','abaddon','void_spirit']]){
    const before=at((ms-1)/1000),after=at(ms/1000),victims=names.map(slot).sort();
    assert.equal(shots(before).length,1);
    assert.deepEqual(targets(before,'carry'),victims);
    assert.deepEqual(targets(before,'drag'),victims);
    assert(!shots(after).length&&!one(after,'carry')&&!one(after,'drag'));
    assert.deepEqual(targets(after,kind),victims);
    assert.equal(cues(after,'impact').length,kind==='pin'?1:0);
   }
   assert(!one(at(505.767),'pin')); // kill precedes entity removal
   assert.equal(rings(at(2849.5))[0].remaining,4467); // replay ends during the Arena
  }
  if(+d.id===9168349947){
   const breaker=slot('spirit_breaker'),lastPush=cues(at(712.066),'push',arena).find(m=>m.target===breaker);
   assert(lastPush&&!lastPush.ended);
   assert.deepEqual(Array.from(lastPush.dest),[21512,10181]);
   assert(index.alive(breaker,712066)&&!index.alive(breaker,712067));
   // The wall push stops immediately. A different cast dealt the lethal
   // hit, so its spear contact remains at the measured point for 230 ms.
   for(const t of [712.067,712.296]){
    const only=Array.from(at(t).mars).filter(m=>m.target===breaker);
    assert.equal(only.length,1);
    assert.equal(only[0].key,spear);
    assert.equal(only[0].kind,'contact');
    assert.notEqual(only[0].cast,lastPush.cast);
    assert.deepEqual(Array.from(only[0].point),[21493,10211]);
   }
   assert(!at(712.297).mars.some(m=>m.target===breaker));
   assert.equal(cues(at(738.1),'shield').length,1);
   assert.equal(cues(at(738.166),'shield').length,1);
   assert(!one(at(738.167),'shield'));
   const enigma=slot('enigma'),during=at(712.2);
   assert.deepEqual(targets(at(712.132),'carry'),[enigma]);
   assert.equal(shots(during).length,1);
   assert(!one(during,'carry')&&!one(during,'pin'));
   assert.deepEqual(targets(during,'release'),[enigma]);
   assert.deepEqual(targets(during,'push',rebuke),[enigma]);
   assert.deepEqual(Array.from(one(during,'push',rebuke).origin),[21490,10306]);
   assert.deepEqual(one(during,'push',rebuke).origin,one(during,'release').dest);
   assert.deepEqual(targets(during,'push',spear),[slot('juggernaut')]);
   assert(!one(at(712.367),'release'));
   assert.deepEqual(targets(at(712.367),'pin'),[enigma]);
  }
  if(+d.id===9166799960){
   const s=at(2314.042);
   assert.deepEqual(targets(s,'carry'),['marci','undying'].map(slot).sort());
   assert.deepEqual(targets(s,'push',spear),[slot('lycan')]);
   assert.equal(shots(s).length,1);
   const short=one(at(2314.173),'push',spear);
   assert(short.ended&&short.target===slot('lycan'));
   assert.deepEqual(Array.from(short.dest),[20318,19496]);
   assert(!one(at(2314.415),'push',spear));
  }
  if(+d.id===9168079887){
   const j=slot('mars'),a=index.hero(j,1121200,'all'),b=index.hero(j,1121300,'all');
   const facing=one(at(1121.266),'shield').yaw;
   assert(Math.abs(facing*180/Math.PI-271.406)<.001);
   assert((b[0]-a[0])*Math.cos(facing)+(b[1]-a[1])*Math.sin(facing)<0);
  }
 }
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
function real(dir,old){
 const total={};
 for(const id of ids){
  const d=read(dir,id),b=d.battle,actor=d.heroNames.indexOf('mars'),key=i=>b.names[b.casts[i]?.[1]];
  assert.equal(b.diagnostics.marsEvidence,1);
  const castIds=new Set(b.casts.flatMap((c,i)=>c[2]===actor&&skills.includes(key(i))?[i]:[]));
  const regions=k=>b.regions.filter(r=>castIds.has(r[2])&&key(r[2])===k);
  const flights=b.flights.filter(r=>castIds.has(r[6])&&key(r[6])===spear);
  const links=b.links.filter(r=>r[3]===actor),ctrl=mod=>links.filter(r=>b.names[r[2]]===mod);
  const raises=ctrl(active),pins=ctrl(pin),moved=b.moves.filter(m=>castIds.has(m[2]));
  const counts={};
  const uses=k=>Array.from(castIds).filter(i=>key(i)===k);
  const hits=k=>b.hits.filter(h=>h[2]===actor&&b.names[h[1]]===k);
  const phases=(b.phases||[]).filter(r=>r[2]===actor&&b.names[r[3]]===shield);
  Object.assign(counts,{spears:uses(spear).length,shards:uses(spear).filter(i=>b.casts[i][10]&4).length,
   flights:flights.length,wide:flights.filter(f=>f[18]>125).length,contacts:hits(spear).filter(h=>h[13]>=0).length,
   unbound:hits(spear).filter(h=>h[13]===-1).length,impales:ctrl(impale).length,sidePush:ctrl(knock).filter(r=>key(r[13])===spear).length,
   pins:pins.length,pinnedShots:new Set(pins.map(l=>l[13])).size,impacts:regions(spear).length,
   rebukes:uses(rebuke).length,fans:regions(rebuke).length,largerFans:regions(rebuke).filter(z=>z[6]>475+25*b.casts[z[2]][9]).length,
   pushes:moved.filter(m=>key(m[2])===rebuke).length,toggles:uses(shield).length,raises:raises.length,phases:phases.length,
   arenas:uses(arena).length,scepter:uses(arena).filter(i=>b.casts[i][10]&2).length,
   largerRings:regions(arena).filter(z=>z[6]>550).length,walls:hits(arena).filter(h=>h[13]>=0).length,
   wallPoints:regions(arena).reduce((n,r)=>n+r[12].length/4,0),wallPush:moved.filter(m=>key(m[2])===arena).length});
  console.log(id,JSON.stringify(counts));
  for(const [k,n] of Object.entries(counts))total[k]=(total[k]||0)+n;
  for(const [k,rows] of [[spear,flights],[rebuke,regions(rebuke)],[arena,regions(arena)]]){
   assert.equal(rows.length,uses(k).length);
   assert.equal(new Set(rows.map(r=>r[k===spear?6:2])).size,uses(k).length);
  }
  const model=load(d),{at,index}=model,scene=(t,side)=>at(t/1000,side);
  const own=d.teams[actor]===2?'rad':'dire',other=own==='rad'?'dire':'rad';
  const changes=d.events.filter(e=>e[3]==='mars'&&(e[5]===pin||e[5]===burn));
  const ms=e=>Math.round(e[1]*1000);
  for(const k of [spear,rebuke,arena])for(const h of hits(k)){
   if(!castIds.has(h[13])||h[9]<=0||h[3]<0)continue;
   const contact=cues(scene(h[0]),'contact',k).filter(m=>m.cast===h[13]&&m.target===h[3]&&m.phase===0);
   assert.equal(contact.length,1,id+' '+k+' contact '+h[0]+' '+h[3]);
   assert.deepEqual(Array.from(contact[0].point),h.slice(5,7));
   if(!index.alive(h[3],h[0])){
    assert(!scene(h[0]).mars.some(m=>m.target===h[3]&&m.kind!=='contact'));
    assert(!cues(scene(h[0]+230),'contact',k).some(m=>m.cast===h[13]&&m.target===h[3]));
   }
  }
  for(const r of pins){
   const changesToHero=changes.filter(e=>e[4]===d.heroNames[r[1]]&&e[5]===pin);
   assert(changesToHero.some(e=>e[2]==='modifier_add'&&ms(e)===r[0]));
   const removed=changesToHero.find(e=>e[2]==='modifier_remove'&&ms(e)>=r[0]);
   assert(removed&&ms(removed)<=r[9]);
   assert(!cues(scene(ms(removed)),'pin').some(m=>m.cast===r[13]&&m.target===r[1]));
  }
  // A burst landing during a previous burn needs independent evidence.
  // Keep every ambiguous hit in the log without inventing a new missile.
  const burns=[];
  for(const e of changes)if(e[5]===burn){
   if(e[2]==='modifier_add')burns.push({hero:e[4],start:ms(e),end:Infinity});
   if(e[2]==='modifier_remove'){
    const prior=burns.findLast(r=>r.hero===e[4]&&!Number.isFinite(r.end));
    if(prior)prior.end=ms(e);
   }
  }
  for(const h of hits(spear))if(h[13]<0){
   assert(burns.some(r=>r.hero===d.heroNames[h[3]]&&r.start<=h[0]&&h[0]<=r.end));
  }
  for(const f of flights){
   const c=b.casts[f[6]];
   assert.equal(f[7],c[5]);assert.equal(f[0],c[0]);assert.equal(f[5],2);
   assert(Math.abs(Math.hypot(f[12],f[13])-1400)<1);
   assert.equal(f[16],800+100*c[9]);assert([125,185].includes(f[18])&&f[18]===f[19]);
   assert(ctrl(impale).filter(l=>l[13]===f[6]).length<=(c[10]&4?2:1));
   const landed=pins.filter(l=>l[13]===f[6]),tip=regions(spear).find(z=>z[2]===f[6]);
   if(landed.length){
    assert.equal(f[1],Math.min(...landed.map(l=>l[0])));
    assert(tip&&tip[0]===f[1]&&tip[3]===f[9]);
   }else if(tip){
    // A particle from an illusion must not pin its owner.
    assert(!scene(tip[0]).mars.some(m=>m.cast===f[6]&&['pin','impact'].includes(m.kind)));
   }
   const t=Math.floor((f[0]+f[1])/2);
   if(f[0]===f[1])continue;
   assert.equal(shots(scene(t)).length,1);assert.equal(shots(scene(t,own)).length,1);
   assert.equal(shots(scene(t,other)).length,0);
   assert(!shots(scene(f[1])).some(s=>s.cast===f[6]));
  }
  for(const z of regions(rebuke)){
   assert.equal(z[13],4);
   assert(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-z[6])<1);
   assert([0,60].includes(z[6]-475-25*b.casts[z[2]][9]));
   const m=one(scene(z[0]),'fan');
   assert(m&&m.radius===z[6]&&m.axis[0]===z[16]&&m.axis[1]===z[17]);
   assert(!scene(z[0]).casts.some(c=>c.key===rebuke&&c.actor===actor));
  }
  for(const z of regions(arena)){
   assert(z[10]>z[0]&&z[10]<z[1]);assert([550,610].includes(z[6]));
   const ring=t=>rings(scene(t)).find(m=>m.cast===z[2]);
   assert(ring(z[10]-1)?.warning);assert.equal(ring(z[10])?.warning,false);
   assert.equal(ring(z[10]).radius,z[6]);
   assert(!ring(z[1]));
   for(let i=0;i<z[12].length;i+=4){
    const [time,x,y,slot]=z[12].slice(i,i+4);
    const s=scene(time),r=rings(s).find(m=>m.cast===z[2]);
    assert(r&&r.radius===z[6]&&r.point[0]===z[4]&&r.point[1]===z[5]);
    const flash=cues(s,'contact',arena).filter(m=>m.target===slot&&m.cast===z[2]&&m.phase===0);
    assert.equal(flash.length,1,id+' wall '+time+' '+slot);
    assert.deepEqual(Array.from(flash[0].wall),[x,y]);
    assert(Math.abs(Math.hypot(x-z[4],y-z[5])-z[6])<2);
    assert(hits(arena).some(h=>h[0]===time&&h[3]===slot&&h[13]===z[2])||
     ctrl(wall).some(l=>l[0]===time&&l[1]===slot&&l[13]===z[2]));
   }
  }
  for(const q of phases){
   assert(raises.some(r=>r[5]===q[11]&&r[6]===q[4]&&r[0]<=q[0]&&r[9]>=q[1]));
   assert.equal(cues(scene(q[0]),'shield').length,1);
   assert.equal(one(scene(q[0]),'shield').yaw,q[12]/180000*Math.PI);
  }
  for(const r of raises){
   const log=d.events.filter(e=>e[3]==='mars'&&e[4]==='mars'&&e[5]===active);
   assert(log.some(e=>e[2]==='modifier_add'&&ms(e)===r[0]));
   assert(log.some(e=>e[2]==='modifier_remove'&&ms(e)===r[9]));
   assert(one(scene(r[9]-1),'shield'));
   assert(!one(scene(r[9]),'shield'));
   assert(!scene(r[0]).toggles.some(m=>m.actor===actor&&m.key===shield));
  }
  for(const r of [...pins,...ctrl(impale),...ctrl(knock),...ctrl(wall)]){
   const c=b.casts[r[13]];
   assert(c&&c[5]===r[7]&&c[6]===r[11]&&c[1]===r[8]&&r[9]>=r[0]);
   for(const side of ['rad','dire']){
    for(const t of [r[0],r[9]]){
     if(!index.hero(r[1],t,side))for(const m of scene(t,side).mars.filter(m=>m.target===r[1])){
      // A lethal contact may leave a short static flash at a known
      // impact point. No portrait, movement, passenger or pin persists.
      assert.equal(m.kind,'contact');
      const mask=side==='rad'?5:10;
      assert(!index.alive(r[1],t)&&hits(m.key).some(h=>h[13]===m.cast&&h[3]===r[1]&&
       (h[4]&mask)===mask&&h[0]<=t&&t<h[0]+230&&!index.alive(r[1],h[0])));
     }
    }
   }
  }
  for(const m of moved){
   const r=links.find(r=>r[5]===m[11]&&r[13]===m[2]&&r[6]===m[9]&&r[1]===m[3]);
   assert(r&&r[0]===m[0]&&r[9]>=m[1]);
   if(b.names[r[2]]===impale){
    const stop=pins.find(p=>p[1]===m[3]&&p[13]===m[2]);
    assert(m[1]<=flights.find(f=>f[6]===m[2])[1]);
    if(stop)assert(m[1]<=stop[0]);
   }
  }
  scenes(d,model);
  if(old){
   const cached=read(old,id);
   const damage=d=>d.battle.hits.filter(h=>h[2]===actor&&d.battle.names[h[1]]===spear).map(h=>[h[0],...h.slice(2,13)]);
   assert.deepEqual(damage(d),damage(cached));
   const previous=load(cached).at;
   assert.equal(shots(previous((flights[0][0]+flights[0][1])/2000)).length,1);
   assert(!one(previous(raises[0]?.[0]/1000||1),'shield'));
  }
 }
 console.log('Mars',JSON.stringify(total));
 assert.deepEqual(total,{
  spears:343,shards:148,flights:343,wide:10,contacts:222,unbound:1513,
  impales:193,sidePush:23,pins:108,pinnedShots:104,impacts:109,
  rebukes:417,fans:417,largerFans:9,pushes:165,toggles:160,raises:44,phases:44,
  arenas:77,scepter:3,largerRings:3,walls:238,wallPoints:254,wallPush:151
 });
}
module.exports={synthetic,overlappingArenas};
if(require.main===module){
 synthetic();
 if(process.argv[2])real(process.argv[2],process.argv[3]);
 if(process.argv[4])overlappingArenas(process.argv[4]);
}
