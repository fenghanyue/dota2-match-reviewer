// Compare two independent parses of the same DEM. The generic run should
// retain every successful cast and every public event even with exceptions off.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [normal,disabled,out,only='*']=process.argv.slice(2);
if(!out)throw Error('node scripts/compare-battle-rules.cjs normal-dir disabled-dir report.tsv [disabled-name]');
const read=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file)));
const columns=['施放','区域','尺寸','波次','弹道段','位移','引导','命中','假腿属性','矢量','跟随','躲避','预警','瞬发','曲线','分身状态','已关联弹道段','直线宽度','独立触发','持续连线','其中带移动消息','本人开关状态'];
function summarize(d){
 const b=d.battle,lookup=new Map();
 const name=i=>b.names[b.casts[i]?.[1]];
 function add(k,i,n=1){
  if(!k)return;
  if(!lookup.has(k))lookup.set(k,Array(columns.length).fill(0));
  lookup.get(k)[i]+=n;
 }
 for(const [i,c] of b.casts.entries()){
  add(name(i),0);
  if(c[20]>=0)add(name(i),8);
 }
 for(const r of b.regions){
  const k=name(r[2]);
  add(k,1);add(k,2,+(r[6]>0));add(k,3,r[12].length/4);
  add(k,9,+!!(r[9]&512));add(k,10,+!!(r[9]&32));
  add(k,12,+!!((r[9]&64)&&r[10]>r[0]));add(k,13,+!!(r[9]&2048));add(k,15,+!!(r[9]&32768));
 }
 for(const r of b.flights)if(r[5]){
  const k=b.names[r[2]];
  add(k,4);add(k,16,+(r[6]>=0));
  if(r[5]===1&&r[17]===2)add(k,14);
  if(r[5]===2&&r[18]>0&&r[19]>0)add(k,17);
  if(r[5]===1&&r[15]===2)add(k,11);
 }
 for(const r of b.actions||[])if(r[5]>=2)add(b.names[r[1]],18);
 for(const r of b.connections||[]){add(name(r[2]),19);add(name(r[2]),20,+(r[8]>0))}
 for(const r of b.moves)add(name(r[2]),5);
 for(const r of b.channels)add(name(r[2]),6);
 for(const r of b.hits)add(b.names[r[1]],7);
 for(const r of b.links)if(r[6]===r[7]&&['modifier_troll_warlord_melee','modifier_medusa_split_shot',
  'modifier_voodoo_restoration_aura'].includes(b.names[r[2]]))add(b.names[r[8]],21);
 return lookup;
}
// Turning off Ancestral Spirit also removes its ownership check. An
// inherited item buff can then claim the spirit as a permanent summon.
// Count that separately only if the enabled run identifies the same
// entity and owner, with an actual active interval inside the false one.
function checkSpiritBinding(a,b,k,field,before,after){
 const spirit='elder_titan_ancestral_spirit';
 assert.ok(k.startsWith('item_')&&field==='区域'&&before>0&&after===0,'unrelated rule changed '+k);
 const regions=(d,key)=>d.battle.regions.filter(r=>d.battle.names[d.battle.casts[r[2]][1]]===key);
 const active=regions(a,spirit),claimed=regions(b,k);
 assert.equal(claimed.length,before);
 for(const row of claimed){
  const source=b.battle.casts[row[2]][5];
  assert.ok(source>0&&row[3]>0&&(row[9]&16)&&(row[9]&4096));
  assert.equal(row[1],Math.round(b.duration*1000)+1);
  assert.ok(row[7]>0&&row[1]-row[0]>row[7]);
  assert.ok(active.some(r=>r[3]===row[3]&&a.battle.casts[r[2]][5]===source&&
   a.battle.names[r[25]]==='npc_dota_elder_titan_ancestral_spirit'&&
   r[0]>=row[0]&&r[0]<r[1]&&r[1]<=row[1]),'unconfirmed spirit ownership '+k);
 }
}
function compare(file){
 const a=read(normal,file),b=read(disabled,file);
 for(const k of ['id','mapBuild','duration','startTick','endTick','events','objectives','teams','heroNames','scores','creeps'])
  assert.deepEqual(a[k],b[k],file+' '+k+' changed');
 const casts=d=>d.battle.casts.map(c=>[c[0],d.battle.names[c[1]],...c.slice(2,16)]);
 assert.deepEqual(casts(a),casts(b),file+' cast identity or source changed');
 assert.deepEqual(a.battle.globals.map(r=>r.slice(0,6)),b.battle.globals.map(r=>r.slice(0,6)),file+' global changed');
 const normalStats=summarize(a),offStats=summarize(b),diff=[];
 for(const k of [...new Set([...normalStats.keys(),...offStats.keys()])].sort()){
  const x=normalStats.get(k),y=offStats.get(k);
  for(const [i,field] of columns.entries()){
   const before=y?.[i]||0,after=x?.[i]||0;
   if(before===after)continue;
   if(only==='elder_titan_ancestral_spirit'&&k!==only){
    checkSpiritBinding(a,b,k,field,before,after);
    diff.push([a.id,only,'物品误挂游魂/'+k,before,after,after-before]);
    continue;
   }
   if(only!=='*')assert.equal(k,only,'unrelated rule changed '+k);
   diff.push([a.id,k,field,before,after,after-before]);
  }
 }
 console.log(a.id,a.battle.casts.length,'casts unchanged,',diff.length,'changed fields');
 return diff;
}
const files=fs.readdirSync(disabled).filter(f=>/^\d+\.json$/.test(f)).sort();
assert.ok(files.length);
const rows=files.flatMap(compare);
assert.ok(rows.length,'no observable differences');
if(only==='*'&&files.includes('9165034472.json')){
 for(const [k,col,n] of [['invoker_ice_wall','矢量',29],['item_blink','位移',108],['item_power_treads','假腿属性',48]])
  assert.ok(rows.some(r=>r[1]===k&&r[2]===col&&r[3]===0&&r[4]===n),k+' difference');
}
fs.writeFileSync(out,[['比赛','内部名','字段','停用','启用','差额'],...rows].map(r=>r.join('\t')).join('\n')+'\n');
