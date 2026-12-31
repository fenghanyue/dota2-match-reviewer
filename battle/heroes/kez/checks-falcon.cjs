// Compare an independent particle scan with the actual launch packets and
// the replay. A Falcon Rush damage row is a separate observation from a shot.
// node scripts/test-battle-falcon.cjs replay.json launches.log particles.log
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const key='kez_falcon_rush';
function check(d,packets,records){
 const raw=new Map(),shots=[],effects=[],buffs=[];
 let damage=0;
 for(const line of packets.split('\n')){
  if(!line.endsWith('position -'))continue;
  const [tick,ms,id,source,target,ability,speed,kind]=line.split(' ').map(Number);
  if(source===0&&ability===0&&speed===2000&&kind===1)raw.set([tick,id,target].join('/'),ms);
 }
 for(const line of records.split('\n')){
  if(!line)continue;
  const [name,...fields]=line.split(' ');
  const [tick,id,a,b,c,e,f,g]=fields.map(Number);
  if(name==='shot'){
   const ms=raw.get([tick,id,a].join('/'));
   if(ms!=null)shots.push({tick,ms,id,target:a,x:b,y:c,tx:e,ty:f});
  }else if(name==='particle')effects.push({tick,id,owner:a,anchor:b,x:c,y:e,tx:f,ty:g});
  else if(name==='buff')buffs.push({tick,owner:id,ability:a});
  else if(name==='damage')damage++;
  else throw Error(name);
 }
 assert.equal(shots.length,raw.size,d.id+' launch observers disagree');
 const b=d.battle,flights=b.flights.filter(f=>b.names[f[2]]===key&&f[5]===1);
 const result={casts:b.casts.filter(c=>b.names[c[1]]===key).length,shots:shots.length,particles:effects.length,
  unique:0,paired:0,creeps:0,buffs:0,damage,aims:0,near:0,max:0,gaps:[]};
 const sameStart=(s,p)=>s.tick===p.tick&&s.x===p.x&&s.y===p.y;
 const used=new Set();
 for(const p of effects){
  const gap=(reason,s)=>result.gaps.push([p.tick,s?.ms??'',p.id,reason]);
  if(!p.owner||p.owner!==p.anchor||p.owner===16777215){gap('残影来源');continue}
  const matches=shots.filter(s=>sameStart(s,p));
  if(matches.length!==1){gap('残影对应的发射数 '+matches.length);continue}
  const [s]=matches;
  if(effects.filter(a=>sameStart(s,a)).length!==1){gap('同一起点有多个残影',s);continue}
  result.unique++;
  const row=flights.filter(f=>f[8]===s.target&&f[9]===s.id&&Math.abs(f[0]-s.ms)<=70);
  if(!row.length){gap('发射待配对',s);continue}
  assert.equal(row.length,1);
  const [f]=row,c=b.casts[f[6]];
  assert.ok(!used.has(f));used.add(f);
  assert.ok(c&&b.names[c[1]]===key&&c[5]===p.owner&&c[2]===f[3]&&c[0]<=f[0]);
  assert.equal(f[7],0);assert.equal(f[16],0);assert.equal(f[12],2000);
  assert.ok(Math.hypot(s.x-f[10],s.y-f[11])<=1);
  if(buffs.some(a=>a.owner===p.owner&&a.ability===c[6]&&Math.abs(a.tick-c[8])<=2))result.buffs++;
  if(d.creeps.tracks.some(u=>u[0]===s.target&&u[5]<=f[0]&&f[0]<u[4]))result.creeps++;
  const distance=Math.hypot(s.tx-p.tx,s.ty-p.ty);
  if(Number.isFinite(distance)){
   result.aims++;
   if(distance<=1)result.near++;
   result.max=Math.max(result.max,distance);
  }
  result.paired++;
 }
 assert.equal(used.size,flights.length,d.id+' labelled flight without a unique particle');
 assert.equal(result.particles,result.paired+result.gaps.length);
 result.max=+result.max.toFixed(3);
 return result;
}

module.exports={check};

function runFromCli(){
 const [replay,packets,records]=process.argv.slice(2);
  const d=JSON.parse(fs.readFileSync(replay));
  console.log('PASS',d.id,JSON.stringify(check(d,fs.readFileSync(packets,'utf8'),fs.readFileSync(records,'utf8'))));
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
