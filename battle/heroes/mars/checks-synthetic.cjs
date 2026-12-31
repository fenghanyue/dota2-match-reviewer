'use strict';
module.exports=function synthetic(
 {collisions,make,load,modes,assert,rings,targets,shots,cues,arena,one,snap,spear,rebuke,shield,pin,active}
){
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
};
