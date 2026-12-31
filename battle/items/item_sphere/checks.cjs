// node scripts/test-battle-blocks.cjs match.json immunity.log
// Compare the complete lists of particles and ready-to-cooldown changes
// before querying the installed player's timeline and its visibility rules.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const key='item_sphere',charge='spirit_breaker_charge_of_darkness',leap='huskar_life_break';

function verify(d,records){
 const b=d.battle,fx=[],cooldowns=[];
 for(const row of records){
  const fields=row.split(' '),[tick,ms,,id,owner,j,slot,prior,cd,state]=fields.map(Number);
  const shared={tick,ms,id,owner,j};
  if(fields[2]==='fx'){
   assert.equal(fields.length,7);fx.push({...shared,unit:fields[6]});
  }else{
   assert.equal(fields.length,10);assert.equal(fields[2],'cd');
   assert.ok(cd>0&&prior<=0);
   cooldowns.push({...shared,slot,prior,cd,state});
  }
 }
 const active=b.casts.filter(c=>b.names[c[1]]===key);
 const eligible=cooldowns.filter(r=>r.j>=0&&r.prior===0&&r.slot>=0&&r.slot<6&&r.state>0);
 const equipped=eligible.filter(r=>!active.some(c=>c[8]===r.tick&&c[6]===r.id));
 const same=(x,y)=>x.owner===y.owner&&x.j===y.j&&x.tick===y.tick;
 const actions=(b.actions||[]).filter(a=>b.names[a[1]]===key);
 const stats={particles:fx.length,roshan:0,others:0,heroes:0,activations:active.length,changes:cooldowns.length,
  eligible:eligible.length,manual:eligible.length-equipped.length,triggered:0,shown:0,charges:0,leaps:0,
  unmatched:[],unshown:[],unused:[],near:[],nonRoster:[]};
 const matched=new Set(),used=new Set();
 for(const f of fx){
  if(f.j<0){
   if(f.unit==='npc_dota_roshan')stats.roshan++;
   else{
    stats.others++;
    stats.nonRoster.push([f.tick,f.ms,f.owner,f.unit]);
   }
   continue;
  }
  stats.heroes++;
  const candidates=equipped.filter(r=>same(f,r));
  if(candidates.length!==1){
   stats.unmatched.push([f.tick,f.ms,f.owner,f.unit,candidates.length]);continue;
  }
  const item=candidates[0],tag=[d.id,f.tick,f.owner].join(' ');
  const found=actions.filter(a=>a[7]===f.tick&&a[3]===f.owner);
  assert.equal(found.length,1,tag);
  const [a]=found;
  assert.deepEqual(a,[f.ms,a[1],f.j,f.owner,item.id,2,-1,f.tick,0],tag);
  assert.ok(!used.has(item)&&!matched.has(a),tag+' duplicate');
  used.add(item);matched.add(a);
  assert.equal(f.ms,item.ms,tag);
  // Report simultaneous casts on the same target, never assign a spell
  // on timing alone. The visible fact belongs to the item holder.
  for(const [i,c]of b.casts.entries())if(c[8]===f.tick&&c[7]===f.owner){
   const k=b.names[c[1]];
   if((k===charge||k===leap)&&!(b.connections||[]).some(r=>r[2]===i)){
    if(k===charge)stats.charges++;else stats.leaps++;
    stats.near.push([f.tick,f.ms,f.owner,k,c[0]]);
   }
  }
 }
 assert.equal(matched.size,actions.length,d.id+' unsupported passive item event');
 for(const item of equipped)if(!used.has(item))stats.unused.push([item.tick,item.ms,item.owner,item.id]);
 if(!actions.length)return stats;
 const {index,at}=load(d);
 for(const a of actions){
  const [start,,j,owner]=a,team=d.teams[j]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
  const read=(ms,side='all')=>at(ms/1000,side).actions.filter(r=>r.key===key&&r.actor===j&&r.at===start);
  const tag=d.id+' '+start+' '+owner;
  stats.triggered++;
  let shown=false;
  for(const ms of [start-1,start,start+380,start+759,start+760]){
   const expected=ms>=start&&ms<start+760&&!!index.hero(j,ms,'all');
   assert.equal(read(ms,enemy).length,0,tag+' private');
   for(const side of ['all',team]){
    const lines=read(ms,side);
    assert.equal(lines.length,+expected,tag+' boundary '+ms+' '+side);
    if(expected){
     shown=true;
     assert.deepEqual([...lines[0].point],[...index.hero(j,ms,side)]);
     assert.equal(lines[0].type,2);assert.ok(!('target' in lines[0]));
    }
   }
  }
  if(shown)stats.shown++;else stats.unshown.push([a[7],start,owner]);
  const original=read(start);
  for(const filter of [index.p.layers,index.p.overrides]){
   const name=filter===index.p.layers?'items':'item:'+key;
   filter[name]=false;
   assert.equal(read(start).length,0,tag+' hidden');
   if(name==='items')filter[name]=true;else delete filter[name];
   assert.deepEqual(read(start),original);
  }
 }
 return stats;
}

const id='9165539324',time=2749200;
function testScene(dir){
 const target=path.join(__dirname,'../../../scripts/fixtures/battle/blocks.json');
 let sample;
 if(dir){
  const file=ext=>fs.readFileSync(path.join(dir,id+'.'+ext),'utf8');
  const {heroNames,teams,mapBuild,duration,battle:b}=JSON.parse(file('json'));
  const action=b.actions.find(a=>b.names[a[1]]===key&&a[7]===88058);
  const cast=b.casts.find(c=>b.names[c[1]]===charge&&c[8]===action[7]);
  assert.ok(cast&&cast[7]===action[3]);
  const chosen=new Set([action[2],cast[2]]);
  const {cutPath}=require('../../../scripts/battle-tests/records.cjs');
  const replay={id,heroNames,teams,mapBuild,duration,frames:[],events:[],scores:[0,0],
   battle:{version:1,names:[key,charge],casts:[[cast[0],1,...cast.slice(2,20)]],
    actions:[[action[0],0,...action.slice(2)]],regions:[],flights:[],channels:[],moves:[],
    links:[],hits:[],globals:[],life:b.life.map((r,i)=>chosen.has(i)?r:[]),
    paths:b.paths.map((r,i)=>chosen.has(i)?cutPath(r,action[0],action[0]+900):[])}};
  const observations=file('sphere').split('\n').filter(r=>/^(84262|88058|96576) /.test(r));
  sample={replay,observations};
 }else sample=JSON.parse(fs.readFileSync(target));
 const {replay,observations}=sample;
 const result=verify(replay,observations);
 assert.deepEqual([result.particles,result.roshan,result.changes,result.eligible,result.charges,result.shown],[2,1,3,1,1,1]);
 const {at}=load(replay);
 assert.equal(at(time/1000).actions[0].key,key);
 assert.equal(at(time/1000).connections.length,0);
 const without=replay.battle.actions;
 for(const evidence of [observations.filter(r=>!r.includes(' fx ')),observations.filter(r=>!r.includes(' cd ')),
  observations.map(r=>r.replace(' 0.0 14.0 ',' -1.0 14.0 ')),
  observations.map(r=>r.replace(' 199128',' 0')),observations.map(r=>r.replace(' 0 1 0.0 ',' 0 6 0.0 '))]){
  assert.throws(()=>verify(replay,evidence),/unsupported passive/);
 }
 const copy=structuredClone(replay);
 copy.battle.actions=[...without,...without];
 assert.throws(()=>verify(copy,observations));
 if(dir)fs.writeFileSync(target,JSON.stringify(sample)+'\n');
 console.log('PASS recorded Linken block, shared Roshan particle, copied cooldowns, timing and private item filters');
}

module.exports={verify,id,time};

function runFromCli(){
 const [file,log]=process.argv.slice(2);
  if(!file||file==='--extract')testScene(log);
  else{
   const d=JSON.parse(fs.readFileSync(file));
   const events=fs.readFileSync(log,'utf8').split('\n').filter(Boolean);
   console.log('PASS',d.id,JSON.stringify(verify(d,events)));
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
