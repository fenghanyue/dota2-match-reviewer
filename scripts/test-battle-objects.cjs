// Corroborate map intervals with network objects and landing gestures.
// node scripts/test-battle-objects.cjs compact.json observations.txt
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const spirit='elder_titan_ancestral_spirit',cookie='snapfire_firesnap_cookie';
const bodies={
 [spirit]:/^npc_dota_elder_titan_ancestral_spirit$/,
 undying_tombstone:/^npc_dota_unit_tombstone[1-5]$/,
 broodmother_spin_web:/^npc_dota_broodmother_web$/
};
function check(d,lines){
 const facts=lines.trim().split('\n').filter(Boolean).map(line=>{
  const [tick,ms,type,parent,source,ability,serial,key,x,y]=line.split(' ');
  return {tick:+tick,ms:+ms,type,parent:+parent,source:+source,ability:+ability,serial:+serial,key,x:+x,y:+y};
 });
 const b=d.battle,rows={};
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(k!==cookie&&!Object.hasOwn(bodies,k))continue;
  const row=rows[k]??={uses:0,heroHops:0,self:0,shown:0,starts:0,ends:0,deaths:0,clipped:0,other:0,
   creepTargets:0,copied:0,gaps:[]};
  row.uses++;
  const gap=reason=>row.gaps.push([c[8],c[0],reason]);
  const source=f=>f.source===c[5]&&f.ability===c[6];
  if(k===cookie){
   // Only hero hops use moves[]. An unknown target is not necessarily a creep.
   if(c[3]<0){
    row.other++;
    if(d.creeps.tracks.some(r=>r[0]===c[7]&&r[5]<=c[0]&&c[0]<r[4]))row.creepTargets++;
    continue;
   }
   row.heroHops++;
   const self=c[5]===c[7];
   if(self)row.self++;
   const moves=b.moves.filter(m=>m[2]===i);
   if(!moves.length){
    const flight=b.flights.find(f=>f[6]===i&&f[8]===c[7]);
    const channel=flight&&b.channels.find(h=>b.casts[h[2]]?.[5]===c[7]&&h[0]<=flight[1]&&flight[1]<h[1]);
    const hop=facts.some(f=>source(f)&&f.parent===c[7]&&f.type==='hop'&&f.tick>=c[8]&&f.ms<c[0]+2000);
    // The cookie itself can still be travelling when its recipient dies.
    // Keep this separate from a hero dying after a confirmed jump.
    const death=flight&&b.globals.find(g=>g[1]===0&&g[2]===c[3]&&g[0]>=flight[0]&&g[0]<flight[1]&&
     d.events.some(e=>e[0]===g[5]&&e[2]==='death'&&e[4]===d.heroNames[c[3]]));
    if(hop)gap('有起跳未见位移');
    else if(death)gap('未见起跳，目标在饼干飞行途中阵亡');
    else if(channel)gap('未见起跳，弹道结束时目标正在引导 '+b.names[b.casts[channel[2]][1]]);
    else gap('未见英雄起跳');
    continue;
   }
   row.shown++;
   assert.equal(moves.length,1);
   const [m]=moves;
   assert.equal(m[3],c[3]);
   if(self)assert.ok(!b.flights.some(f=>f[6]===i&&f[5]===1),'unexpected self projectile');
   const actor=f=>source(f)&&f.parent===c[7];
   const hops=facts.filter(f=>actor(f)&&f.type==='hop'&&f.tick>=c[8]&&Math.abs(m[0]-f.ms)<=70);
   if(hops.length!==1){gap('起跳时刻或归属');continue}
   row.starts++;
   // Use a separate modifier for the landing, not the hop's removal.
   const land=facts.find(f=>actor(f)&&f.type==='land'&&f.tick>=hops[0].tick&&Math.abs(m[1]-f.ms)<=70);
   if(!land){
    // Death in flight has no landing gesture. Require agreement between
    // the death log, the public marker and the endpoint of this hop.
    const deaths=b.globals.filter(g=>g[1]===0&&g[2]===c[3]&&g[0]>=m[0]&&Math.abs(g[0]-m[1])<=70&&
     Math.hypot(m[6]-g[3],m[7]-g[4])<=1&&d.events.some(e=>e[0]===g[5]&&e[2]==='death'&&e[4]===d.heroNames[c[3]]));
    if(deaths.length===1)row.deaths++;
    else gap('缺独立落地动作');
    continue;
   }
   if(Math.hypot(m[6]-land.x,m[7]-land.y)>1){gap('落地坐标差');continue}
   row.ends++;
   continue;
  }
  if(k===spirit&&d.heroNames[c[2]]!=='elder_titan')row.copied++;
  const units=b.regions.filter(z=>z[2]===i&&(z[9]&16));
  for(const z of units)assert.ok(bodies[k].test(b.names[z[25]]),d.id+' '+k+' '+c[8]+' unexpected '+b.names[z[25]]);
  if(units.length!==1){gap('主体数量 '+units.length);continue}
  const [z]=units;
  row.shown++;
  const starts=facts.filter(f=>f.tick===c[8]&&f.key===b.names[z[25]]&&f.parent===z[3]&&
   (k===spirit?f.type==='active'&&source(f)&&f.serial===z[15]:f.type==='spawn'&&f.source===c[5]));
  if(starts.length!==1){gap('出场帧或归属');continue}
  const start=starts[0];
  if(Math.abs(z[0]-start.ms)>70||Math.hypot(z[4]-start.x,z[5]-start.y)>1){gap('出场时刻或位置');continue}
  row.starts++;
  if(z[9]&4096){row.clipped++;continue}
  const end=facts.find(f=>f.tick>=start.tick&&f.parent===z[3]&&
   (f.type==='remove'||k===spirit&&f.type==='hidden'&&source(f)));
  if(!end||Math.abs(z[1]-end.ms)>70){gap('收回、移除或结束时刻');continue}
  row.ends++;
 }
 return rows;
}
if(require.main===module){
 const [file,observations]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file));
 console.log('PASS',d.id,JSON.stringify(check(d,fs.readFileSync(observations,'utf8'))));
}
module.exports={check};
