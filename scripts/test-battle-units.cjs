// Check the production map query against the optional independent DEM scan.
// node scripts/test-battle-units.cjs replay.json [snapshots.check|-] [treads.log]
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),readline=require('node:readline');
const {load}=require('./test-battle.cjs');
function checkTracks(d,model){
 const {index}=model,{tracks,names}=d.creeps;
 assert.ok(index.hasCreeps&&tracks.length>0&&names.length>0);
 const counts=Array(8).fill(0),spans=new Map();
 let samples=0,jumps=0;
 for(const r of tracks){
  const [handle,id,kind,team,end,from]=r;
  counts[kind]++;
  assert.ok(names[id].startsWith('npc_dota_'));
  const list=spans.get(handle)||[];
  list.push(r);spans.set(handle,list);
  let t=from;
  for(let i=5;i<r.length;i+=4){
   samples++;
   if(i>5){t+=Math.abs(r[i]);if(r[i]<0)jumps++}
   assert.ok(t<end&&r[i+3]>=1&&r[i+3]<=100);
  }
  assert.ok(kind<4?[2,3].includes(team):team===4);
 }
 // Query each lifetime independently. A handle can have another lifetime
 // after being controlled or re-entering the game.
 const lookup=(t,h)=>index.unitsAt(t).find(u=>u.handle===h);
 const reversed=tracks.slice().reverse();
 for(const r of reversed){
  const [h,id,kind,team,end,from,x,y,hp]=r;
  const u=lookup(from,h);
  assert.ok(u,d.id+' missing spawn at '+from);
  assert.deepEqual([u.key,u.team,u.kind,u.x,u.y,u.hp],[names[id],team,kind,x,y,hp]);
  assert.ok(lookup(end-1,h));
  const life=spans.get(h);
  if(!life.some(a=>a[4]===from))assert.equal(lookup(from-1,h),undefined);
  if(!life.some(a=>a[5]===end))assert.equal(lookup(end,h),undefined);
 }
 if(d.id==='9166522960'){
  // These three fragments are alive at the ancient's fall but removed
  // by the server during postgame. Their whole lifetimes must survive.
  const end=Math.round(d.duration*1000);
  for(const handle of [5178598,13191108,11635167]){
   for(const t of [2306000,end]){
    const fragment=lookup(t,handle);
    assert.equal(fragment?.key,'npc_dota_neutral_mud_golem_split',handle+' at '+t);
    assert.equal(fragment.team,4);
   }
   assert.equal(lookup(end+1,handle),undefined);
  }
 }
 if(d.id==='9165034472'){
  const at=t=>index.unitsAt(t);
  const wave=at(0).filter(u=>u.kind<4);
  assert.equal(wave.length,24);
  for(const team of [2,3]){
   assert.equal(wave.filter(u=>u.team===team&&u.kind===0).length,9);
   assert.equal(wave.filter(u=>u.team===team&&u.kind===1).length,3);
  }
  assert.equal(at(60066).filter(u=>[4,5].includes(u.kind)).length,0);
  assert.ok(at(60067).some(u=>u.kind===4));
  assert.ok(at(61000).some(u=>u.kind===5));
  assert.ok(at(119999).every(u=>u.kind!==2));
  assert.ok(at(120000).some(u=>u.kind===2));
  assert.ok(at(299999).every(u=>u.kind!==3));
  assert.ok(at(300000).some(u=>u.kind===3));
  const a=at(20000);
  assert.ok(at(21000).some(u=>u.kind===0&&a.some(v=>v.handle===u.handle&&Math.hypot(u.x-v.x,u.y-v.y)>150)));
  const all=JSON.stringify(at(95000));
  for(const side of ['rad','dire','all']){
   model.at(95,side);
   assert.equal(JSON.stringify(at(95000)),all);
  }
  index.p.layers.neutrals=false;
  assert.ok(at(95000).every(u=>u.team!==4));
  model.run('BattleIndex.save(battle.p)');
  assert.equal(model.run('BattleIndex.create(data,statuses,highlights,towers).p.layers.neutrals'),false);
  index.p.layers.lanes=false;
  assert.equal(at(95000).length,0);
  index.p.layers.neutrals=true;
  assert.ok(at(95000).every(u=>u.team===4));
  index.p.layers.lanes=true;
  assert.equal(JSON.stringify(at(95000)),all);
 }
 return {counts,samples,jumps,bytes:Buffer.byteLength(JSON.stringify(d.creeps))};
}
function checkTargets(d,{index,run,at}){
 const api=run('BattleIndex'),saved=JSON.stringify(index.p);
 for(const g of ['item','skill'])api.select(index.p,g,'all');
 index.p.layers.attacks=true;
 const life=new Map();
 for(const r of d.creeps.tracks){
  if(!life.has(r[0]))life.set(r[0],[]);
  life.get(r[0]).push(r);
 }
 let spells=0,attacks=0,ended=0,glaives=0,bounces=0,acorns=0,acornTargets=0,other=0;
 const b=d.battle;
 for(const f of b.flights){
  if(f[5]===2||f[0]>=f[1])continue;
  const t=Math.floor((f[0]+f[1])/2),handle=f[8];
  const bounce=f[5]===1&&b.names[f[2]]==='luna_moon_glaive';
  const acorn=f[5]===1&&b.names[f[2]]==='hoodwink_acorn_shot';
  if(bounce)glaives++;
  if(acorn)acorns++;
  const r=life.get(handle)?.find(x=>x[5]<=f[0]&&f[0]<x[4]);
  if(!r){other++;continue}
  const visible=at(t/1000).flights.filter(q=>q.handle===f[9]&&q.from===f[0]&&q.cast===f[6]);
  assert.equal(visible.length,1,d.id+' flight '+f[9]+' at '+t);
  assert.equal(visible[0].targetHandle,handle);
  const selected=index.unitsAt(t,visible).filter(u=>u.targeted);
  if(r[4]<=t){assert.equal(selected.length,0);ended++;continue}
  assert.equal(selected.length,1);
  assert.equal(selected[0].handle,handle);
  if(bounce)bounces++;
  if(acorn)acornTargets++;
  if(f[5]===1)spells++;else attacks++;
 }
 Object.assign(index.p,JSON.parse(saved));
 return {spells,attacks,ended,other,glaives,bounces,acorns,acornTargets};
}
function checkBears(d,{index,run,at}){
 const b=d.battle,api=run('BattleIndex'),saved=JSON.stringify(index.p);
 for(const g of ['state','item'])api.select(index.p,g,'all');
 let uses=0,attached=0;
 const gaps=[];
 for(const [i,c] of b.casts.entries()){
  if(b.names[c[1]]!=='item_phase_boots'||!/^npc_dota_lone_druid_bear[1-4]?$/.test(b.names[c[23]]))continue;
  uses++;
  const zs=b.regions.filter(z=>z[2]===i&&(z[9]&32768));
  if(!zs.length){gaps.push(c[0]);continue}
  assert.equal(zs.length,1);
  const [z]=zs;
  assert.equal(c[2],-1);
  assert.equal(d.heroNames[c[24]],'lone_druid');
  assert.equal(z[3],c[5]);
  assert.equal(b.names[z[25]],'modifier_item_phase_boots_active');
  const shown=ms=>at(ms/1000).areas.filter(x=>x.cast===i);
  if(z[14]>=z[1]){gaps.push(c[0]);continue}
  for(const t of [z[14],z[1]-1]){
   const areas=shown(t);
   assert.equal(areas.length,1,d.id+' bear '+t);
   assert.equal(areas[0].owner,c[5]);
   assert.equal(areas[0].bearer,'熊灵');
  }
  assert.equal(shown(z[1]).length,0);
  attached++;
 }
 Object.assign(index.p,JSON.parse(saved));
 return {uses,attached,gaps};
}
function checkTreads(d,{index,run,at},file){
 const stats=new Map(),packets=new Map(),raw=new Map(),b=d.battle;
 const key=(tick,name)=>tick+'/'+name.replace(/^npc_dota_hero_/,'');
 let uses=0;
 for(const line of fs.readFileSync(file,'utf8').trim().split('\n')){
  if(!line)continue;
  const [field,tick,unit,item,...values]=line.split(' ');
  if(field==='use'){
   const k=key(tick,unit);
   raw.set(k,(raw.get(k)||0)+1);
   uses++;continue;
  }
  assert.equal(field,'stat');
  const id=[tick,unit,item].join('/');
  assert.ok(!stats.has(id),d.id+' duplicate '+id);
  stats.set(id,values.map(Number));
 }
 const api=run('BattleIndex'),saved=JSON.stringify(index.p);
 api.select(index.p,'item','all');
 let events=0,rapid=0,multiple=0,observed=0,matched=0,rotations=0,netZero=0,shifted=0;
 const gaps=[];
 for(const [i,c] of b.casts.entries()){
  if(b.names[c[1]]!=='item_power_treads')continue;
  const k=key(c[8],c[2]>=0?d.heroNames[c[2]]:b.names[c[23]]);
  raw.set(k,(raw.get(k)||0)-1);
  const id=[c[8],c[5],c[6]].join('/');
  if(!packets.has(id))packets.set(id,[]);
  packets.get(id).push(i);events++;
 }
 for(const [id,list] of packets){
  const n=list.length,last=list.at(-1),c=b.casts[last];
  if(n>1){multiple++;rapid+=n}
  const labels=at(c[0]/1000).casts.filter(v=>list.includes(v.cast)&&!v.superseded);
  assert.equal(labels.length,1,d.id+' Power Treads '+id);
  assert.equal(labels[0].stat,c[20]);
  for(const i of list.slice(0,-1)){
   const ms=b.casts[i][0];
   if(ms<c[0])assert.ok(at(ms/1000).casts.every(v=>v.cast!==i||v.stat===-1));
  }
  if(!stats.has(id)){gaps.push([id,'物品归属']);continue}
  const [before,after,h1,m1,l1,h2,m2,l2,str,agi,int]=stats.get(id);
  if(before<0||after<0||h1<=0||h2<=0||m1<0||m2<0){gaps.push([id,'缺前后值']);continue}
  assert.ok(list.every(i=>b.casts[i][20]===after),d.id+' stat '+id);
  observed++;
  const rotation=(before+n)%3===after;
  if(rotation)rotations++;
  const hp=h2-h1,mp=Math.round(m2-m1);
  const expectedHp=200*((after===0)-(before===0)),expectedMp=120*((after===1)-(before===1));
  if(l1===l2&&rotation&&hp===expectedHp&&mp===expectedMp){
   matched++;if(before===after)netZero++;
  }else if(l1===l2&&rotation&&d.heroNames[c[2]]==='morphling'&&str!==0&&Math.abs(str+agi)<.001&&
    int===0&&hp===expectedHp+Math.round(20*str)&&mp===expectedMp){
   // The packet also changes the hero's base strength and agility by
   // equal and opposite amounts. Keep these out of the clean comparison.
   shifted++;
  }else gaps.push([id,l1!==l2?'等级变化':!rotation?'轮换':'血蓝上限',before,after,n,hp,mp]);
 }
 Object.assign(index.p,JSON.parse(saved));
 const unpaired=[...raw].filter(([,n])=>n);
 return {uses,events,packets:packets.size,multiple,rapid,observed,rotations,matched,netZero,shifted,gaps,unpaired};
}
async function compare(d,index,file){
 let times=0,units=0,moving=0,missing=0,extra=0,identity=0,health=0,max=0,maxMoving=0,over=0,worst,errors=[];
 const note=(...info)=>{if(errors.length<6)errors.push(info)};
 const lines=readline.createInterface({input:file==='-'?process.stdin:fs.createReadStream(file),crlfDelay:Infinity});
 for await(const line of lines){
  const [clock,...rows]=line.split(' '),t=Number(clock);
  assert.ok(Number.isInteger(t)&&t>=0);
  const mapped=new Map(index.unitsAt(t).map(u=>[u.handle,u]));
  times++;
  for(const cell of rows){
   const [h,key,team,x,y,hp,total,changed,ancient]=cell.split(',');
   const u=mapped.get(+h);
   if(!u){missing++;note('missing',t,h,key);continue}
   mapped.delete(+h);units++;
   const kind=+team===4?(key==='npc_dota_roshan'?6:key==='npc_dota_miniboss'?7:+ancient?5:4):
    key.includes('siege')?3:key.includes('flagbearer')?2:key.includes('ranged')?1:0;
   if(u.key!==key||u.team!==+team||u.kind!==kind){identity++;note('identity',t,h,key,u.key,kind,u.kind)}
   const pct=Math.max(1,Math.min(100,Math.round(Math.fround(Math.fround(+hp*100)/+total))));
   if(u.hp!==pct){health++;note('health',t,h,key,pct,u.hp)}
   const dist=Math.hypot(+x-u.x,+y-u.y);
   if(dist>max){max=dist;worst=[t,+h,key,+x,+y,+u.x.toFixed(2),+u.y.toFixed(2)]}
   if(dist>8)over++;
   if(+changed){
    moving++;maxMoving=Math.max(maxMoving,dist);
    if(dist>8)note('moving',t,h,key,dist);
   }
  }
  extra+=mapped.size;
  if(mapped.size)note('extra',t,[...mapped.keys()].slice(0,5));
 }
 const result={times,units,moving,missing,extra,identity,health,max:+max.toFixed(3),maxMoving:+maxMoving.toFixed(3),over,worst};
 if(errors.length)console.error(d.id,JSON.stringify({result,errors}));
 assert.ok(times>=Math.floor(d.duration)-1&&units>0&&moving>0);
 assert.deepEqual([missing,extra,identity,health],[0,0,0,0]);
 assert.ok(maxMoving<=8);
 return result;
}
async function main(){
 const [file,snapshots,boots]=process.argv.slice(2);
 const input=fs.readFileSync(file),d=JSON.parse(input),model=load(d);
 const proof=checkTracks(d,model);
 proof.build=d.mapBuild;proof.duration=d.duration;proof.size=input.length;
 proof.digest=require('node:crypto').createHash('sha256').update(input).digest('hex');
 proof.targets=checkTargets(d,model);
 proof.bears=checkBears(d,model);
 if(snapshots)proof.raw=await compare(d,model.index,snapshots);
 if(boots)proof.boots=checkTreads(d,model,boots);
 console.log('PASS',d.id,JSON.stringify(proof));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={checkTracks,compare,checkTargets,checkTreads,checkBears};
