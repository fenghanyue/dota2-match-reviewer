// Compare selected-hero packets with the frames and cast index used by the player.
// node --expose-gc scripts/test-battle-edda.cjs packet-dir out.tsv export-dir [...]
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const {checks}=require('./fifth-level.cjs');
const hero='winter_wyvern',book='eldwurms_edda',skills=['arctic_burn','splinter_blast','cold_embrace'].map(k=>hero+'_'+k);
const header='比赛 英雄槽 英雄句柄 先天句柄 书句柄 开局物品栏 核对帧数 离栏毫秒 总智力变化前 总智力变化后 所选技能 升级毫秒 原等级 新等级 已用点数变化 首次可见等级变化毫秒 五级施放 首次五级施放毫秒'.split(' ');
function measure(d,source,open=load){
 const {at,run,slot}=open(d),j=slot(hero),b=d.battle;
 assert.ok(j>=0,d.id);
 const rows=source.trim().split('\n').map(line=>{
  const [id,tick,ms,owner,unit,level,total,left,pos,item,innate,rank,a,s,c,base,int]=line.split('\t').map(Number);
  assert.ok(String(id)===String(d.id)&&owner===j&&rank===1&&total>=left&&left>=0&&base>0&&int>0,d.id);
  return {tick,ms,unit,level,spent:total-left,pos,item,innate,ranks:[a,s,c],int};
 });
 const first=rows[0];
 assert.ok(first.ms===0&&first.pos===16&&first.item>0&&first.unit>0&&first.innate>0,d.id);
 rows.forEach((r,i)=>{
  assert.ok(!i||r.tick>rows[i-1].tick,d.id);
  assert.ok(r.unit===first.unit&&r.innate===first.innate&&r.item===(r.pos<0?-1:first.item),d.id);
 });
 const loss=rows.findIndex(r=>r.pos<0);
 assert.ok(loss<0||rows.slice(loss).every(r=>r.pos===-1),d.id+' book returned');
 // Only compare the same tick. A frame recorded after the raw packet may
 // legitimately be the first one that shows the new level in the hero sheet.
 let p=0,checked=0;
 for(const [tick,,heroes] of d.frames){
  while(p+1<rows.length&&rows[p+1].tick<=tick)p++;
  const r=rows[p],h=heroes[j],msg=d.id+' at '+tick;
  assert.ok(h&&tick>=r.tick,msg);
  const pos=h[19]?.includes(book)?16+h[19].indexOf(book):h[8].indexOf(book);
  assert.equal(pos,r.pos,msg+' item');
  assert.equal(h[6],r.level,msg+' hero level');
  for(const [k,name] of skills.entries())assert.equal(h[9].find(x=>x[0]===name)?.[1],r.ranks[k],msg+' '+name);
  checked++;
 }
 const prefix=[d.id,j,first.unit,first.innate,first.item,first.pos,checked];
 const fifth=[],map=checks(d,at);
 run('BattleIndex.select(battle.p,"skill","all")');
 for(const [i,c] of b.casts.entries()){
  const key=b.names[c[1]];
  assert.ok(![hero+'_'+book,'item_'+book].includes(key),d.id+' unexpected cast');
  if(c[2]!==j||!skills.includes(key)||c[9]!==5)continue;
  assert.equal(c[5],first.unit);
  if(key===skills[0]||key===skills[1])map.cast(i,c,key);
  else{
   const visible=ms=>at(ms/1000).casts.some(a=>a.cast===i&&a.actor===j&&a.key===key);
   assert.ok(!visible(c[0]-1)&&visible(c[0]),d.id+' level five at '+c[0]);
  }
  fifth.push([key,c[0]]);
 }
 map.finish();
 if(loss<0){
  assert.equal(fifth.length,0,d.id);
  return [...prefix,-1,-1,-1,'保留至终场',-1,-1,-1,-1,-1,0,-1];
 }
 const before=rows[loss-1],lost=rows[loss];
 const k=rows.findIndex((r,i)=>i>=loss&&r.ranks.some((v,n)=>v!==before.ranks[n]));
 assert.ok(k>=loss,d.id+' no following skill increase');
 const raised=rows[k],n=raised.ranks.findIndex((v,i)=>v===before.ranks[i]+1),key=skills[n];
 assert.ok(key&&raised.ranks.every((v,i)=>i===n||v===before.ranks[i]),d.id);
 assert.ok(rows.slice(loss,k+1).every(r=>r.spent===before.spent),d.id+' paid point');
 assert.ok(!d.skillUpgrades.some(u=>u[2]===j&&u[3]===key&&u[0]>=lost.tick&&u[0]<=raised.tick));
 assert.ok(fifth.length&&fifth.every(([name,ms])=>name===key&&ms>=raised.ms),d.id);
 const frame=d.frames.findIndex(f=>f[0]>=raised.tick);
 assert.ok(frame>0,d.id);
 for(const [i,want] of [[frame-1,before.ranks[n]],[frame,raised.ranks[n]],[frame-1,before.ranks[n]]]){
  const shown=run('idx='+i+'; observedHero('+j+',frames[idx][2]['+j+']).shown');
  assert.equal(shown[9].find(x=>x[0]===key)[1],want,d.id+' seek');
 }
 return [...prefix,lost.ms,before.int,lost.int,key,raised.ms,before.ranks[n],raised.ranks[n],raised.spent-before.spent,
  Math.round(d.frames[frame][1]*1000),fifth.length,Math.min(...fifth.map(r=>r[1]))];
}
function main(raw,out,...dirs){
 const output=[header];
 for(const file of fs.readdirSync(raw).filter(f=>/^\d+\.tsv$/.test(f)).sort()){
  const id=path.basename(file,'.tsv');
  const files=dirs.map(dir=>path.join(dir,id+'.json')).filter(f=>fs.existsSync(f));
  assert.equal(files.length,1,id+' needs one export');
  const row=measure(JSON.parse(fs.readFileSync(files[0],'utf8')),fs.readFileSync(path.join(raw,file),'utf8'));
  assert.equal(String(row[0]),id);
  assert.equal(row.length,header.length);
  output.push(row);
  console.log(id,'verified',row[6],'frames');
  global.gc?.();
 }
 assert.equal(output.length,10,'expected all nine Winter Wyvern matches');
 fs.writeFileSync(out,output.map(row=>row.join('\t')+'\n').join(''));
}
if(require.main===module)main(...process.argv.slice(2));
module.exports={measure,main,header};
