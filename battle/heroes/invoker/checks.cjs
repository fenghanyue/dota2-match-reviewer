// With no arguments exercise the player offline. With an export and the
// InvokerAudit output also compare the primary hero's serials and spell slots.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const skills=['invoker_quas','invoker_wex','invoker_exort','invoker_invoke'];
const kind=k=>'modifier_'+k+'_instance';
const glyph=k=>'QWER'[skills.indexOf(k)];
const orbString=rows=>rows.map(o=>o.orb).join('');
const buttons=(model,j,t,side='all')=>model.run('view="'+side+'";seekTime='+t+';statusIcons('+j+')');
const readSlots=model=>model.run('(j,time)=>{const frame=frames[frameIndex(frames,time)];'+
 'return invokedSkills(j,frame[2][j][9],frame[0],time,true).slice(3,5).map(r=>r[0]).join("/")}');
const spells=(model,side,t)=>model.at(t,side).casts.filter(x=>x.key===skills[3]);
function fixture(steps){
 const events=[],casts=[],orbs=[],hero='invoker',empty='invoker_empty';
 const slots=[...skills.slice(0,3),empty+'1',empty+'2',skills[3]].map(k=>[k,1,0]);
 const row=[10000,15000,100,100,100,100,1,15,[],slots];
 for(const [tick,ms,keys] of steps)for(const letter of keys){
  const n='QWER'.indexOf(letter),key=skills[n];
  if(ms>=0){
   events.push([tick,ms/1000,'ability',hero,null,key,null,null,null,null,15,null]);
   casts.push([ms,n,0,-1,15,500,600+n,0,tick,1,0,8,0,10000,15000,tick]);
  }
  if(letter==='R')continue;
  const log=(op,k)=>events.push([tick,ms/1000,'modifier_'+op,hero,hero,kind(k),0,-1,null,k,15,null]);
  if(orbs.length===3)log('remove',orbs.shift());
  log('add',key);orbs.push(key);
 }
 return {id:'123',duration:2734.267,mapBuild:'dota_v7053',heroNames:[hero],teams:[2],events,
  frames:[[6940,0,[row]]],battle:{version:1,names:skills,casts,paths:[[]],life:[[0,1]],
  moves:[],flights:[],globals:[],channels:[],regions:[],hits:[],links:[]}};
}
function tests(){
 // From 9165034472. The pregame modifiers precede the battle cast list.
 const steps=[[4378,-85400,'E'],[4384,-85233,'E'],[4388,-85100,'E'],[8338,46600,'Q'],
  [8354,47100,'E'],[8358,47267,'E'],[8368,47600,'R'],[81760,2493967,'Q'],
  [81764,2494100,'Q'],[81766,2494200,'W'],[81768,2494267,'RE']];
 const d=fixture(steps),model=load(d),{run,index}=model,slots=readSlots(model);
 const live=t=>orbString(run('statuses[0]').filter(o=>o.from<=t&&t<o.end));
 const card=(t,side)=>buttons(model,0,t,side);
 assert.equal(live(0),'EEE');
 assert.equal((card(0).match(/class="statusIcon orb"/g)||[]).length,3);
 assert.equal(live(46.599),'EEE');assert.equal(live(46.6),'EEQ');
 assert.equal(live(47.1),'EQE');assert.equal(live(47.267),'QEE');
 assert.doesNotMatch(card(47.599),/上次祈唤/);
 const before=card(47.6);
 assert.match(before,/上次祈唤 · 冰火火/);
 assert.equal(spells(model,'all',47.6).length,0,'keep noisy casts opt-in');
 index.p.skillMode='all';
 const result=(t,side='all')=>spells(model,side,t).at(-1)?.invoked;
 assert.equal(result(47.599),undefined);
 assert.equal(result(47.6),'invoker_forge_spirit');
 assert.equal(result(48.359),'invoker_forge_spirit');
 assert.equal(result(48.36),undefined);
 assert.equal(result(2494.267),'invoker_ghost_walk');
 assert.equal(live(2494.267),'QWE');
 assert.equal(live(d.duration),'QWE');
 assert.equal(slots(0,2494.267),'invoker_ghost_walk/invoker_forge_spirit');
 assert.match(card(2494.267,'rad'),/上次祈唤 · 冰冰雷/);
 assert.equal(result(2494.267,'rad'),'invoker_ghost_walk');
 assert.equal(spells(model,'dire',2494.267).length,1);
 assert.equal(result(2494.267,'dire'),undefined);
 assert.doesNotMatch(card(2494.267,'dire'),/上次祈唤|ghost.walk/);
 assert.equal(card(47.6),before,'rewind');
 assert.equal(slots(0,47.599),'invoker_empty1/invoker_empty2');
 assert.equal(slots(0,47.6),'invoker_forge_spirit/invoker_empty1');
 assert.equal(run('frames[0][2][0][9][3][0]'),'invoker_empty1','snapshot is immutable');
 // A combat log timestamp can fall on either side of the snapshot in
 // the same packet. A future change must be hidden even on a visible enemy.
 const early=fixture(steps);
 const later=structuredClone(early.frames[0][2]);
 later[0][9][3]=['invoker_forge_spirit',1,0];
 later[0][9][4]=['invoker_empty1',0,0];
 early.frames.push([8368,47.567,later]);
 const ahead=load(early);
 assert.equal(readSlots(ahead)(0,47.599),'invoker_empty1/invoker_empty2');
 assert.equal(ahead.run('invokedSkills(0,frames[1][2][0][9],8368,47.599,false).length'),4);
 assert.equal(ahead.run('invokedSkills(0,frames[1][2][0][9],8368,47.600,false).length'),6);
 const missing=fixture([[1,-10,'EEE'],[2,20,'Q'],[3,30,'R']]);
 missing.events.splice(4,2);
 assert.equal(load(missing).run('invocations.byCast.size'),0);
 // Four casts in one clock sample (9166828402) and repeated Invoke with
 // two distinct timestamps in one packet (9168299909).
 const four=load(fixture([[1,-10,'WWW'],[74464,2206167,'QEEE']]));
 const q=four.run('statuses[0]').find(o=>o.orb==='Q');
 assert.equal(q.from,q.removed);assert.equal(q.from,q.end);
 assert.equal(orbString(four.run('statuses[0]').filter(o=>o.end>2206.167)),'EEE');
 const twice=load(fixture([[1,-10,'WWW'],[80256,2476034,'R'],[80256,2476067,'R']]));
 twice.index.p.skillMode='all';
 assert.equal(spells(twice,'all',2476.066).length,1);
 assert.equal(spells(twice,'all',2476.067).length,2);
 assert.equal(readSlots(twice)(0,2476.067),'invoker_emp/invoker_empty1');
 const recipes={QQQ:'cold_snap',QQW:'ghost_walk',QQE:'ice_wall',WWQ:'tornado',WWE:'alacrity',
  WWW:'emp',EEQ:'forge_spirit',EEW:'chaos_meteor',EEE:'sun_strike',EWQ:'deafening_blast'};
 for(const [keys,key] of Object.entries(recipes)){
  const m=load(fixture([[1,1,keys],[2,2,'R']]));
  assert.equal(m.run('invocations.byCast.get(3)'),'invoker_'+key);
 }
 for(const mutate of [
  d=>delete d.battle,d=>delete d.mapBuild,d=>d.mapBuild='dota_v7058',
  d=>d.battle.casts[0][10]=1,d=>d.battle.casts[2][10]=32,d=>d.battle.casts[3][6]=0,
  d=>d.battle.casts[1][8]++,d=>d.battle.casts[1][0]++,d=>d.battle.casts[2][5]++,d=>d.events[1][4]='rubick',
  d=>d.events[1][9]='invoker_wex',d=>d.events[1][11]=true,d=>d.events.splice(1,1)
 ]){
  const sample=fixture([[1,1,'Q'],[2,2,'E'],[3,3,'W'],[4,4,'R']]);
  mutate(sample);
  const m=load(sample);
  assert.ok(!m.run('invocations?.byCast.size'),String(mutate));
  assert.doesNotMatch(buttons(m,0,1),/上次祈唤/);
 }
 console.log('PASS Invoker · ten spells, identical orbs, packet order, slot changes, visibility and rewind');
}

function verify(d,raw){
 const j=d.heroNames.indexOf('invoker'),b=d.battle,model=load(d),{index,run}=model;
 assert.ok(j>=0&&run('invocations')?.slot===j,d.id);
 const side=d.teams[j]===2?'rad':'dire',enemy=side==='rad'?'dire':'rad';
 const statuses=run('statuses['+j+']').filter(o=>o.orb),read=readSlots(model);
 const byCast=new Map(statuses.filter(o=>o.cast!=null).map(o=>[o.cast,o]));
 const queue=statuses.filter(o=>o.from<0&&o.end>0);
 const ticks=new Map(),row=t=>{
  if(!ticks.has(t))ticks.set(t,{calls:[]});
  return ticks.get(t);
 };
 for(const line of raw.trim().split(/\r?\n/)){
  const [tick,owner,...fields]=line.split(' '),state=row(+tick);
  const slots=fields.slice(0,6).map(v=>v.split(':')),orbs=fields.slice(6).map(v=>v.split(':'));
  for(const [n,i] of [0,1,2,5].entries())assert.equal(slots[i][1],skills[n]);
  for(const [,ability,modifier] of orbs)assert.ok(slots.some(([id,key])=>id===ability&&kind(key)===modifier));
  state.raw={owner:+owner,slots,orbs};
 }
 for(const [i,c] of b.casts.entries()){
  const key=b.names[c[1]];
  if(skills.includes(key))row(c[8]).calls.push({i,c,key});
 }
 const stats={match:d.id,build:d.mapBuild,opening:orbString(queue)||'—',Q:0,W:0,E:0,R:0,packets:0,mixed:0,
  multiple:0,changed:0,repeated:0,wrongIfFinal:0,temporaryFourth:0,zeroLength:0,bridged:0,early:0};
 const sorted=[...ticks.keys()].sort((a,b)=>a-b);
 assert.equal(sorted[0],d.startTick);assert.equal(sorted.at(-1),d.endTick);
 index.p.skillMode='all';
 const first=run('(j,time)=>frames[frameIndex(frames,time)][2][j][9][3][0]');
 let state,expected,serials=[],pending;
 for(const tick of sorted){
  const {raw,calls}=row(tick),where=d.id+'@'+tick;
  state=raw||state;
  const {owner,slots,orbs}=state;
  const actual=slots.slice(3,5).map(v=>v[1]),invokes=[];
  if(!expected)expected=actual;
  let n=0;
  for(const {i,c,key} of calls){
   const ms=c[0],t=ms/1000,letter=glyph(key);
   assert.equal(c[2],j);assert.equal(c[5],owner);
   assert.ok(slots.some(([id,k])=>+id===c[6]&&k===key),where);
   stats[letter]++;
   if(letter==='R'){
    const cast=(t,side)=>spells(model,side,t).find(x=>x.cast===i);
    assert.ok(!cast((ms-1)/1000,'all'),where);
    assert.equal(read(j,(ms-1)/1000),expected.join('/'),where+' before '+ms);
    const result=cast(t,'all')?.invoked;
    assert.ok(result,where);assert.equal(cast(t,side)?.invoked,index.alive(j,ms)?result:undefined,where);
    assert.equal(cast(t,enemy)?.invoked,undefined,where);
    invokes.push(orbString(queue).split('').sort().join(''));
    if(result===expected[0])stats.repeated++;
    else{
     if(first(j,(ms-1)/1000)===result)stats.early++;
     stats.changed++;expected=[result,expected[0]];
    }
    if(first(j,t)!==result)stats.bridged++;
    assert.equal(read(j,t),expected.join('/'),where+' @ '+ms);
   }else{
    const status=byCast.get(i);
    assert.ok(status,where+' '+i);
    assert.equal(status.from,t);assert.equal(status.kind,kind(key));
    assert.equal(status.actor,'invoker');assert.equal(status.orb,letter);
    if(queue.length===3){
     const old=queue.shift();
     assert.equal(old.removed,t,where);assert.equal(old.end,t,where);
     if(old.from===t)stats.zeroLength++;
    }
    queue.push(status);n++;
   }
  }
  assert.deepEqual(actual,expected,where+' ability slots');
  // The server can retain the displaced oldest serial for one extra
  // packet. Require the release to be observed and all younger serials
  // to agree; never count a level change as a newly cast orb.
  if(pending){
   assert.ok(!orbs.some(r=>r[0]===pending),where);
   pending=null;
  }
  if(orbs.length>3){
   assert.equal(orbs.length,4);
   assert.equal(orbs[0][0],serials[0]);
   pending=orbs[0][0];stats.temporaryFourth++;
  }
  const current=orbs.slice(-3);
  assert.equal(current.map(r=>r[2]).join('/'),queue.map(o=>o.kind).join('/'),where+' orb order');
  const ids=current.map(r=>r[0]);
  if(tick!==d.startTick)assert.deepEqual(ids.slice(0,Math.max(0,ids.length-n)),serials.slice(Math.max(0,n+serials.length-3)),where+' serials');
  serials=ids;
  if(calls.length){
   stats.packets++;
   if(n&&invokes.length)stats.mixed++;
   if(n>1)stats.multiple++;
   stats.wrongIfFinal+=invokes.filter(orb=>orb!==orbString(queue).split('').sort().join('')).length;
  }
 }
 assert.ok(!pending);
 assert.equal(byCast.size,stats.Q+stats.W+stats.E);
 assert.equal(run('invocations.byCast.size'),stats.R);
 assert.equal(queue.length,3);
 assert.ok(queue.every(o=>o.end>d.duration&&o.removed==null));
 return stats;
}
async function main([file,log,...inputs]){
 if(!file)return tests();
 if(file!=='--table')return console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(file)),fs.readFileSync(log,'utf8'))));
 assert.ok(inputs.length);
 const columns={match:'比赛',build:'构建',opening:'开局',Q:'冰',W:'雷',E:'火',R:'祈唤',packets:'施放帧',mixed:'同帧切球与祈唤',
  multiple:'同帧多次切球',changed:'首格改变',repeated:'首格重复',wrongIfFinal:'按帧末会误判',
  temporaryFourth:'旧球延迟移除',zeroLength:'同刻替换',bridged:'快照滞后',early:'快照提前'};
 console.log(Object.values(columns).join('\t'));
 for(const f of inputs.sort()){
  const d=JSON.parse(fs.readFileSync(f));
  const result=verify(d,fs.readFileSync(log+'/'+d.id+'.out','utf8'));
  console.log(Object.keys(columns).map(k=>result[k]).join('\t'));
  await new Promise(resolve=>setImmediate(resolve));
 }
}

module.exports={verify};

function runFromCli(){
 main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
