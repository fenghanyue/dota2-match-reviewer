// Check every raw unit packet in a fresh model. A matching target and time
// alone can also refer to a simultaneous arrow from a different carrier.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {createHash}=require('node:crypto');
const owner=require('../../../../../battle/heroes/venomancer/tracks.cjs');
const {importedPackets,importedTarget}=require('../../../../../scripts/battle-tests/flight-layer.cjs');
const root=path.resolve(__dirname,'../../../../..');
const columns=['match','time','end','packet','source','target','lifeStart','lifeEnd','highlight','ownArrow','otherCarrier','rawSHA256'];
const ids=Object.keys(owner.samples).sort();
const expected={
 '9165559999':[24,10], '9165658871':[48,29], '9165679289':[121,21], '9168289928':[3,2],
 '9169499895':[29,12], '9169591966':[13,6], '9169789860':[99,33], '9169949906':[89,38]
};
function check(id,args){
 const d=JSON.parse(fs.readFileSync(path.join(args.input,id+'.json')));
 assert.equal(d.id,id);
 owner.samples[id]({d});
 const {createLoader}=require(path.resolve(args.baseline||root,'scripts/test-battle.cjs'));
 const model=createLoader()(d),{run,index,at}=model,api=run('BattleIndex');
 for(const group of ['item','skill'])api.select(index.p,group,'all');
 index.p.layers.attacks=true;
 const packets=importedPackets(model);
 assert.equal(packets.data.id,id);
 const life=new Map();
 for(const row of d.creeps.tracks){
  if(!life.has(row[0]))life.set(row[0],[]);
  life.get(row[0]).push(row);
 }
 const rows=[],unique=new Set();
 for(const f of d.battle.flights){
  if(d.battle.names[f[2]]!==owner.key||f[5]===2||f[0]>=f[1])continue;
  const t=Math.floor((f[0]+f[1])/2),record=life.get(f[8])?.find(x=>x[5]<=f[0]&&f[0]<x[4]);
  if(!record)continue;
  const identity=[f[0],f[7],f[8]].join('/');
  assert.ok(!unique.has(identity),'ambiguous packet identity');
  unique.add(identity);
  const scene=at(t/1000);
  const proof=owner.project(d,model,f,t,scene);
  assert.ok(proof);
  const entry=importedTarget(packets,f,t,scene,owner.key,proof);
  assert.equal(entry.length,1);
  assert.equal(entry[0].targetHandle,record[0]);
  const selected=index.unitsAt(t,entry).filter(u=>u.targeted);
  assert.equal(selected.length,record[4]<=t?0:1);
  if(selected.length)assert.equal(selected[0].handle,f[8]);
  const same=scene.plagueLines.filter(l=>l.handle===f[8]&&l.from===f[0]);
  const own=same.filter(l=>l.source===f[7]);
  assert.ok(own.length<=1);
  if(own.length)assert.deepEqual([...own[0].origin],f.slice(10,12));
  const other=same.filter(l=>l.source!==f[7]);
  assert.ok(other.length<=1);
  rows.push([id,f[0],f[1],f[9],f[7],f[8],record[5],record[4],selected.length,own.length,
   other[0]?.source||0,createHash('sha256').update(JSON.stringify(f)).digest('hex')]);
 }
 assert.deepEqual([rows.length,rows.reduce((n,r)=>n+r[9],0)],expected[id]);
 return rows;
}
function collect(read){
 const records=[],seen=new Set();
 for(const id of ids){
  const rows=read(id);
  const valid=new Set(rows.filter(r=>r[9]).map(r=>[r[1],r[4],r[5]].join('/')));
  assert.deepEqual([rows.length,valid.size],expected[id]);
  for(const row of rows){
   const [mid,t,end,packet,source,target,from,until,shown,own,other,sha]=row;
   assert.equal(mid,id);
   assert.equal(row.length,columns.length);
   assert.match(sha,/^[a-f0-9]{64}$/);
   assert.ok(t<end&&source>0&&target>0&&from<=t&&t<until);
   assert.equal(shown,+(Math.floor((t+end)/2)<until));
   assert.equal(own,+valid.has([t,source,target].join('/')));
   if(other)assert.ok(other!==source&&valid.has([t,other,target].join('/')));
   const stamp=[id,t,packet].join('/');
   assert.ok(!seen.has(stamp));
   seen.add(stamp);
   records.push(row);
  }
 }
 assert.equal(records.length,426);
 assert.equal(records.reduce((n,r)=>n+r[9],0),151);
 assert.equal(records.filter(r=>r[10]).length,5);
 return [columns,...records].map(r=>r.join('\t')+'\n').join('');
}
function checkRecorded(text){
 const rows=text.trimEnd().split('\n');
 assert.equal(rows.shift(),columns.join('\t'));
 const byId=new Map(ids.map(id=>[id,[]]));
 for(const line of rows){
  const parts=line.split('\t');
  assert.equal(parts.length,columns.length);
  const id=parts.shift(),digest=parts.pop();
  assert.ok(byId.has(id));
  assert.ok(parts.every(s=>/^\d+$/.test(s)));
  byId.get(id).push([id,...parts.map(Number),digest]);
 }
 assert.equal(collect(id=>byId.get(id)),text);
}
const options=Object.fromEntries(['input','baseline','out','id','compare','save'].map(s=>[s,{type:'string'}]));
const {values:args}=parseArgs({options:{...options,check:{type:'boolean'}}});
if(args.check){
 const text=fs.readFileSync(path.join(__dirname,'recorded.tsv'),'utf8');
 checkRecorded(text);
 const lines=text.trimEnd().split('\n');
 const overlap=lines.findIndex((line,i)=>i&&Number(line.split('\t')[10])>0);
 assert.ok(overlap>0);
 const fields=lines[overlap].split('\t');
 for(const [i,value] of [[4,fields[5]],[9,'1'],[10,fields[4]],[11,'invalid']]){
  const changed=fields.slice();
  changed[i]=value;
  assert.throws(()=>checkRecorded(text.replace(lines[overlap],changed.join('\t'))),assert.AssertionError);
 }
 for(const bad of [text+lines[1]+'\n',text.replace(lines[1]+'\n',''),text+' ',text.replace('\t','\t\t')])
  assert.throws(()=>checkRecorded(bad),assert.AssertionError);
 console.log('PASS 426 packets and 8 altered evidence checks');
}else if(args.compare){
 assert.ok(args.out&&!args.id&&!args.input);
 const read=folder=>id=>JSON.parse(fs.readFileSync(path.join(folder,id+'.json')));
 const a=collect(read(args.compare)),b=collect(read(args.out));
 assert.equal(a,b,'original and current packet records must agree');
 if(args.save)fs.writeFileSync(args.save,a,{flag:'wx'});
 else assert.equal(a,fs.readFileSync(path.join(__dirname,'recorded.tsv'),'utf8'));
 console.log('PASS 426 packet identities, 151 arrows and 5 simultaneous other carriers');
}else{
 assert.ok(args.out&&args.input);
 if(args.id)assert.ok(ids.includes(args.id));
 fs.mkdirSync(args.out,{recursive:true});
 for(const id of args.id?[args.id]:ids){
  const rows=check(id,args);
  fs.writeFileSync(path.join(args.out,id+'.json'),JSON.stringify(rows)+'\n',{flag:'wx'});
  console.log('PASS',id,rows.length,rows.filter(r=>r[9]).length,rows.filter(r=>r[10]).length);
  global.gc?.();
 }
}
