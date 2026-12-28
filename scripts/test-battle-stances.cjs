// A source toggle and a recipient aura can cover different time intervals.
// Use --extract DIR for the small device samples or --table RAW DIR... to
// compare the player's state intervals with a separate AuraAudit run.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const {readRaw}=require('./test-battle-auras.cjs');
const troll='troll_warlord_switch_stance',split='medusa_split_shot',restore='witch_doctor_voodoo_restoration';
const states={
 [troll]:'modifier_troll_warlord_melee',[split]:'modifier_medusa_split_shot',[restore]:'modifier_voodoo_restoration_aura'
};
const fixture=path.join(__dirname,'fixtures/battle/stances.json');
const examples=[['9168899845',troll,0,52000],['9168899845',split,551800,556400],['9167399887',restore,880467,886400]];
const ms=t=>Math.round(t*1000);
function extract(dir,[id,key,start,end]){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
 const {heroNames,teams,mapBuild,duration}=d,names=[key];
 const rename=i=>{
  if(!names.includes(b.names[i]))names.push(b.names[i]);
  return names.indexOf(b.names[i]);
 };
 const inside=t=>start-70<=t&&t<end;
 const events=d.events.filter(e=>e[9]===key&&inside(ms(e[1]))&&e[2].startsWith('modifier_'));
 const casts=b.casts.filter(c=>b.names[c[1]]===key&&inside(c[0])).map(c=>c.map((v,i)=>i===1?0:v));
 const links=b.links.filter(l=>b.names[l[8]]===key&&inside(l[0])).map(l=>l.map((v,i)=>i===2||i===8?rename(v):v));
 // Retain the sampled hero positions and visibility at the start. The
 // full sweeps below use the original path, life and visibility streams.
 const model=load(d);
 const frame=model.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[frame[0],frame[1],frame[2].map(row=>row&&[...row.slice(0,8),[],[]])]];
 return {id,heroNames,teams,mapBuild,duration,frames,events,scores:[0,0],skillUpgrades:[],
  battle:{version:1,names,casts,links,flights:[],hits:[],regions:[],channels:[],moves:[],globals:[],shields:[],
   life:b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end).length*2)),paths:teams.map(()=>[])}};
}
function setup(d){
 const m=load(d);
 m.index.p.skillMode='all';m.index.p.stateMode='all';
 return m;
}
const card=(m,j,t,side='all')=>m.run('view="'+side+'";seekTime='+t+';statusIcons('+j+')');
function tests(){
 const [warrior,archer,doctor]=JSON.parse(fs.readFileSync(fixture));
 const m=setup(warrior),read=(t,side)=>m.at(t,side),j=m.slot('troll_warlord');
 assert.equal(read(0).casts.length,0);
 assert.equal(read(0).toggles[0].key,troll);
 assert.equal(read(0).toggles[0].cast,null);
 assert.match(card(m,j,10),/近战/);assert.match(card(m,j,10),/opening/);
 assert.equal(read(39.599,'dire').toggles.length,1);
 assert.equal(read(39.6).toggles.length,0);assert.equal(read(39.6).casts[0].toggle,16);
 assert.equal(read(41.267).casts[0].toggle,8);
 assert.equal(read(42.026).toggles.length,0);assert.equal(read(42.027).toggles[0].key,troll);
 assert.equal(read(51.833).toggles.length,0);
 assert.equal(read(0,'rad').toggles.length,0);assert.doesNotMatch(card(m,j,0,'rad'),/近战/);
 assert.equal(read(0).toggles.length,1);
 m.index.p.overrides['skill:'+troll]=false;
 assert.equal(read(0).toggles.length,0);assert.equal(read(0).badges.get(j)[0].key,states[troll]);
 const focus=setup(archer);
 assert.equal(focus.at(551.799).casts.length,0);
 const medusa=focus.slot('medusa');
 assert.ok(focus.at(551.8,'rad').casts.some(c=>c.key===split&&c.toggle===8));
 for(const time of [552.56,553.3,556.366,556.367]){
  const scene=focus.at(time,'rad');
  assert.ok(!scene.toggles.some(c=>c.key===split));
  assert.ok(!scene.badges.get(medusa)?.some(s=>s.key===states[split]));
 }
 assert.match(card(focus,medusa,553.3,'rad'),/已开启/);
 assert.ok(focus.at(556.367,'rad').casts.some(c=>c.key===split&&c.toggle===16));
 assert.doesNotMatch(card(focus,medusa,556.367,'rad'),/已开启/);
 focus.index.p.overrides['skill:'+split]=false;
 assert.ok(!focus.at(551.8,'rad').casts.some(c=>c.key===split));
 assert.match(card(focus,medusa,553.3,'rad'),/已开启/);
 assert.equal(focus.at(552.56,'dire').toggles.length,0);
 assert.equal(focus.at(556.367).toggles.length,0);
 const w=setup(doctor),slot=w.slot('witch_doctor');
 assert.match(card(w,slot,882),/已开启 · 自身生效/);
 assert.equal((card(w,slot,882).match(/class="statusIcon /g)||[]).length,1);
 assert.ok(w.at(880.467).casts.some(c=>c.key===restore&&c.toggle===8));
 assert.ok(w.at(885.733).casts.some(c=>c.key===restore&&c.toggle===16));
 for(const t of [882,885.732,885.733,886.199]){
  assert.ok(!w.at(t).toggles.some(c=>c.key===restore));
  assert.ok(!w.at(t).badges.get(slot)?.some(m=>m.key===states[restore]));
 }
 assert.equal(w.at(885.733).toggles.length,0);
 assert.doesNotMatch(card(w,slot,886),/已开启/);
 assert.match(card(w,slot,886.199),/witch_doctor_voodoo_restoration/);
 assert.doesNotMatch(card(w,slot,886.2),/witch_doctor_voodoo_restoration/);
 const automatic=structuredClone(doctor);automatic.battle.casts.pop();
 assert.equal(setup(automatic).at(885.733).toggles.length,0);
 const shown=d=>setup(d).run('statuses').flat().filter(s=>s.skill===split&&s.switchSerial!=null).length;
 assert.equal(shown(archer),1,'split state evidence is still preserved');
 for(const mutate of [
  d=>d.mapBuild='dota_v7058',d=>d.battle.links.splice(0),d=>d.battle.links[0][6]++,
  d=>d.battle.links[0][7]++,d=>d.battle.links[0][11]++,d=>d.battle.links[0][4]=1,
  d=>d.battle.links[0][2]=0,d=>d.battle.links[0][3]++,d=>d.battle.links[0][5]=0,
  d=>d.battle.links[0][0]+=130,d=>d.battle.casts[0][10]|=32,
  d=>d.battle.casts.push(d.battle.casts[0]),d=>d.battle.links.push(d.battle.links[0])
 ]){
  const d=structuredClone(archer);mutate(d);assert.equal(shown(d),0,mutate.toString());
 }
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
 const owners=new Set(Object.values(states)),history=m.run('statuses').flat().filter(s=>s.switchSerial!=null);
 for(const s of history){
  const v=bySerial.get(s.switchSerial),l=entries.get(s.switchSerial),k=s.skill,j=s.target,r=row(k,j);
  const tag=d.id+' '+s.kind+' '+s.switchSerial,from=ms(s.from),end=ms(s.end);
  assert.ok(l&&v&&!serials.has(v.serial),tag);serials.add(v.serial);
  assert.deepEqual([v.kind,v.slot,v.parent,v.caster,v.button,v.aura],[states[k],j,l[6],l[6],l[11],0],tag);
  assert.equal(l[6],l[7],tag);assert.equal(b.names[l[8]],k,tag);
  assert.ok(Math.abs(from-v.from)<=70,tag+' activation');
  r[0]++;
  if(s.openingSwitch){
   assert.equal(from,0,tag);assert.equal(v.from,0,tag);assert.equal(s.switchCast,null,tag);
   r[1]++;
  }else{
   const c=b.casts[s.switchCast];
   assert.deepEqual([c[0],b.names[c[1]],c[2],c[5],c[6],c[8],c[10]&24],[from,k,j,v.caster,v.button,v.tick,8],tag);
   assert.ok(!paired.has(s.switchCast),tag);paired.add(s.switchCast);
   r[2]++;if(c[10]&1)r[3]++;
  }
  if(v.end==null){
   assert.equal(end,ms(d.duration)+1,tag);r[4]++;
  }else{
   const delta=Math.abs(v.end-end);
   assert.ok(delta<=70,tag+' removal '+v.end+' '+end);
   r[5]++;r[6]=Math.max(delta,r[6]);
   const closing=b.casts.some(c=>b.names[c[1]]===k&&c[2]===j&&(c[10]&24)===16&&c[5]===v.caster&&
    (c[6]===v.button||!c[6])&&Math.abs(c[0]-end)<=70);
   if(!closing)r[7]++;
  }
  const own=d.teams[j]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
  const start=from+(s.openingSwitch?0:760);
  const pin=(t,side)=>m.at(t/1000,side).toggles.some(x=>x.actor===j&&x.key===k&&x.cast===s.switchCast);
  if(start>0)assert.ok(!pin(start-1,'all'),tag+' early');
  assert.ok(!pin(end,'all'),tag+' late');
  if(start<end){
   for(const t of [start,Math.floor((start+end)/2),end-1]){
    const live=m.index.alive(j,t);
    assert.equal(pin(t,'all'),k!==split&&k!==restore&&live,tag+' observer '+t);
    assert.equal(pin(t,own),k!==split&&k!==restore&&live,tag+' own '+t);
    assert.ok(!pin(t,enemy),tag+' opponent '+t);
    assert.ok(!m.at(t/1000,enemy).badges.get(j)?.some(x=>x.key===s.kind),tag+' hidden state');
    r[8]++;
   }
  }
  r[9]=Math.max(r[9],Math.abs(v.from-from));
 }
 for(const v of bySerial.values())if(owners.has(v.kind)&&v.caster===v.parent&&v.aura===0)
  assert.ok(serials.has(v.serial),d.id+' raw serial '+v.serial+' '+v.kind);
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(!Object.hasOwn(states,k)||c[2]<0||c[10]&32)continue;
  if((c[10]&24)===8)assert.ok(paired.has(i),d.id+' missing '+k+' '+i);
  if((c[10]&24)===16){
   const r=row(k,c[2]);r[10]++;
   if(!c[6])r[11]++;
   assert.ok(m.at(c[0]/1000).casts.some(x=>x.cast===i&&x.toggle===16),d.id+' close '+i);
   assert.ok(!m.at(c[0]/1000).toggles.some(x=>x.key===k&&x.actor===c[2]),d.id+' lingering '+i);
  }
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
