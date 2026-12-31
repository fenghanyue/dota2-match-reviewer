// node scripts/test-battle-marci-enchantress-enigma.cjs [exports-directory [match IDs...]]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('linked-cases');
const entries=[...registry.byId].sort((a,b)=>a[1].rank-b[1].rank);
function synthetic(){
 for(const [,rule] of entries)rule.synthetic();
 console.log('PASS Marci, Enchantress and Enigma controls, separate clocks, visibility, filters and partial evidence');
}
module.exports={synthetic};
if(require.main===module)synthetic();

function real(d){
 const m=load(d),{at,slot}=m,b=d.battle,cast=i=>b.casts[i],key=i=>b.names[cast(i)?.[1]];
 const stats={};
 const immunity=m.run('recordedDebuffImmunity(data.battle)');
 function count(tag,n=1){stats[tag]=(stats[tag]||0)+n}
 const {forKey,forOwner}=registry.bind({d,m,b,at,slot,count,immunity,cast,key});
 for(const [hero] of entries)if(slot(hero)>=0)count(hero);
 for(const [i,c] of b.casts.entries())forKey(key(i))?.castRow(i,c,key(i));
 for(const r of b.moves)forKey(key(r[2]))?.move?.(r);
 for(const r of b.regions)forKey(key(r[2]))?.area?.(r);
 for(const r of b.links)forKey(b.names[r[8]])?.link(r,b.names[r[2]],b.names[r[8]]);
 for(const r of b.hits)forKey(b.names[r[1]])?.hit?.(r);
 for(const [id] of entries)forOwner(id).examples();
 return stats;
}
if(require.main===module&&process.argv[2]){
 const [dir,...ids]=process.argv.slice(2),total={};
 const files=ids.length?ids.map(i=>i+'.json'):fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f));
 for(const file of files){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file)));
  if(!d.heroNames.some(k=>registry.byId.has(k)))continue;
  const stats=real(d);
  for(const [k,v] of Object.entries(stats))total[k]=(total[k]||0)+v;
  console.log('PASS',d.id,JSON.stringify(stats));
 }
 assert.ok(entries.some(([id])=>total[id]),'no matching replays');
 console.log('TOTAL',JSON.stringify(total));
}
