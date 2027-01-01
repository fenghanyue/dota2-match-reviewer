// A fresh player VM per replay, with the very same raw-data checks as the
// normal CLI. Evidence from the two extra replays stays separate.
'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {parseArgs}=require('node:util');
const {check}=require('../../../../../scripts/test-battle-connections.cjs');
const cases={huskar:require('../huskar/charge-probes.cjs'),wisp:require('../wisp/tether-probes.cjs')};
const ids=[...new Set(Object.values(cases).flatMap(test=>test.ids))].sort();
const options=Object.fromEntries(['baseline','replays','raw','id','out','compare','owner'].map(s=>[s,{type:'string'}]));
const {values:args}=parseArgs({options});
const extras=new Set(['9168562300','9168772455']);
function digest(data){return createHash('sha256').update(data).digest('hex')}
function probe(id,tests){
 const root=args.baseline?path.resolve(args.baseline):path.resolve(__dirname,'../../../../..');
 const {createLoader}=require(path.join(root,'scripts/test-battle.cjs'));
 const bytes=fs.readFileSync(path.join(args.replays,id+'.json'));
 const d=JSON.parse(bytes);
 assert.equal(String(d.id),id);
 const result={id,sha256:digest(bytes)};
 let model;
 function open(input){
  assert.equal(model,undefined);
  return model=createLoader()(input);
 }
 if(extras.has(id))open(d);
 else{
  const raw=name=>{
   const text=zlib.gunzipSync(fs.readFileSync(path.join(args.raw,id,name+'.gz')));
   result[name+'SHA256']=digest(text);
   return text.toString('utf8');
  };
  result.stats=check(d,raw('connections'),raw('projectiles'),open);
 }
 for(const [owner,test]of tests)result[owner]=test.verify(d,model);
 return result;
}
function compare(before,current){
 const counts={matches:0,raw:0};
 for(const id of ids){
  const record=dir=>JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
  const a=record(before),b=record(current);
  assert.deepEqual(a,b,id+' exact comparison');
  assert.equal(a.id,id);
  counts.matches++;
  if(!extras.has(id)){
   assert.ok(a.stats&&a.connectionsSHA256&&a.projectilesSHA256);
   counts.raw++;
  }
  for(const [owner,test]of Object.entries(cases)){
   if(!test.ids.includes(id))continue;
   const data=a[owner];
   const r=counts[owner]??={matches:0,checks:0,mutations:0};
   assert.ok(data.checks>0&&data.mutations>0);
   r.matches++;
   r.checks+=data.checks;
   r.mutations+=data.mutations;
  }
 }
 console.log(JSON.stringify(counts));
}
if(args.compare){
 assert.ok(args.out&&!args.id&&!args.owner&&!args.baseline);
 compare(args.compare,args.out);
}else{
 assert.ok(args.replays&&args.raw&&args.out);
 if(args.id)assert.ok(ids.includes(args.id));
 if(args.owner)assert.ok(Object.hasOwn(cases,args.owner));
 fs.mkdirSync(args.out,{recursive:true});
 const selected=id=>Object.entries(cases).filter(([owner,test])=>
  (!args.owner||args.owner===owner)&&test.ids.includes(id));
 const matches=(args.id?[args.id]:ids).filter(id=>selected(id).length);
 assert.ok(matches.length);
 for(const id of matches){
  const data=probe(id,selected(id));
  fs.writeFileSync(path.join(args.out,id+'.json'),JSON.stringify(data)+'\n',{flag:'wx'});
  console.log('PASS',id,selected(id).map(([k])=>k).join(','));
  global.gc?.();
 }
}
