// A source toggle and a recipient aura can cover different time intervals.
// Use --extract DIR for the small device samples or --table RAW DIR... to
// compare the player's state intervals with a separate AuraAudit run.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./battle-tests/player.cjs');
const {readRaw}=require('./battle-tests/modifiers.cjs');
const fixture=path.join(__dirname,'fixtures/battle/stances.json');
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('stance'),examples=[],checks=[],states={},byModifier=new Map();
for(const [id,rule] of registry.byId){
 const [n,match,key,start,end]=rule.sample;
 assert.equal(registry.byKey.get(key),id,key);
 assert.ok(!examples[n],'duplicate stance fixture '+n);
 examples[n]=[match,key,start,end];
 states[key]=rule.kind;
 byModifier.set(rule.kind,id);
 for(const [rank,check] of rule.tests)checks.push([rank,n,check]);
}
function extract(src,sample){
 return registry.byId.get(registry.byKey.get(sample[1])).extract(src,sample);
}
function setup(d){
 const m=load(d);
 m.index.p.skillMode='all';m.index.p.stateMode='all';
 return m;
}
function tests(){
 const fixtures=JSON.parse(fs.readFileSync(fixture));
 assert.equal(fixtures.length,examples.length);
 for(const [,n,check] of checks.sort((a,b)=>a[0]-b[0]))check(fixtures[n]);
 console.log('PASS opening melee, ranged swap, Split Shot, healing linger, automatic stop, ambiguity and visibility');
}

function verify(d,raw){
 const b=d.battle,m=setup(d),{bySerial}=readRaw(raw);
 const counts=new Map(),entries=new Map(),paired=new Set(),serials=new Set();
 function row(k,j){
  const id=[d.id,d.mapBuild,k,d.heroNames[j],j].join('\t');
  if(!counts.has(id))counts.set(id,new Array(12).fill(0));
  return counts.get(id);
 }
 for(const l of b.links)if(states[b.names[l[8]]]===b.names[l[2]]){
  assert.ok(!entries.has(l[5]));entries.set(l[5],l);
 }
 const {forOwner,requireStep}=registry.bind({d,b,m,bySerial,entries,paired,serials,row});
 for(const s of m.run('statuses').flat())if(s.switchSerial!=null)requireStep(s.skill,'status')(s);
 for(const v of bySerial.values()){
  const id=byModifier.get(v.kind);
  if(id)forOwner(id).raw(v);
 }
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(Object.hasOwn(states,k))requireStep(k,'cast')(i,c,k);
 }
 return [...counts].map(([prefix,r])=>[prefix,...r].join('\t')).sort();
}
async function main([action,src,...inputs]){
 if(!action){tests();return}
 if(action==='--extract'){
  const rows=examples.map(c=>JSON.stringify(extract(src,c)));
  fs.writeFileSync(fixture,'[\n'+rows.join(',\n')+'\n]\n');
  tests();return;
 }
 assert.ok(action==='--table'&&inputs.length>0,'--table RAW INPUT ...');
 const header=['比赛','构建','技能','实际施放者','阵容位','状态','开局已有','开启','其中偷取','终场保留','移除','最大结束差毫秒','移除时无关闭日志','三视角检查时刻','最大开始差毫秒','关闭日志','其中缺技能句柄'];
 const files=inputs.flatMap(f=>fs.statSync(f).isDirectory()?
  fs.readdirSync(f).filter(x=>/^\d+\.json$/.test(x)).map(x=>path.join(f,x)):[f]);
 const rows=[];
 for(const f of files){
  const d=JSON.parse(fs.readFileSync(f));
  const raw=fs.readFileSync(path.join(src,d.id+'.out'),'utf8');
  rows.push(...verify(d,raw));
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
 }
 assert.ok(rows.length);
 console.log([header.join('\t'),...rows.sort()].join('\n'));
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
module.exports={verify};
