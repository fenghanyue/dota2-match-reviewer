// Deterministic map playback on the same decoded facts used by the WebView.
// node scripts/test-battle.cjs data/replay.json [other-exports...]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {load,createLoader}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const {checkFields}=require('./battle-evidence.cjs');
const marks=(scene,key)=>[...scene.badges].filter(([,a])=>a.some(b=>b.key===key)).map(([j])=>j).sort();
const by=(rows,key)=>rows.filter(r=>r.key===key);
const match=(a,b,tol=1)=>assert.ok(Math.abs(a-b)<=tol,a+' outside '+b+' ±'+tol);
const snapshot=s=>JSON.stringify({...s,badges:[...s.badges]});

function real(d,owners=[]){
 const model=load(d),{index,at,run}=model,b=d.battle;
 assert.ok(index.enhanced);
 const checked=checkFields(d,model);
 require('./check-battle-vision.cjs').checkVision(d,model);
 for(let j=0;j<b.life.length;j++){
  const life=b.life[j];
  for(let i=2;i<life.length;i+=2)assert.ok(life[i]>=life[i-2],d.id+' life reversed '+j);
 }

 const key=c=>b.names[c[1]],ref=r=>key(b.casts[r[2]]);
 const logs=d.events.filter(e=>e[1]>=0&&e[1]<=d.duration);
 const context={report:{},d,model,...model,b,key,ref,casts:k=>b.casts.filter(c=>key(c)===k),logs,marks,by,match,snapshot};
 const count=require('./battle-tests/trace.cjs').checkTrace(d,model,owners);
 if(count)console.log('PASS',d.id,count,'recorded playback cases in three views and reverse');
 const rules=specialists('replays',owners);
 for(const cases of rules.byId.values())cases.all?.(context);
 for(const [owner,cases] of rules.byId){
  if(!Object.hasOwn(cases,d.id))continue;
  cases[d.id](context);
  console.log('PASS',d.id,owner,'replay assertions');
 }
 console.log('PASS',d.id,context.report.markers,'public markers from three sides,',checked.length,'evidence checks');
}

function synthetic(owners=[]){
 const rules=specialists('construct',owners);
 for(const [owner,checks] of rules.byId){
  if(owners.length&&!owners.includes(owner)&&!owner.startsWith('events_'))continue;
  checks.check(load);
  console.log('PASS',owner,'constructed playback');
 }
}
async function main(){
 const args=process.argv.slice(2),owners=[];
 while(args[0]==='--owner'){
  args.shift();
  const id=args.shift();
  if(!id)throw Error('missing owner');
  owners.push(id);
 }
 synthetic(owners);
 for(const file of args){
  real(JSON.parse(fs.readFileSync(file,'utf8')),owners);
  await new Promise(resolve=>setImmediate(resolve));
 }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={load,real,createLoader};
