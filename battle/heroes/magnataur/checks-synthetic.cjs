'use strict';
module.exports=function synthetic(
 {fixture,load,waves,assert,targets,marks,rp,wave,skewer,horn,gather,empower,hero}
){
 const d=fixture(),{at,index,run}=load(d),prefs=index.p;
 const waveAt=t=>waves(at(t))[0];
 assert.equal(waveAt(1.799).returning,false);
 assert.equal(waveAt(1.8).returning,true);
 assert.deepEqual(Array.from(waveAt(1.8).head),[13200,13000]);
 assert.deepEqual(Array.from(waveAt(2.3).head),[12600,13045]);
 assert.equal(waveAt(2.3).cone[3],200);
 assert.ok(!waveAt(2.75));
 assert.equal(waves(at(1.3,'rad')).length,1);
 assert.equal(waves(at(1.3,'dire')).length,0);
 assert.deepEqual(targets(at(1.17),'pull'),[1]);
 assert.equal(marks(at(1.25),'pull')[0].dest[0],12190);
 assert.deepEqual(targets(at(1.37),'pull'),[]);
 assert.deepEqual(targets(at(2.2),'pull'),[1]);
 assert.deepEqual(targets(at(2.36),'pull'),[]);
 prefs.layers.areas=false;assert.ok(!waveAt(1.3).cone);prefs.layers.areas=true;
 assert.equal(marks(at(3.2),'ring')[0].count,3);
 assert.equal(marks(at(3.2),'ring')[0].radius,470);
 assert.equal(marks(at(3.8),'ring').length,0);
 assert.equal(marks(at(8.8),'ring')[0].count,0);
 assert.equal(marks(at(8.8),'ring')[0].radius,430);
 const icon=(s,key)=>s.casts.some(c=>c.key===key);
 for(const t of [3.2,3.799,3.8,3.959,8.8,9.4,9.559])assert(!icon(at(t),rp));
 for(const t of [1.1,1.3,1.74])assert(icon(at(t,'dire'),wave));
 prefs.layers.areas=false;
 for(const t of [3.2,3.559,3.8])assert(icon(at(t),rp));
 prefs.layers.areas=true;
 const brief=fixture(),sb=brief.battle;
 sb.flights[0][1]=1300;sb.flights[1][0]=1300;sb.flights[1][1]=1600;
 // A short empty dash must not depend on a passenger's remaining trail
 // to keep the generic cast icon hidden after the motion has ended.
 sb.moves=sb.moves.filter(m=>m[2]!==2||m[3]===0);
 sb.links=sb.links.filter(l=>l[13]!==2||l[1]===0);
 brief.events=[];
 for(const m of sb.moves)if(m[2]===2||m[2]===3){
  m[1]=m[0]+200;
  sb.links.find(l=>l[5]===m[11])[9]=m[1];
 }
 const ended=load(brief);
 assert(!ended.at(4.74).magnus.some(m=>m.key===skewer));
 for(const [t,k] of [[1.74,wave],[4.74,skewer],[6.79,horn]])assert(!icon(ended.at(t),k));
 ended.index.p.layers.flights=false;
 for(const [t,k] of [[1.74,wave],[4.74,skewer],[6.79,horn]])assert(icon(ended.at(t),k));
 assert.deepEqual(targets(at(4.099),'carry'),[]);
 assert.deepEqual(targets(at(4.1),'carry'),[1]);
 assert.deepEqual(targets(at(4.3),'touch'),[3]);
 assert.deepEqual(targets(at(4.4),'carry'),[1,2]);
 assert.deepEqual(targets(at(4.4),'stun'),[1,2,3]);
 assert.equal(marks(at(4.4),'stun').find(s=>s.target===1).remaining,1800);
 assert.deepEqual(targets(at(4.45),'stun'),[2,3]);
 assert.deepEqual(targets(at(4.6,'rad'),'carry'),[2]);
 assert.deepEqual(targets(at(4.75,'rad'),'carry'),[2]);
 assert.deepEqual(targets(at(4.75,'all'),'carry'),[1,2]);
 assert.deepEqual(targets(at(4.8),'carry'),[1]);
 assert.ok(Math.abs(marks(at(4.8),'carry').find(m=>m.target===1).trail[0][0]-12265.45)<.01);
 assert.deepEqual(targets(at(5.2),'carry'),[]);
 assert.deepEqual(Array.from(marks(at(5.2),'carry')[0].dest),[13100,13000]);
 assert.equal(marks(at(5.2,'rad'),'carry').length,0);
 assert.deepEqual(targets(at(6.3),'toss'),[1,2]);
 assert.deepEqual(targets(at(6.7),'toss'),[2]);
 assert.equal(marks(at(6.7),'toss').length,1);
 assert.deepEqual(targets(at(6.7),'carry'),[1]);
 assert.deepEqual(Array.from(marks(at(6.7),'carry')[0].trail[0]),[12700,13200]);
 assert.deepEqual(targets(at(6.8),'stun'),[1,2]);
 assert.deepEqual(targets(at(7.1,'dire'),'stun'),[]);
 assert.equal(marks(at(7.2,'dire'),'carry').length,0);
 assert.deepEqual(targets(at(7.3),'stun'),[2]);
 assert.deepEqual(targets(at(7.5),'stun'),[]);
 // An interrupted carry may end while the toss landing would still be
 // fading. Never put the victim back at the old landing on release.
 const short=fixture();
 short.battle.links.find(l=>l[13]===4&&l[1]===1)[9]=6800;
 const handoff=short.battle.moves.find(m=>m[2]===4&&m[3]===1);
 handoff[1]=6800;handoff.splice(6,2,12600,13183);
 const released=load(short);
 for(const t of [6.8,6.799,7.05,6.8]){
  const s=released.at(t),carry=marks(s,'carry').find(m=>m.target===1);
  assert.ok(!marks(s,'toss').some(m=>m.target===1));
  assert.equal(carry.ended,t>=6.8);
  assert.ok(targets(s,'stun').includes(1));
  if(carry.ended){
   assert.equal(carry.landing,undefined);
   assert.deepEqual(Array.from(carry.dest),[12600,13183]);
  }else assert.deepEqual(Array.from(carry.landing),[12700,13200]);
 }
 for(const t of [1.3,3.3,4.7,5.2,6.7,7.4]){
  const s=at(t);
  assert.ok(!s.moves.some(m=>[rp,wave,skewer,horn].includes(m.key)));
  assert.ok(!s.hits.some(h=>h.key===skewer));
  const snap=JSON.stringify(s.magnus);
  at(t+.8,'rad');at(t-.5,'dire');assert.equal(JSON.stringify(at(t).magnus),snap);
 }
 // Draw a real scene through the hero module with a deterministic camera.
 // Counts and clocks must survive portrait overlap and the caption fallback.
 const drawn=run(`(()=>{
  const marks=[],labels=[];
  const noop=()=>{},px=([x,y])=>[(x-12000)*.18,500-(y-13000)*.18];
  const points=data.heroNames.map((_,i)=>({i,u:180,v:170}));
  const draw=t=>battle.heroRules.find(r=>r.id==="magnataur").draw({scene:battle.at(t,'all'),points,px,size:24,unit:.18,zoom:8,
   path:noop,circle:noop,arrow:noop,reserve:noop,art:k=>k,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),inView:()=>true,
   pinAnnotation:(_p,_w,_h,cls,html)=>{marks.push({cls,html});return !cls.includes('magnusToss')},
   label:(_k,_p,_r,_tilt,_art,text)=>labels.push(text)});
  draw(1.3);draw(2.2);draw(3.2);draw(4.4);draw(6.7);
  return {marks,labels};
 })()`);
 assert.ok(drawn.labels.includes('回波')&&drawn.labels.includes('两极反转 3人')&&drawn.labels.includes('挑起'));
 assert.equal(drawn.marks.filter(m=>m.cls.includes('magnusTimer')).length,7);
 assert.ok(drawn.marks.some(m=>m.html.includes('拱走 2人')));
 assert.ok(drawn.marks.some(m=>m.cls.includes('magnusPull')&&m.html.includes('rotate(180 8 8)')));
 prefs.overrides['skill:'+rp]=false;
 assert.deepEqual(targets(at(4.2),'stun'),[]);assert.deepEqual(targets(at(4.2),'carry'),[1]);
 prefs.overrides['skill:'+wave]=false;
 assert.ok(!waveAt(1.3));assert.deepEqual(targets(at(1.3),'pull'),[]);
 prefs.overrides['skill:'+skewer]=false;
 assert.deepEqual(targets(at(7),'carry'),[]);assert.deepEqual(targets(at(7),'stun'),[1,2]);
 prefs.overrides['skill:'+horn]=false;assert.equal(at(7).magnus.length,0);
 prefs.overrides={};prefs.layers.flights=false;
 assert.deepEqual(targets(at(4.2),'carry'),[]);assert.deepEqual(targets(at(4.2),'stun'),[1,2,3]);
 prefs.layers.flights=true;prefs.layers.states=false;
 assert.deepEqual(targets(at(4.2),'carry'),[1]);assert.equal(marks(at(4.2),'stun').length,0);
 prefs.layers.states=true;prefs.overrides['state:'+gather]=false;
 assert.deepEqual(targets(at(4.2),'stun'),[]);
 assert.ok(!at(9.5).casts.some(s=>s.key===empower));
 prefs.overrides['skill:'+empower]=true;assert.ok(at(9.5).casts.some(s=>s.key===empower));
 prefs.overrides={};prefs.skillMode='all';assert.ok(at(9.5).casts.some(s=>s.key===empower));
 assert.ok(!run("battle.heroRules.find(r=>r.id==='magnataur').skills.includes('magnataur_solid_core')"));

 const dead=fixture();dead.battle.life[1]=[0,1,4300,0,4410,1];
 const death=load(dead);
 assert.deepEqual(targets(death.at(4.299),'carry'),[1]);
 assert.deepEqual(targets(death.at(4.5),'carry'),[2]);
 assert.ok(!marks(death.at(5.2),'carry').some(m=>m.target===1));
 const extra=fixture(),b=extra.battle;
 b.links.push(b.links[2].slice(),[3200,4,10,0,0,1300,504,500,3,5000,1800,603,15,1]);
 b.moves.push(b.moves[2].slice(),[3200,3200,1,2,13000,13000,12000,13000,15,9911,0,303]);
 const multi=load(extra).at(3.2);
 assert.equal(marks(multi,'ring')[0].count,3);assert.equal(marks(multi,'gather').length,3);
 assert.deepEqual(targets(multi,'stun'),[1,2,3]);
 const lost=fixture();
 lost.frames.splice(1,0,[95,3.15,structuredClone(lost.frames[1][2])]);
 const hidden=load(lost).at(3.2,'rad');
 assert.equal(marks(hidden,'ring')[0].count,2);
 assert.deepEqual(targets(hidden,'stun'),[2,3]);
 assert.ok(!marks(hidden,'gather').some(m=>m.target===1));
 // A public portrait alone cannot supply a hidden motion origin or
 // reveal which spell caught someone in the other team's fog.
 const privateStart=fixture(),origin=privateStart.battle.moves.find(m=>m[2]===2&&m[3]===1);
 origin[4]=11955;origin[8]=10;
 privateStart.battle.links.find(l=>l[13]===1&&l[1]===1)[12]=5;
 const masked=load(privateStart);
 assert.deepEqual(Array.from(marks(masked.at(4.2,'rad'),'carry')[0].trail[0]),[12020,13000]);
 assert.deepEqual(Array.from(marks(masked.at(4.2),'carry')[0].trail[0]),[11955,13000]);
 assert.equal(marks(masked.at(3.2,'dire'),'ring')[0].count,2);
 assert.deepEqual(marks(masked.at(3.2,'dire'),'gather').map(m=>m.target).sort(),[2,3]);
 assert.deepEqual(targets(masked.at(3.2,'dire'),'stun'),[2,3]);
 const dispel=fixture();
 dispel.events.push([96,3.2,'modifier_add',hero,'axe',gather,1,3,null,rp,15,null],
  [133,4.417,'modifier_remove',hero,'axe',gather,1,3,null,rp,15,null]);
 const cleansed=load(dispel).at;
 assert.deepEqual(targets(cleansed(4.416),'stun'),[1,2,3]);
 assert.deepEqual(targets(cleansed(4.417),'stun'),[2,3]);
 assert.deepEqual(targets(cleansed(4.417),'carry'),[1,2]);
 // A hidden next packet cannot pull the visible portrait or trail
 // towards a landing. Test with two different concealed destinations.
 const departing=fixture();
 departing.battle.paths[1]=[0,12020,13000,4100,0,0,300,300,0,200,780,0];
 const fogged=load(departing);
 assert.deepEqual(Array.from(fogged.index.hero(1,4550,'rad')),[12320,13000]);
 const beforeFog=marks(fogged.at(4.55,'rad'),'carry').find(m=>m.target===1);
 assert.deepEqual(Array.from(beforeFog.dest),[12320,13000]);
 assert.ok(beforeFog.trail.every(([x])=>x<=12320));
 assert.deepEqual(Array.from(fogged.index.hero(1,4550,'all')),[12905,13000]);
 departing.battle.paths[1][10]=1580;
 const changed=load(departing);
 assert.deepEqual(Array.from(marks(changed.at(4.55,'rad'),'carry').find(m=>m.target===1).dest),[12320,13000]);
 assert.deepEqual(Array.from(changed.index.hero(1,4700,'rad')),[12100,13000]);
 const revealed=fixture();
 revealed.frames.splice(1,0,[120,4,structuredClone(revealed.frames[1][2])],
  [123,4.1,structuredClone(revealed.frames[0][2])]);
 const appeared=load(revealed);
 const visibleStart=appeared.index.hero(1,4100,'rad');
 assert.deepEqual(Array.from(marks(appeared.at(4.2,'rad'),'carry')[0].trail[0]),Array.from(visibleStart));
 assert.deepEqual(Array.from(marks(appeared.at(4.2),'carry')[0].trail[0]),[12020,13000]);
 // One packet can include an earlier hidden position and a visibility
 // change one game tick before Skewer takes hold.
 const emerging=fixture();
 emerging.frames.splice(1,0,[120,4,structuredClone(emerging.frames[1][2])],
  [122,4.067,structuredClone(emerging.frames[0][2])]);
 const pickup=emerging.battle.moves.find(m=>m[2]===2&&m[3]===1);
 pickup[4]=11955;pickup[8]=10;
 const reappeared=load(emerging);
 assert.deepEqual(Array.from(marks(reappeared.at(4.2,'rad'),'carry')[0].trail[0]),
  Array.from(reappeared.index.hero(1,4100,'rad')));
 assert.deepEqual(Array.from(marks(reappeared.at(4.2),'carry')[0].trail[0]),[11955,13000]);
 const interrupted=fixture();
 interrupted.battle.links=interrupted.battle.links.filter(r=>r[13]!==2||r[1]!==0);
 assert.deepEqual(targets(load(interrupted).at(4.2),'carry'),[]);
 const fatal=fixture();fatal.battle.moves=fatal.battle.moves.filter(m=>m[2]!==2||m[3]!==1);
 fatal.battle.links.find(r=>r[13]===2&&r[1]===1)[9]=4300;
 fatal.battle.life[1]=[0,1,4300,0,7000,1];
 const prefix=load(fatal);
 assert.deepEqual(targets(prefix.at(4.2),'carry'),[1]);
 assert.equal(marks(prefix.at(4.3),'carry').length,0);
 const purged=fixture(),pb=purged.battle;
 pb.links=pb.links.filter(r=>r[5]!==302);
 pb.moves.find(m=>m[11]===302)[11]=0;
 const instant=load(purged).at(3.2);
 assert.equal(marks(instant,'ring')[0].count,3);
 assert.equal(marks(instant,'gather').length,3);
 assert.deepEqual(targets(instant,'stun'),[2,3]);
 const blocked=fixture();
 blocked.battle.links[0][9]=1170;
 assert.equal(marks(load(blocked).at(1.25),'pull').length,0);
 const legacy=fixture();
 for(const name of ['links','moves','regions'])legacy.battle[name]=[];
 assert.equal(load(legacy).at(3.2).magnus.length,0);
 const stolen=fixture();stolen.battle.casts[1][10]|=1;
 assert.equal(load(stolen).at(3.2).magnus.length,0);
 const copiedContact=fixture();
 for(const e of copiedContact.events)e[11]=true;
 assert.deepEqual(targets(load(copiedContact).at(4.3),'touch'),[]);
 const renewed=fixture();
 for(const e of renewed.events){e[0]=135;e[1]=4.5;e[4]='invoker'}
 const resume=load(renewed);
 assert.deepEqual(targets(resume.at(4.5),'carry'),[1,2]);
 assert.deepEqual(targets(resume.at(4.81),'touch'),[]);
};
