// node scripts/test-battle-maledict.cjs /path/to/fresh/exports [match ids ...]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs'),dir=process.argv[2];
assert.ok(dir,'supply original replay exports');
const ids=process.argv.length>3?process.argv.slice(3):['9166249993','9167449899'];
const skill='witch_doctor_maledict',mod='modifier_maledict';
for(const id of ids){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')),b=d.battle;
 const {index,at,slot,run}=load(d),witch=slot('witch_doctor'),team=d.teams[witch]===2?'rad':'dire';
 const own=h=>b.names[h[1]]===skill&&h[2]===witch;
 const hits=b.hits.filter(own).sort((a,b)=>a[0]-b[0]),bursts=hits.filter(h=>h[12]&2048);
 const links=b.links.filter(l=>b.names[l[2]]===mod&&b.names[l[8]]===skill&&l[3]===witch);
 const area=b.regions.filter(z=>b.names[b.casts[z[2]]?.[1]]===skill&&b.casts[z[2]][2]===witch&&z[6]>0);
 const states=run('statuses'),state=(atMs,j,side='all')=>at(atMs/1000,side).badges.get(j)?.find(x=>x.detail==='maledict');
 const cues=(atMs,side='all')=>at(atMs/1000,side).hits.filter(x=>x.key===skill);
 assert.ok(b.diagnostics?.maledictEvidence&&links.length&&bursts.length&&area.length,id+' complete original evidence');
 assert.equal(new Set(bursts.map(h=>h[7]+':'+h[8])).size,bursts.length,id+' duplicate sound/hit');
 for(const h of bursts){
  const [start,,actor,target]=h;
  assert.ok(links.some(l=>l[0]<=start&&(l[9]===-1||l[9]+70>=start)&&l[1]===target&&l[6]===h[8]),
   id+' burst not tied to its own modifier');
  assert.ok(cues(start).some(o=>o.burst&&o.actor===actor&&o.target===target&&o.at===start));
  assert.ok(!cues(start-1).some(o=>o.at===start),id+' future result');
  assert.ok(!cues(start+360).some(o=>o.at===start),id+' effect did not fade');
  index.p.layers.areas=false;
  assert.ok(!cues(start).some(o=>o.at===start),id+' area filter');
  index.p.layers.areas=true;
  assert.ok(cues(start).some(o=>o.at===start),id+' seek backward restores result');
 }
 for(const l of links)if(l[9]>l[0]){
  const [start,target]=l,t=(start+l[9])>>1;
  assert.ok(states[target].some(o=>o.kind===mod&&Math.round(o.from*1000)===start&&o.end<=l[9]/1000),
   id+' missing exact debuff');
  if(index.alive(target,t))assert.ok(state(t,target));
  if(links.every(r=>r===l||r[1]!==target||r[0]>l[9]||r[9]>=0&&r[9]<=l[9]))
   assert.equal(state(l[9],target),undefined,id+' removed curse still present');
 }
 if(id==='9166249993'){
  const lina=slot('lina'),slark=slot('slark');
  const selected=bursts.filter(h=>h[3]===lina&&h[0]>=990500&&h[0]<=1002500);
  assert.deepEqual(selected.map(h=>[h[0],h[9]]),[[994467,47],[998433,77],[1002400,106]]);
  assert.ok(hits.some(h=>h[0]===994500&&h[3]===lina&&h[9]===11&&!(h[12]&2048)));
  assert.ok(state(992200,lina)?.remaining>0);
  assert.equal(state(990430,lina),undefined);
  assert.ok(hits.filter(h=>h[3]===slark&&h[0]>=1683800&&h[0]<=1695800).length>=10);
  for(let t=1683800;t<=1695800;t+=50)assert.ok(!cues(t,team).some(h=>h.target===slark));
  assert.ok(!bursts.some(h=>h[3]===slark&&h[0]>=1683800&&h[0]<=1695800));
  const silencer=slot('silencer'),lethal=1904433;
  assert.ok(d.events.some(e=>e[1]===lethal/1000&&e[2]==='death'&&e[4]==='silencer'&&e[5]===skill));
  assert.equal(state(lethal,silencer),undefined,'curse stops at death');
  assert.equal(cues(lethal).filter(h=>h.at===lethal&&h.target===silencer&&h.burst).length,1,
   'lethal damage still produces exactly one circle at the corpse position');

 }
 if(id==='9167449899')assert.ok(b.flights.some(f=>b.names[f[2]]===skill&&f[3]===-1&&f[5]===1&&f[7]===0&&f[12]===1200),id+' preserve talent spread flights');
 console.log(id,area.length+' exact cast areas',links.length+' raw hero curse links',bursts.length+' sound-proven bursts',hits.length-bursts.length+' other damage records');
}
