// Cross-check the published measurements without fetching private match files.
// Raw values come from the full replay pipeline in measure-battle.cjs.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../docs/battle/7.42');
const read=(file,sep='\t')=>{
 const [header,...lines]=fs.readFileSync(file,'utf8').replace(/\r?\n$/,'').split(/\r?\n/);
 const columns=header.split(sep);
 assert.equal(new Set(columns).size,columns.length,file+' duplicate columns');
 return lines.map((s,i)=>{
  const cells=s.split(sep);
  assert.equal(cells.length,columns.length,file+' line '+(i+2));
  return Object.fromEntries(columns.map((c,j)=>[c,cells[j]]));
 });
};
const report=k=>read(path.join(dir,k+'.tsv'));
const fixture=k=>read(path.join(__dirname,'fixtures/battle',k+'.csv'),',');
const by=(rows,k)=>{
 const m=new Map(rows.map(row=>[row[k],row]));
 assert.equal(rows.length,m.size,'duplicate '+k);
 return m;
};
const sum=(rows,k)=>rows.reduce((total,r)=>total+Number(r[k]),0);
const manifest=by(fixture('samples'),'id'),base=by(fixture('baseline-19'),'name');
const matches=report('matches'),ids=by(matches,'比赛'),vision=by(report('vision'),'比赛');
const diagnostics=report('unassigned'),groups=report('groups'),blind=report('blind'),fields=report('fields');
assert.equal([...manifest.values()].filter(r=>r.group==='targeted').length,30);
assert.equal([...manifest.values()].filter(r=>r.group==='validation').length,5);
assert.equal(manifest.get('9168899849').group,'validation');
assert.equal([...manifest.values()].filter(r=>r.group==='terminal').length,5);
assert.equal([...manifest.values()].filter(r=>r.group==='rare').length,2);
assert.equal([...manifest.values()].filter(r=>r.group==='confirmation').length,5);
assert.equal([...manifest.values()].filter(r=>r.group==='radius').length,5);
assert.equal(manifest.size,133);
assert.equal(ids.size,manifest.size);
assert.equal(vision.size,ids.size);
assert.equal(new Set([...manifest.values()].map(r=>r.sha256)).size,manifest.size);
assert.deepEqual([...new Set(matches.map(r=>r.构建))].sort(),[3,4,5,6,7].map(n=>'dota_v705'+n));
for(const [id,row] of manifest){
 assert.match(row.sha256,/^[a-f0-9]{64}$/);
 const m=ids.get(id),v=vision.get(id);
 assert.equal(m.分组,row.group,id);
 if(row.build)assert.equal(m.构建,row.build,id);
 assert.equal(v.构建,m.构建,id);
 assert.equal(m.地标一致,'1',id);
 assert.equal(m.异常天赋,'0',id);
 assert.ok(+m.字节>0&&+m.字节<=64*1024*1024,id);
 assert.ok(+v.采样时刻>0&&+v.公开标记检查>0&&+v.隐藏头像检查>0,id);
 for(const [k,col] of [['ability','技能日志'],['item','物品日志'],['damage','伤害日志']])
  if(row[k])assert.equal(m[col],row[k],id+' '+k);
 assert.equal(+m.技能日志 + +m.物品日志,+m.已配对 + +m.未配对,id+' denominator');
 const diag=diagnostics.filter(r=>r.比赛===id);
 for(const [k,label] of [['linearNoSpell','直线未识别'],['trackingNoSpell','追踪未识别'],['unresolvedCaster','来源未知']])
  assert.equal(sum(diag.filter(r=>r.诊断===k),'消息数'),+m[label],id+' '+k);
}
assert.equal(sum(matches,'越界存活点'),report('edges').length);
assert.ok(report('edges').every(r=>Number(Object.values(r).at(-1))<=10.5));
assert.equal(sum(groups,'局数'),matches.length);
for(const g of groups){
 const rows=matches.filter(r=>r.分组===g.分组);
 assert.equal(rows.length,+g.局数);
 assert.equal(Math.max(...rows.map(r=>+r.字节)),+g.最大字节);
 for(const k of ['技能日志','物品日志','伤害日志','未配对','额外','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段'])
  assert.equal(sum(rows,k),+g[k],g.分组+' '+k);
 assert.equal(sum(rows,'已配对'),+g.配对);
}
const reference=by(groups,'分组').get('reference'),independent=by(groups,'分组').get('blind');
assert.deepEqual(['局数','英雄数','技能日志','物品日志','伤害日志'].map(k=>+reference[k]),[19,115,34926,22398,188109]);
assert.equal(+independent.局数,10);
// Retain the first measurements before the late end-of-game log fix.
// The five rechecked fixtures are excluded from the final holdout.
const second=read(path.join(dir,'../round-2.tsv'));
assert.equal(second.length,5);
assert.equal(sum(second,'已配对'),22455);
assert.equal(sum(second,'未配对'),1);
for(const prev of second){
 const current=ids.get(prev.比赛);
 assert.equal(current.分组,'terminal');
 for(const col of ['构建','基础帧','技能日志','物品日志','伤害日志'])assert.equal(prev[col],current[col]);
 if(prev.比赛==='9166828402'){
  assert.equal(+prev.未配对,1);
  assert.equal(+current.未配对,0);
  assert.equal(+current.已配对,+prev.已配对+1);
 }
}
function compare(rows,group){
 assert.equal(sum(rows,'阵容日志'),+group.技能日志 + +group.物品日志);
 for(const [field,metric] of [['已配对','配对'],['未配对日志','未配对'],['额外选中主体','额外'],['总段','飞行段'],
  ['有区域实例','有区域实例'],['有尺寸实例','有尺寸实例'],['全部实例','全部实例'],['伤害落点','伤害落点'],['有效时段','状态时段']])
  assert.equal(sum(rows,field),+group[metric],field);
 for(const r of rows){
  assert.equal(+r.阵容日志,+r.已配对 + +r.未配对日志,r.内部名);
  assert.equal(+r.伤害落点,+r.英雄落点 + +r.非英雄落点,r.内部名);
  assert.equal(+r.独立开关与触发,+r.自动开 + +r.自动关 + +r.普攻转移 + +r.飞镖转移 + +r.普攻引雷,r.内部名);
  assert.ok(+r.有区域实例<=+r.全部实例&&+r.有尺寸实例<=+r.有区域实例,r.内部名);
  assert.ok(+r.其中已知所属英雄<=+r.非选中主体&&+r.未归属段<=+r.总段,r.内部名);
  assert.ok(+r.中心交叉数>=+r['中心偏差≥1']&&+r.尺寸对照数>=+r.尺寸不符,r.内部名);
 }
}
compare(blind,independent);
const confirmation=report('confirmation'),radius=report('radius');
compare(confirmation,by(groups,'分组').get('confirmation'));
compare(radius,by(groups,'分组').get('radius'));
// Keep the first holdout measurements separate from the updated player.
// Only inferred sizing and the independent Zeus trigger should differ.
const previous=read(path.join(dir,'../rounds-3-4.tsv'));
assert.equal(previous.length,3);
const later={blind:by(blind,'内部名'),confirmation:by(confirmation,'内部名')};
for(const prev of previous){
 const cur=later[prev.分组].get(prev.内部名);
 for(const k of ['全部实例','可显示施放','专项目标','有区域实例','总段','未归属段','伤害落点','有效时段'])
  assert.equal(cur[k],prev[k],prev.内部名+' '+k);
 if(prev.内部名==='zuus_lightning_hands'){
  assert.ok(+cur.普攻引雷>0);
  assert.equal(+cur.独立开关与触发,+prev.独立开关与触发 + +cur.普攻引雷);
 }else{
  assert.ok(+cur.有粒子尺寸实例>+prev.有粒子尺寸实例);
  assert.ok(+cur.专项符合>+prev.专项符合);
 }
}
const pairedHeroes=by(radius,'内部名');
for(const k of ['tiny_avalanche','crystal_maiden_crystal_nova']){
 const r=pairedHeroes.get(k);
 assert.ok(+r.已配对>0&&+r.有粒子尺寸实例>0&&+r.专项符合>0,k+' independent radius check');
}
compare(fields,Object.fromEntries(Object.keys(reference).map(k=>[k,sum(groups,k)])));
const historic=report('comparison');
assert.equal(base.size,602);
assert.equal(historic.length,base.size);
for(const r of historic){
 const old=base.get(r.内部名);
 assert.equal(r.原日志,old.logs);
 assert.equal(r.现日志,old.logs);
 assert.equal(+r.现日志,+r.配对 + +r.未配对);
 for(const [k,label] of [['mask','掩码'],['targets','原目标名'],['point','原候选位置'],['radius','原半径候选'],
  ['tracking','原追踪'],['linear','原直线']])assert.equal(r[label],old[k]);
}
assert.equal(sum(historic,'原日志'),57324);
assert.equal(report('unmatched').length,sum(fields,'未配对日志')+sum(fields,'额外选中主体'));
const inventory=report('inventory'),forms=report('forms'),counts=report('counts');
const heroes=by(inventory.filter(r=>r.类型==='英雄'),'内部名');
const entries=by(inventory.filter(r=>r.类型!=='英雄'),'内部名');
const versions=read(path.join(__dirname,'fixtures/battle/patches-7.42.tsv'));
const patchIndex=new Map(versions.map((p,i)=>[p.补丁,i]));
assert.equal(patchIndex.size,120);
assert.equal(versions.at(-1).补丁,'7.42a');
assert.ok(versions.every(r=>/^[a-f0-9]{64}$/.test(r.SHA256)));
const itemHistory=by(report('item-history'),'内部名'),measurements=by(fields,'内部名');
assert.equal(itemHistory.size,81);
for(const [k,r] of itemHistory){
 const item=entries.get(k);
 assert.equal(item.类型,'物品');
 assert.equal(item.结论,r.实录结论,k);
 assert.equal(item.局数,r.实录局数,k);
 assert.equal(measurements.get(k).持有局数,r.持有局数,k);
 assert.ok(patchIndex.get(r.末次移出补丁)<=patchIndex.get(r.最近条目补丁),k);
 const recorded=r.中立级别||+r.实录局数||+r.持有局数;
 assert.equal(r.复查依据,recorded?'当前中立池或实录有记录':
  r.末次移出补丁===r.最近条目补丁?'末次条目为移出':'移出后另有更新',k);
}
assert.equal(itemHistory.get('item_helm_of_the_overlord').末次移出补丁,'7.42');
assert.equal(itemHistory.get('item_chipped_vest').中立级别,'1');
const identity=report('identity');
assert.equal(identity.length,inventory.length);
assert.ok(identity.every(r=>/^[a-f0-9]{64}$/.test(r.定义摘要)));
assert.equal(heroes.size,128);
assert.equal(entries.size,fields.length);
for(const r of inventory){
 assert.ok(r.内部名&&r.来源&&r.预期表现&&r.规则&&r.理由或待查,r.内部名);
 if(r.结论==='已验证')assert.ok(+r.局数>0&&r.举例&&r.已核字段,r.内部名);
}
const cat=require('./catalog-7.42.json'),meta=require('./battle-behavior-7.42.json');
for(const k of Object.keys(cat.heroes))assert.ok(heroes.has(k),k);
// The independent raw reader includes every innate, even when a hero's
// visible skill or a passive attribute needs no hidden status in the UI.
const rawInnates=report('innates'),passives=report('innate-status');
const allInnates=Object.keys(meta).filter(k=>meta[k][2]&&entries.get(k)?.类型==='技能').sort();
assert.equal(allInnates.length,129);
assert.equal(new Set(rawInnates.map(r=>r.所属英雄)).size,128);
assert.deepEqual([...new Set(rawInnates.map(r=>r.内部名))].sort(),allInnates);
assert.equal(new Set(rawInnates.map(r=>r.比赛)).size,27);
const independentInnates=new Set(),spans=new Map();
for(const r of rawInnates){
 const id=r.比赛+'/'+r.内部名;
 assert.ok(ids.has(r.比赛)&&!independentInnates.has(id),id);
 independentInnates.add(id);
 assert.ok(!['blind','confirmation','radius'].includes(manifest.get(r.比赛).group));
 assert.equal(entries.get(r.内部名).所属英雄,r.所属英雄);
 assert.equal(+r.层数变化>0,+r.首次变化毫秒>=0,id);
 assert.equal(+r.序号数>0,+r.首次对应状态毫秒>=0,id);
 if(+r.首次对应状态毫秒>=0)assert.ok(+r.英雄句柄>0&&+r.首次采到毫秒>=0&&r.本人状态);
}
for(const r of passives){
 const k=r.内部名;
 assert.ok(ids.has(r.比赛)&&meta[k][2]&&entries.get(k).所属英雄===r.所属英雄);
 assert.ok(/^modifier_[a-z0-9_]+$/.test(r.状态名)&&+r.槽位>=0&&+r.槽位<10);
 assert.ok(+r.计数时段>=+r.序号数&&+r.序号数>0&&+r.计数时段>=+r.正计数时段);
 assert.equal(+r.同一状态计数变化>0,!!r.首次变化毫秒);
 assert.ok(+r.起止检查>0&&+r.起止检查>=+r.存活检查);
 assert.equal(r.起止检查,r.敌方隐藏检查);
 spans.set(k,(spans.get(k)||0)+ +r.计数时段);
}
for(const [k,n] of spans)assert.ok(entries.get(k).已核字段.includes('先天计数时段×'+n),k);
// Edda grants an inventory item. Its free level can be selected much later.
const books=by(report('edda'),'比赛'),bookName='winter_wyvern_eldwurms_edda';
assert.equal(books.size,+measurements.get('item_eldwurms_edda').持有局数);
assert.equal(books.size,9);
for(const x of rawInnates.filter(r=>r.内部名===bookName)){
 const r=books.get(x.比赛);
 assert.equal(r.英雄句柄,x.英雄句柄);
 assert.equal('['+r.先天句柄+']',x.技能句柄);
}
for(const [id,r] of books){
 assert.equal(r.核对帧数,ids.get(id).基础帧);
 assert.ok(+r.英雄句柄>0&&+r.先天句柄>0&&+r.书句柄>0&&+r.开局物品栏===16,id);
 if(+r.离栏毫秒<0){
  assert.equal(r.所选技能,'保留至终场');
  assert.ok(+r.升级毫秒===-1&&+r.五级施放===0&&+r.首次五级施放毫秒===-1,id);
  continue;
 }
 assert.equal(entries.get(r.所选技能).所属英雄,'winter_wyvern');
 assert.equal(+r.新等级,+r.原等级+1,id);
 assert.equal(+r.已用点数变化,0,id);
 assert.ok(+r.离栏毫秒<=+r.升级毫秒&&+r.升级毫秒<=+r.首次可见等级变化毫秒,id);
 assert.ok(+r.五级施放>0&&+r.首次五级施放毫秒>=+r.升级毫秒,id);
}
const edda=books.get('9166522882');
assert.equal(+edda.升级毫秒 - +edda.离栏毫秒,17867);
assert.equal(sum([...books.values()],'五级施放'),339);
const alch=rawInnates.find(r=>r.比赛==='9166189874'&&r.内部名==='alchemist_goblins_greed');
assert.deepEqual([alch.首次变化毫秒,alch.层数变化],['105400','489']);
assert.equal(sum(passives.filter(r=>r.比赛===alch.比赛&&r.内部名===alch.内部名),'同一状态计数变化'),489);

for(const k of [...Object.keys(meta),...Object.keys(cat.abilities),...Object.keys(cat.items).map(k=>'item_'+k)])
 assert.ok(entries.has(k),k);
for(const r of forms){
 assert.ok(entries.has(r.内部名)&&r.变体或条件&&r.来源);
 assert.ok(+r.盲测 + +r.复核 + +r.半径复测<=+r.实例);
 assert.ok(+r.施放专项符合<=+r.施放专项数&&+r.施放专项数<=+r.实例);
 if(r.结论==='已验证'){
  assert.equal(+r.施放专项符合,+r.实例);
  assert.ok(+r.实例>0&&!r.变体或条件.includes('/'));
 }
 if(+r.实例)assert.ok(r.举例);
}
for(const r of counts){
 const rows=r.类别==='形态条件'?forms:inventory.filter(x=>x.类型===r.类别);
 assert.equal(+r.合计,rows.length);
 let n=0;
 for(const k of Object.keys(r).slice(2)){
  assert.equal(+r[k],rows.filter(x=>x.结论===k).length);
  n+=+r[k];
 }
 assert.equal(n,rows.length);
}
const timing=report('timing'),switches=report('treads');
assert.equal(switches.length,+by(fields,'内部名').get('item_power_treads').全部实例);
assert.ok(new Set(switches.filter(x=>x.对照==='一致').map(x=>x.切换属性)).size===3);
for(const row of timing){
 assert.equal(+row.实体记录,+row.起点双向唯一 + +row.起点有歧义 + +row.实体起点无配对,row.状态);
 assert.ok(+row.起点双向唯一<=+row.日志时段&&+row.双边移除<=+row.有日志移除&&+row.双边移除<=+row.有实体移除);
 assert.ok(+row.起点差最大毫秒<=70&&+row.双边移除<=+row.起点双向唯一&&+row.移除差超过70毫秒<=+row.双边移除,row.状态);
}
for(const group of ['开发','盲测','复核','半径复测'])assert.ok(timing.some(x=>x.分组===group&&+x.双边移除>0));
const map=report('map');
const targetKinds=['仅日志目标','日志与指令同名','仅弹道目标'];
const mappedTargets=r=>targetKinds.reduce((n,k)=>n+Number(r[k]),0);
for(const r of map){
 for(const k of [...targetKinds,'弹道目标冲突','首发可比','首发与候选不同','已隐去存疑指向'])
  assert.match(r[k],/^\d+$/,r.内部名+' '+k);
 assert.ok(mappedTargets(r)+Number(r.弹道目标冲突)<=Number(r.施放));
 assert.ok(+r.首发可比<=+r.仅日志目标 + +r.日志与指令同名);
 assert.ok(+r.首发与候选不同<=+r.首发可比&&+r.已隐去存疑指向<=+r.首发与候选不同);
}
assert.equal(map.reduce((n,r)=>n+mappedTargets(r),0),sum(fields,'目标句柄'));
const disputed=map.find(r=>r.比赛==='9166909862'&&r.内部名==='sven_storm_bolt');
assert.equal(+disputed.首发与候选不同,3);
assert.equal(+disputed.已隐去存疑指向,3);

const pairs=[['施放','图标候选'],['区域','按时可查区域'],['有时长飞行','按时可查飞行'],['位移','可查位移'],
 ['引导','可查引导'],['位置反馈','可查位置反馈'],['专项目标','专项符合']];
for(const r of map){
 assert.ok(ids.has(r.比赛)&&r.分组===ids.get(r.比赛).分组&&entries.has(r.内部名));
 for(const [a,b] of pairs)assert.ok(+r[a]>=+r[b]&&+r[b]>=0,r.内部名+' '+b);
}
assert.equal(sum(map,'施放'),sum(fields,'全部实例'));
assert.equal(sum(map,'图标候选'),sum(fields,'可显示施放'));
assert.equal(sum(map,'有时长飞行')+sum(map,'零时长飞行'),sum(fields,'总段'));
assert.equal(sum(map,'专项符合'),sum(fields,'专项符合'));
// Distinguish the modifier on a cast from the selected Invoker orb on
// the roster. Reconcile with the map, including casts made by other units.
const upgrades=by(report('upgrades'),'比赛');
assert.equal(upgrades.size,ids.size);
const castCount=new Map();
for(const x of map)castCount.set(x.比赛,(castCount.get(x.比赛)||0)+Number(x.施放));
for(const [id,r] of upgrades){
 const count=+r.主英雄施放;
 assert.equal(count + +r.其他主体,castCount.get(id),id+' cast upgrades');
 assert.equal(+r.其他主体,+ids.get(id).非选中主体,id+' other units');
 assert.equal(count,+r.与当时相符 + +r.祈求者待选 + +r.其他差异 + +r.当时未知,id+' upgrade checks');
 for(const key of ['神杖标记','魔晶标记','与终场不同'])assert.ok(+r[key]>=0&&+r[key]<=count);
 assert.ok(+r.双标记>=0&&+r.双标记<=Math.min(+r.神杖标记,+r.魔晶标记));
 assert.ok(+r.神杖标记 + +r.魔晶标记 - r.双标记<=count);
 const details=r['待选技能@毫秒#录像帧'],waiting=details==='—'?[]:details.split('|');
 assert.equal(waiting.length,+r.祈求者待选);
 for(const event of waiting)assert.match(event,/^invoker_[a-z_]+@[0-9]+#[0-9]+$/);
 assert.equal(+r.其他差异,0,id+' upgrade conflict');
 assert.equal(+r.当时未知,0,id+' missing upgrade');
}
assert.equal(sum([...upgrades.values()],'祈求者待选'),16);
assert.ok(+upgrades.get('9165034472').与终场不同>0);
const scroll=by(report('teleports'),'比赛');
assert.equal(scroll.size,ids.size);
const tpByMatch=by(map.filter(r=>r.内部名==='item_tpscroll'),'比赛');
for(const [id,r] of scroll){
 assert.ok(ids.has(id));
 const check=tpByMatch.get(id);
 for(const [col,k] of [['施放','施放'],['有引导','引导'],['有位移','位移']])
  assert.equal(+r[col],Number(check?.[k]||0),id+' TP '+k);
 for(const [a,b] of [['施放','有引导'],['有引导','唯一状态'],['唯一状态','双边移除'],['双边移除','终点差超过70毫秒'],
  ['唯一状态','起点差超过70毫秒'],['有引导','有标准时长'],['有标准时长','仅按施放算提前'],['有标准时长','核对状态后提前'],
  ['仅按施放算提前','其中有位移'],['有位移','其中有位移'],['有引导','有目的地'],
  ['有目的地','有位移'],['唯一状态','同帧补回'],['同帧补回','补回有位移'],['有位移','补回有位移'],['有位移','提前但有位移'],['核对状态后提前','提前但有位移'],['有位移','落点差大于1']])
  assert.ok(+r[a]>=+r[b]&&+r[b]>=0,id+' TP '+b);
 assert.equal(!!r.首次终场截断施放毫秒,+r.终场仍在引导>0,id+' TP cut at end');
 assert.equal(!!r.首次补回施放毫秒,+r.同帧补回>0,id+' TP packet');
 assert.equal(+r.最大补回时差毫秒>200,+r.同帧补回>0,id+' TP packet delay');
 assert.equal(!!r.首次缺引导毫秒,+r.施放>+r.有引导,id+' missing TP');
 assert.equal(!!r.首次提前结束毫秒,+r.核对状态后提前>0,id+' early TP');
 assert.equal(!!r.首次位移毫秒,+r.有位移>0,id+' completed TP');
}
assert.equal(sum([...scroll.values()],'提前但有位移'),0);
for(const [id,n,moves] of [['9166799960',38,37],['9167449899',10,9],['9167659854',4,4],['9169999992',12,11]]){
 const r=scroll.get(id);
 assert.deepEqual([+r.同帧补回,+r.补回有位移],[n,moves]);
 assert.equal(r.施放,r.有引导,id);
}
assert.equal(sum([...scroll.values()],'同帧补回'),64);
assert.equal(sum([...scroll.values()],'补回有位移'),61);
assert.equal(sum([...scroll.values()],'终场仍在引导'),4);
assert.equal(sum([...scroll.values()],'施放')-sum([...scroll.values()],'有引导'),1);
assert.equal(+scroll.get('9169799983').首次缺引导毫秒,2671500);
for(const [id,time] of [['9165149911',2575200],['9167815374',2240834],['9168899930',3544367],['9169199981',3006767]]){
 const r=scroll.get(id);
 assert.equal(+r.终场仍在引导,1);
 assert.equal(+r.首次终场截断施放毫秒,time);
 assert.equal(r.有引导,r.施放);
 assert.ok(+r.有引导>+r.双边移除);
}
assert.equal(+scroll.get('9168919860').其中有位移,4);
assert.equal(+scroll.get('9166749868').其中有位移,14);
const demo=scroll.get('9165034472');
assert.deepEqual([demo.施放,demo.有引导,demo.首次提前结束毫秒,demo.有位移],['93','93','1700833','87']);
// Keep the original discrepancies. Each must have an independent replay
// check at its first position, both sides of the cast boundary and its end.
const early=report('area-times'),byArea=new Set(),gaps=new Map();
for(const r of map)if(r.区域!==r.按时可查区域)gaps.set(r.比赛+'/'+r.内部名,+r.区域 - +r.按时可查区域);
for(const r of early){
 const id=r.比赛+'/'+r.区域号,key=r.比赛+'/'+r.内部名;
 assert.ok(!byArea.has(id)&&gaps.get(key)>0,id+' unexpected region');
 byArea.add(id);
 gaps.set(key,gaps.get(key)-1);
 assert.equal(+r.首次可定位,Math.max(+r.区域开始,+r.位置观测),id);
 assert.equal(+r.相差毫秒,+r.施放毫秒 - +r.首次可定位,id);
 assert.ok(+r.相差毫秒>0&&+r.结束毫秒>+r.施放毫秒,id);
 assert.deepEqual([r.定位时可见,r.施放前一毫秒可见,r.施放时可见,r.结束时可见],['0','0','1','0'],id);
}
for(const [key,n] of gaps)assert.equal(n,0,key+' unexplained difference at first observed position');
const summons=report('summons');
assert.equal(sum(summons,'实体时段'),sum(fields,'召唤物'));
for(const r of summons){
 assert.ok(ids.has(r.比赛)&&r.分组===ids.get(r.比赛).分组&&entries.has(r.内部名));
 assert.ok(r.实际单位&&+r.不同句柄>0&&+r.不同施放>0&&+r.累计毫秒>0);
 for(const k of ['不同句柄','不同施放','位置变化时段','终局截断'])assert.ok(+r[k]<=+r.实体时段);
}
const proof=report('evidence');
assert.ok(proof.length>80);
for(const r of proof){
 assert.ok(ids.has(r.比赛)&&entries.has(r.内部名));
 assert.equal(r.实测,r.期望,r.内部名+' '+r.验证项);
}
for(const r of [...report('rules'),...report('oneoff')]){
 assert.ok(ids.has(r.比赛)&&entries.has(r.内部名));
 assert.equal(+r.启用 - +r.停用,+r.差额);
 assert.notEqual(r.字段,'施放');
}
const individual=report('oneoff');
for(const [k,field,count] of [
 ['sniper_shrapnel','预警',55],['zuus_lightning_hands','独立触发',40],['broodmother_sticky_snare','矢量',7],
 ['broodmother_sticky_snare','预警',7],['tiny_avalanche','尺寸',33],['crystal_maiden_crystal_nova','尺寸',29]
]){
 const rows=individual.filter(r=>r.内部名===k&&r.字段===field);
 assert.equal(sum(rows,'停用'),0,k+' '+field);
 assert.equal(sum(rows,'启用'),count,k+' '+field);
}
console.log('PASS',ids.size,'matches,',heroes.size,'heroes,',entries.size,'other entries,',forms.length,'forms,',proof.length,'field checks');
