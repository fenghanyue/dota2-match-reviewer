// Compare two independent parses of the same DEM. The generic run should
// retain every successful cast and every public event even with exceptions off.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [normal,disabled,out,only='*']=process.argv.slice(2);
if(!out)throw Error('node scripts/compare-battle-rules.cjs normal-dir disabled-dir report.tsv [disabled-name]');
const read=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file)));
const columns=['施放','区域','尺寸','波次','弹道段','位移','引导','命中','假腿属性','矢量','跟随','躲避','预警','瞬发','曲线','分身状态','已关联弹道段','直线宽度','独立触发'];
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
 for(const r of b.moves)add(name(r[2]),5);
 for(const r of b.channels)add(name(r[2]),6);
 for(const r of b.hits)add(b.names[r[1]],7);
 return lookup;
}
function compare(file){
 const a=read(normal,file),b=read(disabled,file);
 for(const k of ['id','mapBuild','duration','startTick','endTick','events','objectives','teams','heroNames','scores'])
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
