// node scripts/test-battle-morphling.cjs [directory of fresh DEM exports]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wave='morphling_waveform',strike='morphling_adaptive_strike_agi',morph='morphling_replicate',
 back='morphling_morph_replicate',str='morphling_morph_str',agi='morphling_morph_agi',
 form='modifier_'+morph,manager=form+'_manager',stun='modifier_stunned',bolt='sven_storm_bolt';
const mark=(s,j,k)=>s.badges.get(j)?.find(m=>m.detail==='morph-'+k);
const copy=(s,j)=>mark(s,j,'copy')||mark(s,j,'base');
const matching=(a,k)=>a.filter(r=>r.key===k);
function fixture(){
 const heroNames=['morphling','sven','naga_siren'],teams=[2,3,3],events=[],casts=[],links=[],flights=[],moves=[];
 const names=[wave,strike,morph,back,str,agi,form,manager,stun,bolt],n=k=>names.indexOf(k);
 const cast=(t,k,target=-1,flags=0,handle=target<0?0:500+target)=>casts.push([t,n(k),0,target,15,500,600+n(k),
  handle,t/10,2,flags,handle?6:8,0,12000,13000,t/10,handle?3:0,handle?13200:0,handle?13000:0,t])-1;
 function status(t,end,actor,target,k,skill,duration){
  for(const [at,op] of [[t,'add'],[end,'remove']])events.push([at/10,at/1000,'modifier_'+op,actor,target,k,1,duration,null,skill,15,null]);
 }
 function link(c,t,end,key,source=1,recipient=0,duration=-1000){
  links.push([t,recipient,n(key),source,16777215,11+links.length,500+recipient,
   source<0?casts[c][7]:500+source,casts[c][1],end,duration,casts[c][6],15,c]);
 }
 // Morphling's shard allows attribute shifts during an actual stun.
 status(800,1600,'sven','morphling',stun,bolt,.8);
 for(const [k,t,end] of [[agi,1000,1260],[str,1260,1430]]){
  cast(t,k,-1,8|4);cast(end,k,-1,16|4);status(t,end,'morphling','morphling','modifier_'+k,k,-1);
 }
 const turn=cast(2000,morph,1,2);
 status(2000,4800,'sven','morphling',manager,morph,24);
 link(turn,2000,4800,manager,1,0,24000);link(turn,2000,2650,form);link(turn,3200,4800,form);
 cast(2700,back);cast(3200,back);
 // The scepter indicator itself must not generate shots. Two actual
 // replica launches have different source handles and start positions.
 const main=cast(3400,bolt,1,2);
 for(const [i,actor,handle] of [[0,0,500],[1,-1,810],[2,-1,811]]){
  const t=3400+i*200,x=12000+i*70;
  flights.push([t,t+700,n(bolt),actor,1,1,main,handle,501,100+i,x,13000,900,
   [-t-1,x,13000,600,550,0],15,1,600+n(bolt)+i]);
 }
 const illusion=cast(5000,morph,-1,128,777);
 status(5000,6300,'naga_siren','morphling',manager,morph,36);
 link(illusion,5000,6300,manager,-1,0,36000);link(illusion,5000,6300,form,-1);
 const w=cast(6500,wave),a=cast(7200,strike,1);
 moves.push([6500,7100,w,0,12000,13000,12700,13000,15],[7600,8100,a,1,13200,13000,13250,13000,15]);
 status(7600,8100,'morphling','sven',stun,strike,1.5);link(a,7600,8100,stun,0,1,1500);
 const frame=(t,x,mask=15)=>[t/10,t/1000,[x,13200,13400].map((v,j)=>[v,13000,100,100,50,100,1,j?15:mask,[],[]])];
 return {heroNames,teams,mapBuild:'dota_v7055',id:'9533333333',duration:10,events:events.sort((a,b)=>a[1]-b[1]),
  frames:[frame(0,12000),frame(2300,12000,13),frame(2650,12000),frame(6800,12350),frame(7100,12700)],
  battle:{version:1,names,casts,links,flights,moves,life:heroNames.map(()=>[0,1]),paths:heroNames.map(()=>[]),
   hits:[[6800,n(wave),0,1,15,13200,13000,680,501,80,0,0,512,-1],[6800,n(wave),0,2,15,13400,13000,680,502,0,0,0,512,-1]],
   regions:[],channels:[],globals:[],actions:[],shields:[]}};
}
function synthetic(){
 const d=fixture(),{at,index}=load(d),p=index.p;
 assert.ok(mark(at(1),0,'agi')&&at(1).badges.get(0).some(b=>b.key===stun));
 assert.ok(!mark(at(1.26),0,'agi')&&mark(at(1.26),0,'str'));assert.ok(!mark(at(1.43),0,'str'));
 assert.ok(!copy(at(1.999),0));assert.equal(mark(at(2),0,'copy').copy,'sven');
 assert.ok(mark(at(2.2,'dire'),0,'copy'));assert.ok(!copy(at(2.3,'dire'),0));
 assert.equal(mark(at(2.65),0,'base').remaining,'23.4');
 assert.ok(mark(at(2.65,'rad'),0,'base'));assert.ok(!copy(at(2.65,'dire'),0));
 assert.equal(mark(at(3.2),0,'copy').copy,'sven');
 assert.equal(at(3.59).flights.length,1);assert.equal(at(3.7).flights.length,2);
 const echoes=at(3.8);assert.deepEqual(Array.from(echoes.flights,x=>x.actor),[0,-1,-1]);
 assert.equal(new Set(echoes.flights.map(x=>x.handle)).size,3);
 assert.equal(echoes.flights.find(f=>f.handle===102).head[0],12140);
 assert.equal(echoes.badges.size,1);assert.equal(at(3.8,'dire').flights.length,0);
 assert.ok(!copy(at(4.8),0));assert.equal(mark(at(5.1),0,'copy').copy,'naga_siren');
 assert.ok(mark(at(5.1,'rad'),0,'copy'));assert.ok(!copy(at(5.1,'dire'),0));
 assert.ok(at(5.1,'rad').casts.every(c=>!c.aim),'never point at the original hero');
 assert.deepEqual(Array.from(at(6.8).moves[0].dest),[12350,13000]);
 assert.deepEqual(Array.from(at(7.1).moves[0].dest),[12700,13000]);
 assert.equal(at(6.8,'dire').moves.length,0);assert.equal(at(6.8,'rad').moves.length,1);
 assert.deepEqual(Array.from(at(6.8).hits,h=>h.target),[1]);
 assert.equal(mark(at(7.6),1,'stun').remaining,'1.5');assert.ok(!mark(at(8.1),1,'stun'));
 assert.deepEqual(Array.from(at(8.1).moves[0].dest),[13250,13000]);
 assert.equal(mark(at(2.2),0,'copy').copy,'sven','seek restores form');
 p.overrides['state:'+manager]=false;assert.ok(!copy(at(2.2),0));delete p.overrides['state:'+manager];
 p.layers.states=false;assert.equal(at(2.2).badges.size,0);assert.equal(at(1).badges.size,0);
 p.layers.states=true;p.layers.flights=false;assert.equal(at(6.8).moves.length+at(7.7).moves.length,0);
 p.layers.flights=true;for(const skill of [strike,morph,str,wave])p.overrides['skill:'+skill]=false;
 assert.ok(!copy(at(2.2),0)&&!mark(at(1.27),0,'str')&&!mark(at(7.7),1,'stun'));
 assert.equal(at(6.8).hits.length+at(6.8).moves.length+at(7.7).moves.length,0);
 const fog=fixture();fog.battle.moves[1][8]=5;
 const restricted=load(fog);
 assert.equal(restricted.at(7.9,'dire').moves.length,0);assert.equal(restricted.at(7.9,'rad').moves.length,1);
 const immune=fixture(),raw=immune.battle;
 raw.names.push('modifier_black_king_bar_immune','item_black_king_bar');
 raw.links.push([7500,1,raw.names.length-2,1,16777215,42,501,501,raw.names.length-1,7800,300,777,15]);
 const blocked=load(immune);
 assert.ok(!mark(blocked.at(7.7),1,'stun'));assert.ok(mark(blocked.at(7.8),1,'stun'));
 const legacy=fixture();legacy.battle.links=[];legacy.battle.moves=[];
 const old=load(legacy);assert.ok(mark(old.at(2.65),0,'copy')&&mark(old.at(2.7),0,'base'));
 assert.ok(mark(old.at(3.2),0,'copy')&&mark(old.at(7.7),1,'stun'));assert.equal(old.at(6.8).moves.length,0);
 const unknown=fixture();unknown.battle.casts.find(c=>c[10]&128)[7]=0;
 assert.ok(!copy(load(unknown).at(5.1),0),'unknown target with no unit evidence');
 console.log('PASS Morphling, quick shifts, shard, replica launches, illusion, native/legacy forms, fog, filters and seeking');
}
// The wave is visible on the moving caster's side. In 9168539206 the
// other team has its own Waveform, cast 1622, during our audit window.
function checkWaves(expected, scene, t, label) {
 const moves = matching(scene.moves, wave);
 assert.equal(moves.length, expected.length, label + ' wave count ' + t);
 for (const r of expected) {
  const shown = moves.filter(m => m.cast === r[2]);
  assert.equal(shown.length, 1, label + ' wave cast ' + r[2]);
  const m = shown[0];
  assert.equal(m.actor, r[3], label + ' wave actor ' + t);
  assert.equal(m.ended, t >= r[1], label + ' wave arrival ' + t);
  assert.deepEqual(Array.from(m.origin), r.slice(4, 6));
  if (m.ended) assert.deepEqual(Array.from(m.dest), r.slice(6, 8));
 }
}
function copiedWave(d, at, rows) {
 const r = [1150433,1151300,1622,8,20052,12287,20547,13231,15];
 const cast = d.battle.casts[1622];
 assert.deepEqual([d.heroNames[3],d.teams[3],d.heroNames[8],d.teams[8]], ['morphling',2,'rubick',3]);
 assert.deepEqual(cast, [1150400,30,8,-1,15,2523513,2917142,0,42046,3,1,5,16,20071,12324,42040,0,0,0,1150400]);
 assert.equal(d.battle.names[cast[1]], wave);
 assert.deepEqual(rows.filter(m => m[3] !== 3), [r]);
 const samples = [
  [1150432, null], [1150433, [20071,12324]], [1150866, [20322.20895522388,12803.44776119403]],
  [1151299, [20546.82089552239,13230.194029850747]], [1151300, [20547,13231]],
  [1152059, [20547,13231]], [1152060, null]
 ];
 for (const [t,point] of [...samples,...samples.slice().reverse(),...samples]) {
  for (const side of ['all','rad','dire']) {
   const scene=at(t/1000,side), visible=point && side !== 'rad';
   checkWaves(visible ? [r] : [], scene, t, side);
   if (visible) assert.deepEqual(Array.from(matching(scene.moves,wave)[0].dest),point);
  }
 }
 const wrong = (expected, t, ...moves) =>
  assert.throws(() => checkWaves(expected,{moves},t,'negative'), assert.AssertionError);
 const m = matching(at(1151.3,'dire').moves,wave)[0];
 wrong([],1151300,m); // exposing the stolen wave on the enemy side
 wrong([r],1151300); // missing on the caster's side
 wrong([r],1151300,m,m);
 wrong([r],1151300,{...m,actor:3});
 wrong([r],1151300,{...m,cast:1621});
 wrong([r],1151299,m);
 wrong([r],1151300,{...m,dest:[20546,13231]});
 wrong([],1152060,m);
}
function audit(dir, open=load){
 const totals={games:0,samples:0,waves:0,waveMoves:0,waveHits:0,strikes:0,knockbacks:0,stuns:0,
  toAgi:0,toStr:0,casts:0,windows:0,forms:0,illusion:0,copied:0,shardMatches:0,scepterMatches:0};
 for(const file of fs.readdirSync(dir).filter(f=>/^\d{10}\.json$/.test(f)).sort()){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),j=d.heroNames.indexOf('morphling');
  if(j<0)continue;
  const b=d.battle,{at,run,index}=open(d),key=c=>b.names[c[1]],skill=r=>key(b.casts[r[2]]);
  const own=d.teams[j]===2?'rad':'dire',other=own==='rad'?'dire':'rad',ms=t=>Math.round(t*1000);
  const casts=b.casts.filter(c=>c[2]===j),states=run('statuses'),times=new Set();
  function boundary(from,to){
   for(const t of [from-1,from,to-1,to])if(t>=0&&t<=ms(d.duration))times.add(t);
  }
  totals.games++;totals.waves+=casts.filter(c=>key(c)===wave).length;
  totals.strikes+=casts.filter(c=>key(c)===strike).length;
  totals.casts+=casts.filter(c=>key(c)===morph).length;
  totals.shardMatches+=Number(casts.some(c=>c[10]&4));totals.scepterMatches+=Number(casts.some(c=>c[10]&2));
  for(const s of states[j]){
   if(s.end<=s.from)continue;
   if([agi,str].includes(s.skill)&&s.switchCast!=null){
    const k=s.skill===agi?'agi':'str';totals[k==='agi'?'toAgi':'toStr']++;
    boundary(ms(s.from),ms(s.end));
    if(index.alive(j,ms(s.from)))assert.ok(mark(at(s.from),j,k),file+' missing shift '+s.from);
   }
   if(s.kind!==manager||!s.forms)continue;
   totals.windows++;totals.illusion+=Number(s.copySlot<0);
   boundary(ms(s.from),ms(s.end));
   for(const [start,end] of s.forms){
    const first=Math.max(start,ms(s.from)),last=Math.min(end,ms(s.end));
    if(first>=last)continue;
    totals.forms++;boundary(first,last);
    if(index.alive(j,first))assert.equal(mark(at(first/1000),j,'copy')?.copy,s.copiedHero,file+' form '+first);
    totals.copied+=casts.filter(c=>c[0]>=first&&c[0]<last&&!/^(morphling_|item_)/.test(key(c))).length;
   }
  }
  for(const list of states)for(const s of list)if(s.skill===strike&&s.kind===stun&&s.end>s.from){
   totals.stuns++;boundary(ms(s.from),ms(s.end));
  }
  const waves=[];
  for(const r of b.moves){
   const k=skill(r);if(k!==wave&&k!==strike)continue;
   totals[k===wave?'waveMoves':'knockbacks']++;
   if(k===wave){
    waves.push(r);
    boundary(r[1],r[1]+760);
   }
   assert.equal(r[3],b.casts[r[2]][k===wave?2:3],file+' wrong moving actor');
   const found=at(r[1]/1000).moves.find(m=>m.cast===r[2]&&m.actor===r[3]);
   assert.ok(found?.ended,file+' missing endpoint '+r[1]);
   assert.deepEqual(Array.from(found.origin),r.slice(4,6));assert.deepEqual(Array.from(found.dest),r.slice(6,8));
   boundary(r[0],r[1]);
  }
  for(const r of b.hits)if(key(r)===wave&&r[2]===j&&r[3]>=0&&r[9]>0&&!(r[12]&(32|128))){
   totals.waveHits++;boundary(r[0],r[0]+360);
   assert.ok(at(r[0]/1000).hits.some(h=>h.key===wave&&h.actor===j&&h.target===r[3]));
  }
  for(const t of times){
   const all=at(t/1000),home=at(t/1000,own),away=at(t/1000,other);
   assert.equal(copy(all,j)?.detail,copy(home,j)?.detail,file+' own copy '+t);
   const active=waves.filter(r=>r[0]<=t && t<r[1]+760);
   checkWaves(active,all,t,file+' all');
   checkWaves(active.filter(r=>d.teams[r[3]]===d.teams[j]),home,t,file+' '+own);
   checkWaves(active.filter(r=>d.teams[r[3]]!==d.teams[j]),away,t,file+' '+other);
   assert.ok(!mark(away,j,'base'),file+' stored return window '+t);
   for(const s of [home,away]){
    const side=s===home?own:other;
    for(const [target,marks] of s.badges)if(marks.some(m=>m.detail?.startsWith('morph-')))
     assert.ok(index.alive(target,t)&&index.known(target,t,side),file+' stale badge '+t);
    for(const m of matching(s.moves,strike)){
     const caster=b.casts[m.cast][2];
     assert.ok(index.known(caster,t,side)&&index.known(m.actor,t,side));
    }
    for(const h of matching(s.hits,wave))assert.ok(index.known(h.actor,t,side)&&index.known(h.target,t,side));
   }
  }
  totals.samples+=times.size;
  if(file==='9165199984.json'){
   assert.equal(mark(at(1026.867),j,'copy').copy,'monkey_king');
   assert.ok(at(1027.93).areas.some(z=>z.key==='monkey_king_boundless_strike'&&z.actor===j&&z.axis));
   assert.ok(mark(at(1029.267),j,'base'));assert.ok(mark(at(1037.5),j,'copy'));
   assert.ok(at(1042).heroMarks.get(j)?.includes(0));
   assert.ok(!copy(at(1044.833),j),'death cancels the remaining copy window');
   assert.ok(at(1814.97).channels.some(c=>c.actor===j&&c.key==='monkey_king_primal_spring'));
   assert.ok(at(1815.55).areas.some(z=>z.actor===j&&z.key==='monkey_king_primal_spring'&&z.radius===375));
   assert.deepEqual(Array.from(matching(at(549.8).moves,strike)[0].dest),[10134,19924]);
  }
  if(file==='9166599963.json'){
   for(const t of [2087667,2820167]){
    const c=casts.find(c=>key(c)===morph&&c[0]===t);assert.equal(c[3],-1);assert.ok(c[10]&128);
    assert.equal(mark(at(t/1000),j,'copy')?.copy,'naga_siren');
    assert.ok(!copy(at(t/1000,other),j));
    assert.ok(!matching(at(t/1000,own).casts,morph).some(q=>q.aim));
   }
   assert.equal(mark(at(1522.633),j,'copy').copy,'batrider');
   assert.ok(casts.some(c=>key(c)==='batrider_sticky_napalm'&&c[0]===1522633));
  }
  if(file==='9168539206.json'){
   copiedWave(d,at,waves);
   for(const [t,skill] of [[1912200,'ogre_magi_fireblast'],[2348267,'beastmaster_primal_roar']]){
    const c=casts.find(c=>key(c)===str&&c[0]===t);assert.equal(c[10]&12,12,'shard and shift on');
    const s=at(t/1000);assert.ok(mark(s,j,'str')&&s.badges.get(j).some(m=>m.key===stun&&m.skill===skill));
   }
   assert.ok(!mark(at(1912.767),j,'str'),'shift stops on its own off event');
   assert.ok(!at(1914.067).badges.get(j).some(m=>m.key===stun),'prior stun actually removed');
  }
  if(file==='9166799954.json'){
   assert.equal(mark(at(2374.7),j,'copy')?.copy,'pudge');
   assert.ok(at(2374.7).flights.some(f=>f.key==='pudge_meat_hook'&&f.actor===j));
  }
  console.log('PASS',file,times.size,'boundary times × three views');
 }
 assert.ok(totals.games>0);console.log('PASS Morphling',totals);
 return totals;
}

module.exports={synthetic,audit};

function runFromCli(){
 synthetic();if(process.argv[2])audit(process.argv[2])
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
