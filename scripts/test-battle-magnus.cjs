// node scripts/test-battle-magnus.cjs [directory of 7.42 exports] [extra exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const hero='magnataur',wave=hero+'_shockwave',skewer=hero+'_skewer',horn=hero+'_horn_toss',
 rp=hero+'_reverse_polarity',empower=hero+'_empower',impact='modifier_'+skewer+'_impact',
 pull='modifier_'+wave+'_pull',dash='modifier_'+skewer+'_movement',air='modifier_'+horn,
 stun='modifier_stunned',gather='modifier_'+rp+'_stun';
const marks=(s,kind,k)=>Array.from(s.magnus).filter(m=>m.kind===kind&&(!k||m.key===k));
const targets=(s,kind,k)=>marks(s,kind,k).filter(m=>!m.ended).map(m=>m.target).sort();
const waves=s=>s.flights.filter(f=>f.key===wave&&f.magnusWave);
function fixture(){
 const names=[wave,skewer,horn,rp,empower,pull,dash,impact,air,stun,gather];
 const heroNames=[hero,'axe','invoker','faceless_void','omniknight','rubick'];
 const frames=(t,mask=15,source=15)=>[Math.round(t*30),t,heroNames.map((_,j)=>
  [12000+j*100,13000,100,100,0,0,1,j===1?mask:j===0?source:15,[],[]])];
 const cast=(at,k)=>[at,k,0,-1,15,500,600+k,0,Math.round(at*.03),k===3?3:4,k===2?2:0,
  k===0?5:8,0,12000,13000,30,0,0,0,at];
 const casts=[cast(1000,0),cast(3200,3),cast(4000,1),cast(6200,2),cast(6700,1),cast(8800,3),cast(9500,4)];
 const region=(i,r)=>[casts[i][0],casts[i][0],i,500,12000,13000,r,0,15,2063,casts[i][0],[],[],0,casts[i][0],0];
 const links=[],moves=[];
 const status=(i,j,mod,from,end,normal,origin,dest)=>{
  const serial=300+links.length;
  links.push([from,j,names.indexOf(mod),0,0,serial,500+j,500,casts[i][1],end,normal,casts[i][6],15,i]);
  if(origin)moves.push([from,mod===gather?from:end,i,j,...origin,...dest,15,500+j,0,serial]);
 };
 status(0,1,pull,1170,1370,200,[12250,13000],[12100,13000]);
 status(0,1,pull,2200,2360,160,[12400,13000],[12250,13000]);
 for(const j of [1,2,3])status(1,j,gather,3200,j===1?4450:6000,3000,[12000+j*100,13100],[12000+j*20,13000]);
 status(2,0,dash,4000,5200,1200,[12000,13000],[13050,13000]);
 status(2,1,impact,4100,5200,1100,[12020,13000],[13100,13000]);
 status(2,2,impact,4400,4800,800,[12040,13000],[12500,13000]);
 status(3,1,air,6200,6700,-1000,[13100,13000],[12700,13200]);
 status(3,2,air,6200,6800,-1000,[13050,13000],[12650,13250]);
 status(3,1,stun,6700,7300,750);status(3,2,stun,6800,7500,700);
 status(4,0,dash,6700,7900,1200,[12700,13000],[11700,13000]);
 status(4,1,impact,6700,7900,1200,[12700,13200],[11600,13000]);
 const events=['modifier_remove','modifier_add'].map(type=>[129,4.3,type,hero,heroNames[3],impact,1,.9,null,skewer,15,null,16]);
 const hit=(t,j,n)=>[t,1,0,j,15,12000+j*100,13000,128,500+j,n,0,0,512,-1];
 return {id:'9500000000',duration:11,mapBuild:'dota_v7055',heroNames,teams:[2,3,3,3,2,3],events,
  frames:[frames(0),frames(4.6,10),frames(4.7),frames(7.1,15,5),frames(7.2)],
  battle:{version:1,names,casts,regions:[region(1,470),region(5,430)],links,moves,
   flights:[[1000,1800,0,0,-1,2,0,500,0,800,12000,13000,1500,0,0,0,1200,0,200,200],
    [1800,2750,0,0,-1,2,0,500,0,802,13200,13000,-1200,90,0,0,1300,0,200,200]],
   paths:[[-1,12000,13000,4000,0,0,1200,1050,0],[-1,12250,13000,1170,0,0,200,-150,0,
     1830,-80,0,900,0,0,1100,1080,0,1000,0,0,500,-400,200,1200,-1100,-200],[],[],[],[]],
   life:heroNames.map(()=>[0,1]),hits:[hit(4300,3,96),hit(4600,1,26),hit(4700,1,26),hit(5200,1,373)],
   channels:[],globals:[],shields:[]}};
}
function synthetic(){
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
}

const ids=['9166522960','9166828402','9167119976','9167179997','9167599923','9167618065',
 '9168509880','9169723650','9169799833','9169799958','9169949906'];
// ActiveModifiers serials independently read from the original replays.
// Combat-log ADD and REMOVE coincide. These 12 pulls and three impacts
// linger in the entity table for two ticks and must not absorb a step.
const instantSerials={
 '9166522960':[51896], '9167119976':[73806,95304], '9167179997':[96708,106511],
 '9167599923':[68225,90570], '9167618065':[148899,190304,253341], '9169723650':[17088],
 '9169799958':[15880], '9169949906':[17490,113545,113559]
};
// The exported pull ends exactly as the target dies or leaves the map.
// Check the last visible millisecond independently of the endpoint audit.
const interruptedPulls={
 '9167119976':[[1539400,'ringmaster',17562,16044]],
 '9167599923':[[1953900,'life_stealer',13865,17631]],
 '9169799833':[[197467,'riki',11041,20355,'riki_tricks_of_the_trade'],[1879667,'skeleton_king',14568,10613]],
 '9169282064':[[1669933,'phantom_lancer',9934,13286,'phantom_lancer_doppelwalk'],
  [3323167,'pudge',12903,16110],[3844034,'skeleton_king',19168,22260]]
};
function examples(id,d,{at,slot,index}){
 const b=d.battle,j=slot(hero);
 const victims=(time,role,heroes,key)=>assert.deepEqual(targets(at(time),role,key),heroes.map(slot).sort(),id+' '+role+' '+time);
 const hit=(k,h,from,end)=>b.hits.filter(r=>r[2]===j&&b.names[r[1]]===k&&r[3]===slot(h)&&r[0]>=from&&r[0]<=end);
 const cast=(k,t)=>b.casts.findIndex(c=>c[2]===j&&b.names[c[1]]===k&&c[0]===t);
 for(const [t,name,x,y,escape] of interruptedPulls[id]||[]){
  const target=slot(name);
  const m=b.moves.find(m=>m[1]===t&&m[3]===target&&b.names[b.casts[m[2]][1]]===wave);
  assert.ok(m&&m[0]<t&&b.casts[m[2]][2]===j,id+' '+name+' '+t);
  assert.deepEqual(m.slice(6,8),[x,y]);
  assert.ok(d.events.some(e=>Math.round(e[1]*1000)===t&&!e[11]&&(escape?
   e[2]==='ability'&&e[3]===name&&e[5]===escape:e[2]==='death'&&e[4]===name)));
  assert.ok(index.alive(target,t-1));
  assert.equal(index.alive(target,t),!!escape);
  assert.equal(index.hero(target,t,'all'),null);
  const same=v=>v.cast===m[2]&&v.target===target;
  const previous=marks(at((t-1)/1000),'pull',wave).find(same);
  assert.ok(previous&&!previous.ended);
  assert.deepEqual(Array.from(previous.dest),[x,y]);
  for(const side of ['all','rad','dire'])for(const offset of [0,1,359]){
   const s=at((t+offset)/1000,side);
   assert.ok(!s.magnus.some(same)&&!s.moves.some(v=>v.cast===m[2]&&v.actor===target));
  }
 }
 if(id==='9169282064'){
  const t=4210034,i=cast(rp,t),target=slot('pudge');
  const m=b.moves.find(m=>m[2]===i&&m[3]===target);
  assert.deepEqual(m.slice(0,2),[t,t]);
  assert.deepEqual(m.slice(4,8),[15729,15635,15729,15655]);
  assert.ok(d.events.some(e=>Math.round(e[1]*1000)===t&&e[2]==='death'&&e[4]==='pudge'&&e[5]===rp));
  assert.ok(index.alive(target,t-1)&&!index.alive(target,t));
  for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);
   assert.ok(!s.magnus.some(v=>v.cast===i&&v.target===target)&&!s.moves.some(v=>v.cast===i&&v.actor===target));
  }
 }
 if(id==='9166828402'){
  assert.deepEqual(targets(at(912.1,'rad'),'carry'),[slot('bristleback')]);
  assert.equal(marks(at(912.8,'rad'),'carry').length,0);
  assert.equal(marks(at(912.933,'rad'),'carry').length,0);
  assert.ok(marks(at(912.933,'dire'),'carry')[0].ended);
  const instant=at(1821.933);
  assert.equal(marks(instant,'ring')[0].count,2);
  assert.equal(marks(instant,'gather').length,2);
  victims(1821.933,'stun',['snapfire']);
  const i=cast(wave,2865067),f=b.flights.filter(r=>r[6]===i).sort((a,b)=>a[0]-b[0]);
  assert.equal(b.casts[i][3],slot('bristleback'));
  assert.deepEqual(f.map(r=>[r[0],r[1]]),[[2865067,2865867],[2865867,2866800]]);
  assert.deepEqual(hit(wave,'bristleback',2865067,2866800).map(r=>[r[0],r[9]]),[[2865200,234],[2866367,234]]);
  assert.deepEqual(Array.from(waves(at(2865.867))[0].head),f[1].slice(10,12));
  assert.equal(waves(at(2865.866))[0].returning,false);
  assert.equal(waves(at(2865.867))[0].returning,true);
  assert.equal(waves(at(2866.8)).length,0);
  for(const t of [2865.2,2866.367])victims(t,'pull',['bristleback']);
  for(const t of [2865.199,2865.4,2866.366,2866.567])victims(t,'pull',[]);
  assert.deepEqual(Array.from(marks(at(2866.4),'pull')[0].trail[0]),[20029,18343]);
 }
 if(id==='9167119976'){
  victims(1427.667,'toss',['axe']);victims(1428.132,'toss',['axe']);
  victims(1428.133,'carry',['axe']);victims(1428.133,'stun',['axe']);
  assert.equal(marks(at(1428.133),'toss').length,0);
  const prior=b.moves.find(r=>r[2]===cast(horn,1427667)&&r[3]===slot('axe'));
  assert.deepEqual(prior.slice(6,8),[17965,17560]);
  assert.deepEqual(Array.from(marks(at(1428.133),'carry')[0].trail[0]),prior.slice(6,8));
  victims(1428.899,'stun',['axe']);victims(1428.9,'stun',[]);victims(1429.366,'carry',['axe']);victims(1429.367,'carry',[]);
  victims(1920.967,'toss',['terrorblade','huskar']);
  const two=b.moves.filter(r=>r[2]===cast(horn,1920800));
  assert.equal(two.length,2);assert.notDeepEqual(two[0].slice(6,8),two[1].slice(6,8));
  assert.equal(marks(at(746.6),'dash').length,0);
 }
 if(id==='9166522960'){
  const i=cast(skewer,1424933),sky='skywrath_mage';
  assert.ok(b.casts[i][10]&4);
  assert.deepEqual(hit(skewer,sky,1424933,1426733).map(r=>r[9]),[26,26,26,26,373]);
  assert.equal(b.moves.filter(r=>r[2]===i&&r[3]===slot(sky)).length,1);
  for(const t of [1424.933,1425.034,1425.367,1426.3,1426.4,1426.732]){
   victims(t,'carry',[sky]);assert.equal(marks(at(t),'dash').length,1);
   assert.ok(!at(t).hits.some(h=>h.key===skewer));
  }
  victims(1426.733,'carry',[]);victims(1523.267,'touch',['omniknight']);victims(1523.267,'carry',[]);
  victims(1523.7,'carry',[]);victims(1523.7,'touch',[]);
 }
 if(id==='9169799833'){
  // Tricks of the Trade interrupts one pull. Blink Strike preempts the
  // other one and hands the real post-blink position to Skewer.
  const riki=slot('riki');
  const first=b.moves.find(m=>m[0]===197333&&m[3]===riki&&b.names[b.casts[m[2]][1]]===wave);
  assert.deepEqual(first.slice(6,8),[11041,20355]);
  assert.ok(!b.moves.some(m=>m[0]===579700&&m[3]===riki&&b.names[b.casts[m[2]][1]]===wave));
  assert.deepEqual(Array.from(marks(at(579.767),'carry').find(m=>m.target===riki).trail[0]),[10033,21978]);
 }
 if(id==='9167618065'){
  const buff=cast(empower,1302067),prefs=index.p;
  assert.equal(b.casts[buff][3],slot('luna'));
  assert(!at(1302.067).casts.some(c=>c.cast===buff));
  prefs.overrides['skill:'+empower]=true;
  assert(at(1302.067).casts.some(c=>c.cast===buff));
  assert(!at(1302.067).magnus.some(m=>m.key===empower));
  delete prefs.overrides['skill:'+empower];
  for(const t of [2377433,2838034]){
   assert.ok(!b.moves.some(m=>Math.abs(m[0]-t)<2&&m[3]===slot('legion_commander')));
   assert.ok(!marks(at((t+20)/1000),'pull').some(m=>m.target===slot('legion_commander')));
  }
  const three=['legion_commander','invoker','omniknight'],four=[...three,'faceless_void'];
  assert.equal(marks(at(2174.9),'ring')[0].count,4);
  assert.equal(marks(at(2174.9),'gather').length,4);
  assert.equal(marks(at(2175.5),'ring').length,0);
  assert(!at(2175.5).casts.some(c=>c.key===rp));
  victims(2175.5,'stun',four);
  victims(2174.899,'stun',[]);victims(2174.9,'stun',four);victims(2176.2,'dash',[hero]);
  victims(2176.232,'carry',[]);victims(2176.233,'carry',three.slice(0,1));
  victims(2176.334,'carry',three.slice(0,2));victims(2176.334,'touch',['faceless_void']);
  victims(2176.367,'carry',three);victims(2177.433,'carry',three);victims(2177.434,'carry',[]);
  for(const t of [2176334,2177000,2177434]){
   assert.deepEqual(Array.from(index.hero(slot('faceless_void'),t,'all')).map(Math.round),[18922,22122]);
   victims(t/1000,'stun',four);
  }
  assert.equal(b.casts[cast(wave,2177767)][11],5);
  victims(2177.85,'pull',three);victims(2178.399,'stun',four);victims(2178.4,'stun',[]);
 }
 if(id==='9167179997'){
  const i=cast(skewer,2707700);
  assert.ok(!b.links.some(r=>r[13]===i&&b.names[r[2]]===dash));
  assert.ok(b.moves.some(m=>m[2]===i&&m[3]===slot('rubick')&&m[1]===2707767));
  for(const t of [2707.734,2707.767]){
   victims(t,'touch',['rubick']);victims(t,'carry',[]);victims(t,'dash',[]);
  }
 }
 if(id==='9167179997'||id==='9169723650'){
  const t=id==='9167179997'?2709200:1606033;
  const i=b.casts.findIndex(c=>c[0]===t&&c[2]===slot('rubick')&&b.names[c[1]]===rp);
  assert.ok(i>=0&&(b.casts[i][10]&1));
  assert.ok(!at(t/1000).magnus.some(m=>m.cast===i));
 }
 if(id==='9169799958'){
  // Drow dies to the wave. Her nearby illusion still moves for 200 ms.
  const target=slot('drow_ranger'),i=cast(wave,1704500);
  assert.ok(i>=0);
  assert.ok(!b.moves.some(m=>m[2]===i&&m[3]===target));
  assert.ok(!marks(at(1704.6),'pull').some(m=>m.target===target));
 }
}

function audit(dir,matches=ids){
 const total={waves:0,ground:0,unit:0,flights:0,returns:0,wide:0,skewers:0,shards:0,tosses:0,
  upgraded:0,rp:0,rings:0,extended:0,multi:0,empty:0,counts:[0,0,0,0,0,0],speeds:{},
  widths:{},radii:{},repeatPulls:0,overlapTrails:0,links:{},zero:{},moves:{},checks:0};
 const add=(bag,key)=>bag[key]=(bag[key]||0)+1;
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
  const model=load(d),{at,slot,index}=model,actor=slot(hero);
  assert.ok(actor>=0);
  const events=new Set(),sample=(...times)=>times.forEach(t=>{if(t>0)events.add(t-1);events.add(t)});
  const own=(i,k)=>b.casts[i]?.[2]===actor&&!(b.casts[i][10]&33)&&b.names[b.casts[i][1]]===k;
  const linked=new Map(),controlled=new Map(),wavePulls=new Map(),returning=new Set();
  for(const l of b.links){
   const key=b.names[l[8]],kind=b.names[l[2]];
   if(l[3]!==actor||![wave,rp,horn,skewer].includes(key))continue;
   const c=b.casts[l[13]];
   assert.ok(own(l[13],key)&&l[7]===c[5]&&l[11]===c[6]&&l[0]>=c[0],id+' '+l);
   assert.ok(l[5]>0&&l[6]>0&&l[1]>=0);
   assert.ok(kind===dash?l[1]===actor:d.teams[l[1]]!==d.teams[actor]);
   assert.ok(!linked.has(l[5]));linked.set(l[5],l);
   add(total.links,kind);sample(l[0]);if(l[9]>=0)sample(l[9]);
   if(l[0]===l[9])add(total.zero,kind);
   if(kind===gather){
    if(!controlled.has(l[13]))controlled.set(l[13],new Set());
    controlled.get(l[13]).add(l[1]);
   }
  }
  for(const serial of instantSerials[id]||[]){
   const l=linked.get(serial);
   assert.ok(l&&[pull,impact].includes(b.names[l[2]])&&l[9]===l[0],id+' same-frame release '+serial);
   assert.ok(!b.moves.some(m=>m[11]===serial));
  }
  for(const m of b.moves)if(own(m[2],rp)&&m[11]===0){
   assert.equal(m[0],m[1]);assert.notEqual(d.teams[actor],d.teams[m[3]]);
   if(!controlled.has(m[2]))controlled.set(m[2],new Set());
   controlled.get(m[2]).add(m[3]);
  }
  for(const [i,c] of b.casts.entries()){
   if(own(i,wave)){
    total.waves++;if(c[11]===6)total.unit++;else if(c[11]===5)total.ground++;
    const rows=b.flights.filter(f=>f[6]===i&&f[2]===c[1]).sort((a,b)=>a[0]-b[0]);
    assert.ok(rows.length===1||rows.length===2,id+' '+i);
    if(rows.length===2){
     returning.add(i);
     total.returns++;
     const [out,back]=rows,speed=Math.hypot(out[12],out[13]);
     assert.notEqual(out[9],back[9]);
     assert.equal(out[1],back[0]);
     assert.ok(Math.hypot(out[10]+out[12]*out[16]/speed-back[10],
      out[11]+out[13]*out[16]/speed-back[11])<.01);
     // At 71:37 Magnus blinks past the turnaround. The second leg
     // points to his new position, 54 degrees from the outbound vector.
     const dot=out[12]*back[12]+out[13]*back[13];
     if(id==='9169282064'&&back[0]===4297667){
      const blink=b.moves.find(m=>m[3]===actor&&m[0]===4297134&&b.names[b.casts[m[2]][1]]==='item_arcane_blink');
      assert.deepEqual(blink.slice(4,8),[21014,21202,22347,21218]);
      const [x,y]=index.hero(actor,back[0],'all');
      assert.deepEqual([x,y],blink.slice(6,8));
      const dx=x-back[10],dy=y-back[11],v=Math.hypot(back[12],back[13]);
      assert.ok((dx*back[12]+dy*back[13])/(Math.hypot(dx,dy)*v)>.99999);
      assert.equal(Math.round(Math.acos(dot/(speed*v))*180/Math.PI),54);
     }else assert.ok(dot<0);
    }
    for(const [n,f] of rows.entries()){
     assert.ok(f[18]===f[19]&&[200,240,260].includes(f[18]),id+' '+f);
     add(total.widths,f[18]);
     total.flights++;if(f[18]>200)total.wide++;
     add(total.speeds,Math.round(Math.hypot(f[12],f[13])));
     const t=Math.floor((f[0]+f[1])/2),s=at(t/1000),mark=waves(s).find(x=>x.cast===i&&x.handle===f[9]);
     assert.ok(mark&&mark.cone&&mark.cone[3]===f[18]&&mark.returning===!!n,id+' '+t);
     const dx=mark.head[0]-f[10],dy=mark.head[1]-f[11];
     assert.ok(Math.abs(dx*f[13]-dy*f[12])<.01&&dx*f[12]+dy*f[13]>0);
     assert.ok(!s.casts.some(m=>m.cast===i));
     sample(f[0],f[1]);
    }
   }
   if(own(i,skewer)){total.skewers++;if(c[10]&4)total.shards++;sample(c[0])}
   if(own(i,horn)){total.tosses++;if(c[10]&2)total.upgraded++;sample(c[0])}
   if(own(i,rp)){
    total.rp++;sample(c[0],c[0]+600);
    const zones=b.regions.filter(z=>z[2]===i);
    assert.equal(zones.length,1,id+' '+i);
    const z=zones[0],n=controlled.get(i)?.size||0;
    total.rings++;total.counts[n]++;if(z[6]>430)total.extended++;if(n>=2)total.multi++;if(!n)total.empty++;
    assert.ok((z[9]&2063)===2063&&[430,470,490].includes(z[6]),id+' '+z);
    add(total.radii,z[6]);
    const ring=marks(at(c[0]/1000),'ring').find(m=>m.cast===i);
    assert.equal(ring.radius,z[6]);assert.equal(ring.count,n,id+' '+c[0]);
    assert.deepEqual(Array.from(ring.point).map(Math.round),c.slice(13,15));
   }
  }
  for(const m of b.moves){
   if(![wave,rp,horn,skewer].some(k=>own(m[2],k)))continue;
   if(own(m[2],rp)&&m[11]===0){add(total.moves,gather);continue}
   const l=linked.get(m[11]);
   assert.ok(l&&m[2]===l[13]&&m[3]===l[1]&&m[9]===l[6]&&m[0]===l[0],id+' '+m+' '+l);
   const kind=b.names[l[2]];
   assert.ok(kind===gather?m[1]===m[0]:m[1]>m[0]&&m[1]<=l[9],id+' '+m+' '+l);
   if(kind===pull){
    const token=m[2]+'/'+m[3];
    if(!wavePulls.has(token))wavePulls.set(token,[]);
    wavePulls.get(token).push(m);
   }
   add(total.moves,kind);sample(m[0],m[1]);
  }
  // A returning wave can tug the same hero twice. The first trail may
  // still be fading as the second tug starts. Only one badge can be live.
  for(const rows of wavePulls.values())if(rows.length>1){
   const [a,b]=rows.sort((x,y)=>x[0]-y[0]);
   assert.ok(rows.length===2&&returning.has(a[2])&&a[11]!==b[11]&&a[1]<=b[0]);
   total.repeatPulls++;
   if(a[1]+360>b[0]){
    const pair=marks(at(b[0]/1000),'pull').filter(v=>v.cast===b[2]&&v.target===b[3]);
    assert.deepEqual(pair.map(v=>[v.from,v.ended]).sort((x,y)=>x[0]-y[0]),[[a[0],true],[b[0],false]]);
    assert.deepEqual(Array.from(pair.find(v=>v.ended).dest),a.slice(6,8));
    total.overlapTrails++;
   }
  }
  examples(id,d,model);
  for(const t of events)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side),seen=new Set(),activePulls=new Set();
   assert.ok(!s.moves.some(m=>[wave,rp,horn,skewer].some(k=>own(m.cast,k))));
   assert.ok(!s.areas.some(m=>own(m.cast,rp)));
   if(side!=='all'&&d.teams[actor]!== (side==='rad'?2:3))assert.equal(waves(s).length,0);
   for(const m of s.magnus){
    assert.ok(own(m.cast,m.key));
    if(m.kind==='ring'){
     assert.ok(m.count<=(controlled.get(m.cast)?.size||0));
     assert.equal(m.partial,side!=='all');
     continue;
    }
    const token=[m.kind,m.cast,m.target,m.kind==='pull'?m.from:''].join('/');
    assert.ok(!seen.has(token),id+' '+t+' '+token);seen.add(token);
    if(m.kind==='pull'){
     const key=m.cast+'/'+m.target;
     const move=wavePulls.get(key)?.find(v=>v[0]===m.from);
     if(move)assert.equal(m.ended,t>=move[1]);
     if(!m.ended){assert.ok(!activePulls.has(key));activePulls.add(key)}
    }
    const pos=index.hero(m.target,t,side);
    assert.ok(pos,id+' '+t+' '+side+' '+token);
    if(m.trail&&!m.ended)assert.deepEqual(Array.from(m.dest),Array.from(pos));
   }
   total.checks++;
  }
 }
 if(matches===ids)assert.deepEqual([total.waves,total.unit,total.ground,total.flights,total.returns,
  total.skewers,total.shards,total.tosses,total.upgraded,total.rp,total.rings],
  [676,371,305,683,7,306,37,20,20,99,99]);
 if(matches===ids){
  assert.deepEqual(total.speeds,{1400:7,1440:657,1448:14,1500:5});
  assert.deepEqual(total.widths,{200:664,240:19});
  assert.deepEqual(total.radii,{430:94,470:5});
  assert.deepEqual([total.wide,total.extended],[19,5]);
  assert.deepEqual([total.multi,total.empty],[34,3]);
  assert.deepEqual(total.counts,[3,62,25,7,2,0]);
  assert.deepEqual([pull,dash,impact,air,stun,gather].map(k=>total.links[k]),[392,304,218,16,16,140]);
 }
 return total;
}
function refreshed(dir){
 const d=JSON.parse(fs.readFileSync(path.join(dir,'9165893347.json'),'utf8')),b=d.battle;
 const {index,at,slot}=load(d),shaker=slot('earthshaker'),snake=slot('medusa'),fish=slot('slark');
 const casts=b.casts.flatMap((c,i)=>c[2]===slot(hero)&&c[0]>=5325000&&c[0]<=5327334?[[i,c]]:[]);
 assert.deepEqual(casts.map(([,c])=>[b.names[c[1]],c[0]]),[[rp,5325000],['item_refresher',5325867],[rp,5327334]]);
 const victims=i=>b.links.filter(r=>r[13]===i&&b.names[r[2]]===gather).map(r=>r[1]).sort();
 assert.deepEqual(victims(casts[0][0]),[shaker,fish].sort());
 assert.deepEqual(victims(casts[2][0]),[shaker,snake].sort());
 assert.deepEqual(targets(at(5325.033),'stun',rp),[shaker,fish].sort());
 assert.deepEqual(targets(at(5327.333),'stun',rp),[shaker]);
 assert(index.alive(shaker,5327333)&&!index.alive(shaker,5327334));
 assert(d.events.some(e=>e[2]==='death'&&e[4]==='earthshaker'&&e[5]==='witch_doctor_death_ward'&&Math.round(e[1]*1000)===5327334));
 const fatal=b.moves.find(m=>m[2]===casts[2][0]&&m[3]===shaker);
 assert.deepEqual(fatal.slice(0,2),[5327334,5327334]);
 assert.deepEqual(fatal.slice(4,8),[9847,12557,9864,12536]);
 for(const side of ['all','rad','dire']){
  const hit=at(5327.334,side),ring=marks(hit,'ring',rp);
  assert.equal(ring.length,1);assert.equal(ring[0].cast,casts[2][0]);
  assert.equal(ring[0].count,side==='all'?2:1);
  assert.deepEqual(targets(hit,'stun',rp),[snake]);
  assert.deepEqual(marks(hit,'gather',rp).map(m=>m.target),[snake]);
  assert(!hit.magnus.some(m=>m.target===shaker));
  assert(!hit.moves.some(m=>m.cast===casts[2][0]&&m.actor===shaker));
  assert.equal(marks(at(5327.934,side),'ring',rp).length,0);
  assert.deepEqual(targets(at(5327.935,side),'stun',rp),[snake]);
  assert.deepEqual(targets(at(5331.633,side),'stun',rp),[]);
 }
 console.log('9165893347 Refresher, same-frame death and partial counts passed');
}
module.exports={synthetic,audit,refreshed};
if(require.main===module){
 synthetic();
 console.log('Magnus synthetic playback passed');
 if(process.argv[2])console.log(audit(process.argv[2]));
 if(process.argv[3]){
  refreshed(process.argv[3]);
  const extra=audit(process.argv[3],['9165893347','9169282064']);
  assert.deepEqual([extra.waves,extra.flights,extra.returns,extra.repeatPulls,extra.overlapTrails],[240,279,39,10,2]);
  assert.deepEqual(extra.widths,{200:179,240:37,260:63});
  assert.deepEqual(extra.radii,{430:27,470:6,490:10});
  assert.deepEqual(extra.speeds,{1440:179,1500:37,1531:63});
  console.log('Two additional Magnus matches, interrupted pulls and lethal Reverse Polarity passed',extra);
 }
}
