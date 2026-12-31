// Compare the real launch packets counted by BattleTrioAudit with the
// exported flights, by server tick of the hero's cast (not game clock).
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ledger=path.join(__dirname,'../docs/battle/full-map/legion-kez-clinkz.tsv');
const [header,...lines]=fs.readFileSync(ledger,'utf8').trim().split('\n').map(line=>line.split('\t'));
const samples=lines.map(row=>Object.fromEntries(header.map((k,i)=>[k,i===0||i===header.length-1?row[i]:Number(row[i])])));
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('trio'),rules=[...registry.byId].sort((a,b)=>a[1].rank-b[1].rank);
function checkLedger(){
 assert.equal(samples.length,45);
 assert.equal(new Set(samples.map(s=>s.id)).size,45);
 const counts=rules.map(([id])=>samples.filter(s=>header.some(k=>k.startsWith(id+'_')&&s[k]>0)).length);
 assert.deepEqual(counts,rules.map(([,rule])=>rule.matches));
 const total=k=>samples.reduce((n,s)=>n+s[k],0);
 for(const [,rule] of rules)rule.ledger?.({samples,total});
}
// --all checks the 45 raw ledgers against actual cast rows, and checks
// anchor geometry against the independently classified combat-log targets.
function checkSkills(s,d){
 const b=d.battle,actor=c=>d.heroNames[c[2]],counts=new Map();
 assert.equal(String(d.id),s.id);
 for(const c of b.casts){
  const k=b.names[c[1]];
  if(c[2]>=0&&k.startsWith(actor(c)+'_'))counts.set(k,(counts.get(k)||0)+1);
 }
 for(const key of header.slice(1,header.indexOf('unit')))
  assert.equal(counts.get(key)||0,s[key],s.id+' '+key);
 for(const [,rule] of rules)rule.geometry?.(s,d);
 console.log('PASS',s.id,'casts and geometry');
}
module.exports={checkLedger};
if(require.main===module){
 checkLedger();
 const dirs=process.argv.slice(2),all=dirs[0]==='--all';
 if(all)dirs.shift();
 for(const s of samples){
  const active=rules.filter(([,rule])=>rule.active?.(s));
  if(!(all||dirs.length&&active.length))continue;
  const file=dirs.map(dir=>path.join(dir,s.id+'.json')).find(p=>fs.existsSync(p));
  assert.ok(file,'Missing export for '+s.id);
  const d=JSON.parse(fs.readFileSync(file,'utf8'));
  if(all)checkSkills(s,d);
  for(const [,rule] of active)rule.checkReplay(s,d);
 }
}
