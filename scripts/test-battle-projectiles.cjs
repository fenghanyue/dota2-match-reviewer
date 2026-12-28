// Match launches one-to-one with actual packets and active lane or jungle tracks.
// node scripts/test-battle-projectiles.cjs replay.json launches.log
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const moon='luna_moon_glaive',acorn='hoodwink_acorn_shot';
const bedlam='dark_willow_bedlam';
const bedlamShots=new Set(['dark_willow_willowisp_base_attack','dw_2021_willow_wisp_bedlam_projectile']);
const spark='arc_warden_spark_wraith',curse='witch_doctor_maledict',overload='storm_spirit_overload';
const talents={[curse]:'special_bonus_unique_witch_doctor_maledict_spread',
 [overload]:'special_bonus_unique_storm_spirit_7'};
function effect(r){
 if(r.type!==1)return;
 if(r.origin==='removed'&&r.ability>0&&/^arc_warden_.*wraith_prj$/.test(r.particle))return spark;
 if(r.origin!=='position'||r.from||r.ability)return;
 if(r.particle==='witchdoctor_maledict_projectile'&&r.speed===1200)return curse;
 if(r.particle==='stormspirit_base_attack'&&r.speed===1400)return overload;
}
function check(d,lines){
 const life=new Map();
 for(const track of d.creeps.tracks){
  if(!life.has(track[0]))life.set(track[0],[]);
  life.get(track[0]).push(track);
 }
 const member=(handle,t)=>life.get(handle)?.find(r=>r[5]<=t&&t<r[4]);
 // A projectile ID can be reused later in the match. Include both entity
 // handles with their serial numbers, speed, ability and attack flag.
 const signature=(id,from,to,ability,speed,type)=>[id,from,to,ability,speed,type].join('/');
 const raw=new Map(),markers=new Map(),damage=Object.fromEntries([moon,acorn,curse,spark,overload].map(k=>[k,[0,0]])),resources={};
 const special={},wisps={seen:0,paired:0,creeps:0,removed:[]};
 const stats={shots:0,spells:0,attacks:0,connections:0,removed:0,curves:0,moon:0,acorn:0,endings:Array(7).fill(0),
  damage,resources,special,wisps,errors:[],missing:[],maxTime:0,maxPosition:0};
 for(const s of lines.split('\n')){
  if(!s)continue;
  const fields=s.split(' ');
  if(fields[0]==='damage'){
   damage[fields[1]][+fields[2]]++;
   continue;
  }
  assert.equal(fields.length,12);
  const [tick,ms,id,from,to,ability,speed,type,x,y]=fields.map(Number),[origin,particle]=fields.slice(10);
  const key=signature(id,from,to,ability,speed,type);
  if(!raw.has(key))raw.set(key,[]);
  const r={tick,ms,from,to,id,type,speed,particle,ability,origin,x,y};
  if(bedlamShots.has(particle))wisps.seen++;
  raw.get(key).push(r);
  if(!from&&!ability&&type===1&&origin==='position'&&particle==='-'){
   const idKey=tick+'/'+id;
   assert.ok(!markers.has(idKey),d.id+' duplicate movement packet '+idKey);
   markers.set(idKey,r);
  }
  const k=effect(r);
  if(k){
   const learned=talents[k]&&d.skillUpgrades.find(u=>u[3]===talents[k]&&u[4]>0);
   const check=special[k]??={first:ms,level:learned?.[0],seen:0,paired:0,bound:0,creeps:0,hits:0,
    before:0,missing:[],maxTime:0,maxPosition:0};
   check.seen++;
   if(k!==spark&&(!learned||tick<learned[0]))check.before++;
  }
 }
 const b=d.battle;
 // A position message can track a charging hero or a tether pull. Keep
 // those messages in the denominator, separate from ranged projectiles.
 for(const segment of b.connections||[]){
  if(!segment[8])continue;
  const r=markers.get(segment[7]+'/'+segment[8]);
  assert.ok(r&&!r.used&&r.to===segment[3],d.id+' movement marker '+segment[8]);
  r.used=true;
  if(member(r.to,r.ms)){r.track=true;stats.connections++}
 }
 for(const f of b.flights){
  if(f[5]===2||f[0]>=f[1])continue;
  const track=member(f[8],f[0]);
  const k=b.names[f[2]],key=signature(f[9],f[7],f[8],f[16],f[12],f[5]);
  if(!track&&k!==curse&&k!==overload&&k!==spark&&k!==bedlam)continue;
  if(f[12]===0&&f[17]===2){if(track)stats.curves++;continue}
  const rows=raw.get(key)||[];
  const choices=rows.filter(r=>!r.used&&Math.abs(r.ms-f[0])<=70);
  if(choices.length!==1){
   stats.errors.push([f[0],key,k,choices.length,rows[0]?.ms]);continue;
  }
  const [r]=choices;r.used=true;r.track=track;
  if(k===bedlam){
   const tag=d.id+' Bedlam '+r.tick;
   assert.ok(bedlamShots.has(r.particle),tag);
   assert.ok(r.type===1&&r.ability>0&&r.from>0&&r.speed===1500,tag);
   assert.deepEqual([f[0],f[10],f[11]],[r.ms,r.x,r.y],tag);
   wisps.paired++;
   if(track)wisps.creeps++;
   if(r.origin==='removed'){
    assert.equal(f[6],-1,tag+' unproven owner');
    wisps.removed.push([r.tick,r.ms,r.id,r.from,r.to,r.ability,r.x,r.y,f[1],f[15],+!!track,r.particle]);
   }else assert.equal(r.origin,'entity',tag);
  }
  const skill=effect(r);
  if(skill){
   assert.equal(k,skill,d.id+' launch '+r.tick);
   const row=special[skill];
   row.paired++;
   if(track)row.creeps++;
   row.maxTime=Math.max(row.maxTime,Math.abs(r.ms-f[0]));
   row.maxPosition=Math.max(row.maxPosition,Math.hypot(r.x-f[10],r.y-f[11]));
   if(skill===spark){
    if(f[6]>=0){
     const zones=b.regions.filter(z=>z[2]===f[6]&&z[3]===r.from&&Math.abs(z[1]-r.ms)<=70);
     assert.equal(zones.length,1,d.id+' spark source '+r.tick);
     assert.equal(b.casts[f[6]][6],r.ability);
     assert.ok(Math.hypot(zones[0][4]-r.x,zones[0][5]-r.y)<=1);
     row.bound++;
    }
   }else{
    assert.ok(row.level!=null&&r.tick>=row.level,d.id+' talent '+skill);
    assert.equal(f[6],-1,d.id+' attributed a passive bounce to a nearby cast');
    if(b.hits.some(h=>h[7]===r.tick&&b.names[h[1]]===k&&Math.hypot(h[5]-r.x,h[6]-r.y)<=2))row.hits++;
   }
  }
  if(!track)continue;
  stats.maxTime=Math.max(stats.maxTime,Math.abs(r.ms-f[0]));
  stats.maxPosition=Math.max(stats.maxPosition,Math.hypot(r.x-f[10],r.y-f[11]));
  assert.ok(f[15]>=1&&f[15]<=5,d.id+' termination '+f[15]);
  stats.endings[f[15]]++;
  if(f[5]===0)stats.attacks++;else stats.spells++;
  if(track[4]<=Math.floor((f[0]+f[1])/2))stats.removed++;
  if(k===moon||k===acorn){
   stats[k===moon?'moon':'acorn']++;
   const name=k+'/'+r.particle;
   resources[name]=(resources[name]||0)+1;
  }
 }
 for(const rows of raw.values())for(const r of rows){
  if(r.used){if(r.track)stats.shots++;continue}
  const skill=effect(r);
  if(skill)special[skill].missing.push([r.tick,r.ms,r.id]);
  if(!member(r.to,r.ms))continue;
  stats.shots++;
  stats.missing.push([r.tick,r.ms,r.id,r.from,r.to,r.type,r.speed,r.particle]);
 }
 stats.maxPosition=+stats.maxPosition.toFixed(3);
 assert.equal(wisps.paired,wisps.seen,d.id+' Bedlam packets');
 for(const row of Object.values(special)){
  assert.equal(row.seen,row.paired+row.missing.length);
  assert.ok(row.maxTime<=70&&row.maxPosition<=1);
 }
 assert.equal(stats.shots,stats.spells+stats.attacks+stats.connections+stats.missing.length);
 return stats;
}
if(require.main===module){
 const [file,source]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file));
 const result=check(d,fs.readFileSync(source,'utf8'));
 console.log('PASS',d.id,JSON.stringify(result));
}
module.exports={check};
