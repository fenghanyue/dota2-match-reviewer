// Corroborate map intervals with network objects and landing gestures.
// node scripts/test-battle-objects.cjs compact.json observations.txt
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('object'),rules=new Map();
for(const [id,rule] of registry.byId){
 assert.equal(registry.byKey.get(rule.key),id);
 rules.set(rule.key,rule);
}
function check(d,lines){
 const facts=lines.trim().split('\n').filter(Boolean).map(line=>{
  const [tick,ms,type,parent,source,ability,serial,key,x,y]=line.split(' ');
  return {tick:+tick,ms:+ms,type,parent:+parent,source:+source,ability:+ability,serial:+serial,key,x:+x,y:+y};
 });
 const b=d.battle,rows={};
 const context={d,b,facts,rows};
 for(const [i,c] of b.casts.entries())rules.get(b.names[c[1]])?.cast(context,i,c);
 return rows;
}
if(require.main===module){
 const [file,observations]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file));
 console.log('PASS',d.id,JSON.stringify(check(d,fs.readFileSync(observations,'utf8'))));
}
module.exports={check};
