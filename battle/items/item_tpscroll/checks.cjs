// Cross-check actual TP scroll uses, channel state, arrivals and both teams.
// node --expose-gc scripts/test-battle-teleports.cjs out.tsv dir [file-or-dir ...]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const key='item_tpscroll',modifier='modifier_teleporting';
const header=['比赛','施放','有引导','唯一状态','起点差超过70毫秒','双边移除','终点差超过70毫秒','有标准时长',
 '有目的地','仅按施放算提前','其中有位移','核对状态后提前','有位移','提前但有位移','落点差大于1','最大落点差','最长引导毫秒','首次缺引导毫秒','首次提前结束毫秒','首次位移毫秒',
 '同帧补回','补回有位移','最大补回时差毫秒','首次补回施放毫秒','首次终场截断施放毫秒','终场仍在引导'];
function measure(d){
 const {at,index,run}=load(d),b=d.battle,api=run('BattleIndex');
 api.select(index.p,'item','all');
 const uses=b.casts.map((c,i)=>b.names[c[1]]===key?i:-1).filter(i=>i>=0);
 const owned=rows=>{
  const out=new Map();
  for(const r of rows)if(b.names[b.casts[r[2]][1]]===key){
   assert.ok(!out.has(r[2]),d.id+' duplicate TP record for '+r[2]);
   out.set(r[2],r);
  }
  return out;
 };
 const channels=owned(b.channels),moves=owned(b.moves);
 const links=b.links.filter(r=>b.names[r[2]]===modifier);
 let matched=0,late=0,ended=0,endLate=0,normal=0,placed=0,shortByCast=0,shortWithMove=0,early=0,both=0,offset=0,max=0,longest=0;
 let clipped=0,clippedAt,missingAt,earlyAt,moveAt,recoveredAt,recovered=0,recoveredMoves=0,maxDelay=0;
 for(const i of uses){
  const c=b.casts[i],h=channels.get(i),m=moves.get(i),msg=d.id+' TP at '+c[0];
  const scene=(ms,side='all')=>at(ms/1000,side);
  const channel=s=>s.channels.find(a=>a.cast===i);
  const move=s=>s.moves.find(a=>a.cast===i);
  const before=scene(c[0]-1);
  assert.ok(!channel(before)&&!move(before),msg+' early cue');
  const start=scene(c[0]);
  assert.ok(start.casts.some(a=>a.cast===i&&a.item&&a.key===key),msg+' use');
  if(!h){
   missingAt=Math.min(missingAt??Infinity,c[0]);
   assert.ok(!m&&!channel(start),msg+' missing channel');
   continue;
  }
  const [from,end,,duration,handle,x,y]=h;
  assert.ok(from>=c[0]&&end>from,msg+' timing');
  const delayed=h[7]===-2,terminal=h[7]===-3;
  if(delayed){
   assert.ok(from>c[0]+200&&h[8]===c[8]&&handle===c[6],msg+' same packet');
   assert.ok(!channel(start)&&!channel(scene(from-1)),msg+' early destination');
   for(const side of ['rad','dire'])assert.ok(!channel(scene(from-1,side)),msg+' early team cue');
   recovered++;
   if(m)recoveredMoves++;
   recoveredAt=Math.min(recoveredAt??Infinity,c[0]);
   maxDelay=Math.max(maxDelay,from-c[0]);
  }else if(terminal){
   clipped++;
   clippedAt=Math.min(clippedAt??Infinity,c[0]);
   assert.equal(end,Math.round(d.duration*1000)+1,msg+' match cutoff');
   assert.ok(!m&&handle===c[6]&&h[8]===c[8]&&x>0&&y>0,msg+' incomplete teleport');
   if(from>c[0])assert.ok(!channel(scene(from-1)),msg+' premature destination');
  }else assert.equal(from,c[0],msg+' unaccounted delay');
  const hasDest=x>0&&y>0;
  if(duration>0)normal++;
  if(hasDest)placed++;
  longest=Math.max(longest,end-from);
  const ls=links.filter(l=>l[6]===c[5]&&l[11]===handle&&l[11]===c[6]&&l[11]>0&&l[11]<16777215&&
   Math.abs(l[0]-from)<=200);
  if(delayed){
   assert.equal(ls.length,1,msg+' ambiguous recovered TP');
   const l=ls[0];
   assert.deepEqual([l[0],l[1],l[5],l[7],l[10]],[from,c[2],h[9],c[5],duration],msg+' modifier');
   assert.ok(hasDest&&duration>0,msg+' recovered destination');
  }
  if(terminal){
   assert.equal(ls.length,1,msg+' terminal modifier');
   const l=ls[0];
   assert.deepEqual([l[1],l[5],l[7],l[9],l[10]],[c[2],h[9],c[5],-1,duration],msg+' live self modifier');
   assert.equal(from,Math.max(l[0],c[0]));
   assert.ok(end-l[0]<=duration,msg+' overlong channel at cutoff');
  }
  if(ls.length===1){
   matched++;
   if(Math.abs(ls[0][0]-from)>70)late++;
   if(ls[0][9]>=0){
    ended++;
    if(Math.abs(ls[0][9]-end)>70)endLate++;
   }
  }
  const short=duration>0&&end-from<duration-80;
  if(!terminal&&duration>0&&end-c[0]<duration-80){shortByCast++;if(m)shortWithMove++}
  const expected=hasDest?[x,y]:null;
  const atEnd=scene(end);
  for(const t of [from,end-1]){
   const all=t===c[0]?start:scene(t),ch=channel(all);
   assert.ok(ch&&!ch.interrupted&&ch.elapsed===t-from&&ch.normal===duration,msg+' active');
   assert.deepEqual(ch.dest?[...ch.dest]:null,expected,msg+' destination');
   assert.equal(!!ch.truncated,terminal&&t===end-1,msg+' cutoff sign');
   assert.ok(!move(all),msg+' arrival before channel end');
   for(const [side,team] of [['rad',2],['dire',3]]){
    const s=scene(t,side),cue=channel(s);
    assert.ok(!move(s),msg+' early team movement');
    if(d.teams[c[2]]===team){
     assert.ok(cue,msg+' missing own channel');
     assert.deepEqual(cue.dest?[...cue.dest]:null,expected,msg+' own destination');
    }else assert.ok(!cue?.dest,msg+' hidden destination');
   }
  }
  const stopped=!!channel(atEnd)?.interrupted;
  if(terminal){
   assert.ok(!stopped&&!move(atEnd),msg+' clipped channel has no recorded result');
  }else if(stopped){
   early++;earlyAt=Math.min(earlyAt??Infinity,from);
   assert.ok(short&&!m,msg+' arrival labelled early');
   assert.equal(ls.length,1,msg+' early end without a unique matching modifier');
   assert.ok(ls[0][10]===duration&&end-ls[0][0]<duration-80,msg+' modifier completed');
  }else if(short&&ls.length===1&&ls[0][10]===duration&&ls[0][0]<=end){
   assert.ok(end-ls[0][0]>=duration-80,msg+' missing early end');
  }
  assert.ok(!channel(atEnd)||stopped,msg+' stale channel');
  assert.equal(!!move(atEnd),!!m,msg+' arrival');
  if(m){
   moveAt=Math.min(moveAt??Infinity,from);
   if(stopped)both++;
   assert.ok(m[0]===end&&m[1]===end&&m[3]===c[2]&&hasDest,msg+' move identity');
   const delta=Math.hypot(m[6]-x,m[7]-y);
   max=Math.max(delta,max);
   if(delta>1)offset++;
   assert.ok(delta<302&&Math.hypot(m[6]-m[4],m[7]-m[5])>298,msg+' arrival distance');
   assert.deepEqual([...move(atEnd).dest],m.slice(6,8),msg+' end point');
  }
  for(const [side,team] of [['rad',2],['dire',3]])
   assert.equal(!!move(scene(end,side)),!!m&&d.teams[c[2]]===team,msg+' team arrival');
 }
 return [d.id,uses.length,channels.size,matched,late,ended,endLate,normal,placed,shortByCast,shortWithMove,early,moves.size,both,offset,
  moves.size?max.toFixed(3):'',longest,missingAt??'',earlyAt??'',moveAt??'',recovered,recoveredMoves,maxDelay,recoveredAt??'',clippedAt??'',clipped];
}
async function main(out,...paths){
 if(!out||!paths.length)throw Error('Usage: node scripts/test-battle-teleports.cjs out.tsv export-dir ...');
 const files=paths.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(k=>/^\d+\.json$/.test(k)).map(k=>path.join(p,k)):[p]);
 const output=[header],seen=new Set();
 for(const file of files.sort((a,b)=>path.basename(a).localeCompare(path.basename(b)))){
  const row=measure(JSON.parse(fs.readFileSync(file,'utf8')));
  assert.ok(!seen.has(row[0]),'duplicate replay '+row[0]);seen.add(row[0]);
  output.push(row);
  if(process.env.REPLAY_AUDIT_VERBOSE)console.log(row.join('\t'));
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
 }
 assert.ok(seen.size>0);
 fs.writeFileSync(out,output.map(row=>row.join('\t')).join('\n')+'\n');
 console.log('PASS',seen.size,'replays with TP channel boundaries, endpoints and team views');
}

module.exports={measure};

function runFromCli(){
 main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
