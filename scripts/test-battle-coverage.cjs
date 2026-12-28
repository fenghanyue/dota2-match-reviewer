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

// Check the current measurements against the release and the disjoint DEM manifests.
const supplement=k=>read(path.join(dir,'../full-map',k+'.tsv'));
const more=by(fixture('units'),'id'),all=new Map([...manifest,...more]);
assert.equal(more.size,14);
assert.equal([...more.values()].filter(r=>r.group==='units').length,8);
for(const hero of ['17','30','113'])
 assert.equal([...more.values()].filter(r=>r.group==='projectiles'&&r.filter===hero).length,2);
assert.equal(all.size,manifest.size+more.size);
assert.equal(new Set([...all.values()].map(r=>r.sha256)).size,all.size);
const unitRows=by(supplement('units'),'比赛'),games=by(supplement('matches'),'比赛');
const invoker=read(path.join(dir,'../invoker.tsv')),baseInvoker=invoker.filter(r=>manifest.has(r.比赛));
assert.equal(by(invoker,'比赛').size,17);
assert.equal(baseInvoker.length,14);
for(const r of invoker){
 assert.equal(r.构建,unitRows.get(r.比赛).构建);
 assert.equal(+r.首格改变 + +r.首格重复,+r.祈唤);
 assert.match(r.开局,/^(?:[QWE]{3}|—)$/);
 assert.ok(+r.按帧末会误判<=+r.同帧切球与祈唤);
}
for(const [k,col] of [['quas','冰'],['wex','雷'],['exort','火'],['invoke','祈唤']])
 assert.equal(sum(baseInvoker,col),+measurements.get('invoker_'+k).阵容日志);
assert.deepEqual(['冰','雷','火','祈唤','同帧切球与祈唤','按帧末会误判','旧球延迟移除','同刻替换','快照滞后','快照提前'].map(k=>sum(invoker,k)),
 [12331,12083,18947,5920,865,52,2,1,4799,274]);
const shots=by(supplement('projectiles'),'比赛');
const equipment=by(supplement('items'),'比赛'),objects=supplement('objects'),open=supplement('gaps');
for(const rows of [unitRows,games,equipment,shots])assert.deepEqual(new Set(rows.keys()),new Set(all.keys()));
for(const [id,source] of all){
 const r=unitRows.get(id),m=games.get(id),i=equipment.get(id),prev=ids.get(id);
 assert.equal(r.分组,source.group,id);
 assert.equal(['units','projectiles'].includes(r.分组),!prev,id);
 assert.match(source.sha256,/^[a-f0-9]{64}$/);
 assert.match(m.紧凑文件SHA256,/^[a-f0-9]{64}$/);
 assert.match(r.构建,/^dota_v705[3-7]$/);
 if(prev){
  assert.equal(r.构建,prev.构建,id);
  assert.equal(m.原字节,prev.字节,id);
  assert.equal(m.原追踪未识别,prev.追踪未识别,id);
  for(const k of ['基础帧','技能日志','物品日志'])assert.equal(m[k],prev[k],id);
  assert.ok(+m.校时帧<=+m.基础帧&&+m.最大校正毫秒>=0,id);
  assert.ok(+m.校时帧>=0&&+m.校时事件>=0,id);
 }else for(const k of ['原字节','原追踪未识别','校时帧','校时事件','最大校正毫秒'])assert.equal(m[k],'',id);
 assert.ok(+m.现字节<=67108864&&+m.现字节>+r.轨迹字节&&+r.轨迹字节>0,id);
 const tracks=['近战','远程','旗兵','攻城车','普通野怪','远古','肉山','魔方'].reduce((n,k)=>n+Number(r[k]),0);
 assert.ok(tracks>0&&tracks<=50000&&+r.轨迹点>=tracks&&+r.轨迹点<=1200000,id);
 assert.ok(+r.取样时刻>=Math.floor(+r.时长秒)-1&&+r.单位核对>=+r.同帧更新&&+r.同帧更新>0,id);
 for(const k of ['缺少','多出','身份差异','血条差异'])assert.equal(r[k],'0',id+' '+k);
 assert.ok(+r.更新帧最大距离<=8&&+r.全样本最大距离>=+r.更新帧最大距离,id);
 assert.equal(+m.技能日志 + +m.物品日志,+m.已配对 + +m.未配对,id);
 assert.ok(+m.视野时刻>0&&+m.公开标记检查>0&&+m.隐藏头像检查>0,id);
 assert.ok(+m.月刃追踪兵野<=+m.月刃&&+m.爆栗追踪兵野<=+m.爆栗出击,id);
 const launch=shots.get(id);
 const matched=+launch.普攻配对 + +launch.技能配对;
 assert.equal(+launch.兵野发射,matched + +launch.移动消息 + +launch.原地结束的冲刺 + +launch.发射未配对,id);
 const stopped=open.filter(g=>g.比赛===id&&g.内部名==='spirit_breaker_charge_of_darkness'&&
   g.原因==='缺少持续连线'&&g.补充数据.startsWith('冲刺在起点结束'));
 assert.equal(+launch.原地结束的冲刺,stopped.length,id);
 assert.equal(matched,['估算抵达','躲避','目标消失或超时','对应伤害','终场截断'].reduce((n,k)=>n+Number(launch[k]),0),id);
 assert.equal(matched + +launch.另有曲线,+m.技能目标 + +m.普攻目标 + +m.中途失效,id);
 assert.ok(+launch.最大时间差毫秒<=70&&+launch.最大起点距离<=1,id);
 assert.ok(+launch.月刃发射>=+m.月刃追踪兵野&&+launch.爆栗发射>=+m.爆栗追踪兵野,id);
 assert.ok(+m.有引导<=+m.回城使用,id);
 assert.equal(+i.相位鞋使用,+i.现符合 + +i.终场截断 + +i.其余待查,id);
 assert.equal(+i.假腿导出,+i.分组 - +i.多次切换组 + +i.组内多次使用,id);
 assert.equal(+i.分组,+i.血蓝直接符合 + +i.同时转属性 + +i.待查组,id);
 assert.ok(+i.其中转回原属性<=+i.血蓝直接符合&&+i.轮换符合<=+i.前后可查&&+i.前后可查<=+i.分组,id);
 const pending=open.filter(g=>g.比赛===id);
 const unknown=pending.filter(g=>g.原因==='未配对的兵野发射');
 assert.equal(+launch.发射未配对,unknown.length,id);
 for(const g of unknown){
  assert.ok(+g.到达帧>0&&+g.毫秒>=0&&g.实体与物品,id);
  assert.match(g.补充数据,/^(普攻|技能)\/[^ ]+ 来源=-?\d+ 目标=\d+ 速度=\d+$/);
 }
 assert.equal(+i.熊灵使用 - +i.熊灵跟随,pending.filter(g=>g.内部名==='item_phase_boots').length,id);
 const boots=pending.filter(g=>g.内部名==='item_power_treads');
 assert.equal(+i.待查组,boots.filter(g=>g.原因!=='日志次数减导出次数').length,id);
 const extra=boots.filter(g=>g.原因==='日志次数减导出次数');
 assert.equal(+i.假腿日志 - +i.假腿导出,sum(extra,'补充数据'),id);
 assert.equal(+i.日志差异,extra.reduce((n,g)=>n+Math.abs(+g.补充数据),0),id);
}
const revised=by(supplement('changes'),'内部名'),observations=supplement('effects');
for(const r of revised.values())assert.equal(r.原结论,entries.get(r.内部名)?.结论||'',r.内部名);
const effectsWithJumps=new Set(['arc_warden_spark_wraith','storm_spirit_overload','witch_doctor_maledict']);
const withConnections=new Set(['spirit_breaker_charge_of_darkness','huskar_life_break','wisp_tether']);
const wisps=supplement('wisps'),bedlamKey='dark_willow_bedlam';
assert.equal(wisps.length,8);
assert.equal(new Set(wisps.map(r=>r.比赛)).size,7);
assert.equal(wisps.filter(r=>r.特效==='dark_willow_willowisp_base_attack').length,7);
assert.ok(wisps.some(r=>r.比赛==='9169949906'&&r.特效==='dw_2021_willow_wisp_bedlam_projectile'));
assert.equal(new Set(wisps.map(r=>r.比赛+'/'+r.到达帧+'/'+r.弹道编号)).size,wisps.length);
assert.equal(sum(wisps,'兵野目标'),2);
assert.equal(sum([...shots.values()],'作祟发射'),1752);
for(const w of wisps){
 assert.ok(all.has(w.比赛)&&+w.结束毫秒>+w.发射毫秒&&+w.结束类型>=1&&+w.结束类型<=5);
 assert.ok(+w.精灵编号>0&&+w.技能编号>0&&+w.目标编号>0&&+w.起点X>0&&+w.起点Y>0);
}
for(const [id,r] of shots){
 assert.equal(+r.作祟同帧消失,wisps.filter(w=>w.比赛===id).length,id);
 assert.ok(+r.作祟追踪兵野<=+r.作祟发射&&+r.作祟同帧消失<=+r.作祟发射,id);
}
assert.equal(observations.length,54);
for(const k of new Set(observations.map(r=>r.内部名))){
 assert.ok(revised.has(k),k);
 const groups=by(observations.filter(r=>r.内部名===k),'样本');
 assert.deepEqual([...groups.keys()],['v0.7.0','main','units']);
 for(const [col,v] of Object.entries(groups.get('v0.7.0')))
  if(!['样本','名称'].includes(col))assert.equal(v,measurements.get(k)[col],k+' '+col);
 for(const [cohort,row] of groups){
  const members=cohort==='units'?more:manifest;
  const items=[...members.keys()].map(id=>equipment.get(id));
  if(k==='item_phase_boots')assert.equal(+row.专项符合,sum(items,cohort==='v0.7.0'?'原符合':'现符合'),k);
  if(cohort==='v0.7.0')continue;
  if(k===bedlamKey){
   assert.equal(+row.总段,sum([...members.keys()].map(id=>shots.get(id)),'作祟发射'),k+' '+cohort);
   continue;
  }
  if(k==='item_power_treads')assert.equal(+row.全部实例,sum(items,'假腿导出'),k);
  if(['luna_moon_glaive','hoodwink_acorn_shot','monkey_king_boundless_strike'].includes(k))continue;
  if(k.startsWith('item_')||effectsWithJumps.has(k)||withConnections.has(k)||k==='kez_falcon_rush')continue;
  const rows=objects.filter(x=>members.has(x.比赛)&&x.内部名===k);
  for(const [from,to] of [['施放','全部实例'],['现专项符合','专项符合'],['现区域','区域数']])
   assert.equal(sum(rows,from),+row[to],cohort+' '+k+' '+from);
 }
}
for(const o of objects){
 const id=o.比赛,k=o.内部名;
 assert.ok(all.has(id)&&revised.has(k),id+' '+k);
 assert.equal(+o.施放,+o.全程符合 + +o.空中阵亡 + +o.终场截断 + +o.阵容外或未知目标 + +o.待查,k);
 assert.ok(+o.其中自身<=+o.英雄饼干&&+o.其中兵野<=+o.阵容外或未知目标,k);
 assert.equal(+o.待查,open.filter(g=>g.比赛===id&&g.内部名===k).length,k);
}
const leaps=supplement('bounces'),seenLeaps=new Set();
for(const r of leaps){
 const id=r.比赛,k=r.内部名,key=id+'/'+k;
 assert.ok(all.has(id)&&effectsWithJumps.has(k)&&!seenLeaps.has(key),key);
 seenLeaps.add(key);
 assert.ok(+r.原始发射>0&&+r.其中未见天赋<=+r.待查,key);
 assert.equal(+r.原始发射,+r.发射配对 + +r.待查,key);
 assert.ok(+r.其中兵野<=+r.发射配对&&+r.其中兵野伤害<=+r.同名伤害日志,key);
 assert.ok(+r.最大时间差毫秒<=70&&+r.最大起点距离<=1,key);
 if(k==='arc_warden_spark_wraith'){
  assert.equal(r.天赋学习帧,'',key);
  assert.ok(+r.绑定幽魂<=+r.发射配对,key);
 }else{
  if(+r.发射配对)assert.ok(+r.天赋学习帧>0,key);
  assert.equal(r.绑定幽魂,'0',key);
  assert.ok(+r.起点同帧伤害<=+r.发射配对,key);
 }
 assert.equal(+r.待查,open.filter(g=>g.比赛===id&&g.内部名===k).length,key);
}
for(const k of effectsWithJumps)assert.ok(leaps.some(r=>r.内部名===k&&+r.其中兵野>0),k);
const echoChecks=by(supplement('echoes'),'比赛');
for(const [id,r] of echoChecks){
 assert.ok(all.has(id),id);
 assert.equal(+r.残影,+r.发射配对 + +r.待查,id);
 assert.ok(+r.发射配对<=+r.唯一起点&&+r.唯一起点<=Math.min(+r.匿名发射,+r.残影),id);
 assert.ok(+r.同源状态<=+r.发射配对&&+r.其中兵野<=+r.发射配对,id);
 assert.ok(+r.目标距离至多1<=+r.目标可查&&+r.目标可查<=+r.发射配对,id);
 assert.equal(+r.待查,open.filter(g=>g.比赛===id&&g.内部名==='kez_falcon_rush').length,id);
}
for(const [cohort,members] of [['main',manifest],['units',more]]){
 const data=[...echoChecks.values()].filter(r=>members.has(r.比赛));
 const r=observations.find(x=>x.内部名==='kez_falcon_rush'&&x.样本===cohort);
 assert.equal(sum(data,'施放'),+r.全部实例,cohort);
 assert.equal(sum(data,'发射配对'),+r.总段,cohort);
}
const linked=supplement('connections'),linkMatches=new Set(),linkKeys=new Set();
for(const r of linked){
 const k=r.内部名,id=r.比赛,tag=id+'/'+k;
 assert.ok(all.has(id)&&withConnections.has(k)&&!linkKeys.has(tag),tag);
 linkKeys.add(tag);linkMatches.add(id);
 assert.ok(+r.施放>=+r.同帧自身状态&&+r.施放>=+r.其中偷取,tag);
 assert.ok(+r.施放专项符合<=+r.施放 - +r.缺连线施放&&+r.缺连线施放<=+r.施放,tag);
 assert.equal(+r.连线段,+r.英雄目标 + +r.兵野目标 + +r.其他目标,tag);
 assert.equal(+r.连线段,+r.画面可查段 + +r.端点不可见,tag);
 assert.ok(+r.移动消息<=+r.连线段&&+r.其中兵野<=+r.移动消息,tag);
 assert.ok(+r.多段施放<=+r.施放&&+r.换目标<=+r.连线段&&+r.旧状态晚移除<=+r.连线段,tag);
 assert.ok(+r.取样时刻>=+r.连线段&&+r.取样时刻<=3*+r.连线段,tag);
 if(k==='huskar_life_break')assert.ok(+r.牺牲减速<=+r.连线段&&+r.连线段===+r.移动消息,tag);
 else assert.equal(+r.牺牲减速,0,tag);
 const gaps=open.filter(g=>g.比赛===id&&g.内部名===k);
 assert.equal(+r.缺连线施放,gaps.filter(g=>g.原因==='缺少持续连线').length,tag);
 assert.equal(+r.端点不可见,gaps.filter(g=>g.原因==='连线取样时端点不可见').length,tag);
}
assert.equal(linkMatches.size,29);
assert.equal(sum([...shots.values()],'原地结束的冲刺'),1);
assert.equal(shots.get('9168349947').原地结束的冲刺,'1');
assert.ok(open.some(g=>g.比赛==='9168349947'&&g.到达帧==='34276'&&g.实体与物品==='3737181'&&
    g.补充数据.includes('67 毫秒，移动消息 1073749246')));
assert.ok(linked.some(r=>r.内部名==='spirit_breaker_charge_of_darkness'&&+r.旧状态晚移除>0));
for(const [id,r] of shots)assert.equal(sum(linked.filter(x=>x.比赛===id),'其中兵野'),+r.移动消息,id);
for(const k of withConnections){
 for(const [group,members]of [['main',manifest],['units',more]]){
  const rows=linked.filter(x=>x.内部名===k&&members.has(x.比赛));
  const r=observations.find(x=>x.内部名===k&&x.样本===group);
  assert.equal(sum(rows,'施放'),+r.全部实例,k+' '+group);
  assert.equal(sum(rows,'施放专项符合'),+r.专项符合,k+' '+group);
 }
}


const blocksByMatch=by(supplement('blocks'),'比赛');
assert.deepEqual(new Set(blocksByMatch.keys()),new Set(all.keys()));
for(const [id,r] of blocksByMatch){
 assert.equal(+r.抵挡特效,+r.肉山 + +r.其他单位 + +r.阵容英雄,id);
 assert.equal(+r.阵容英雄,+r.自身抵挡 + +r.仅有英雄特效,id);
 assert.equal(+r.主栏就绪后冷却,+r.同帧主动使用 + +r.自身抵挡 + +r.仅有自身冷却,id);
 assert.ok(+r.主栏就绪后冷却<=+r.冷却记录&&+r.同帧主动使用<=+r.主动施放,id);
 assert.equal(+r.自身抵挡,+r.画面可查 + +r.英雄不可见,id);
 for(const [field,reason] of [['其他单位','非阵容单位的抵挡特效'],['英雄不可见','抵挡取样时英雄不可见'],['仅有英雄特效','抵挡特效缺少唯一自身物品'],
    ['仅有自身冷却','自身冷却缺少匹配特效']]){
  assert.equal(+r[field],open.filter(x=>x.比赛===id&&x.内部名==='item_sphere'&&x.原因===reason).length,id);
 }
}
for(const [cohort,members] of [['main',manifest],['units',more]]){
 const rows=[...members.keys()].map(id=>blocksByMatch.get(id));
 const field=observations.find(r=>r.内部名==='item_sphere'&&r.样本===cohort);
 assert.equal(sum(rows,'自身抵挡'),+field.独立开关与触发);
 assert.equal(sum(rows,'主动施放'),+field.全部实例);
}
const wardenBlock=blocksByMatch.get('9166249995');
assert.deepEqual([wardenBlock.其他单位,wardenBlock.自身抵挡],['1','3']);
assert.deepEqual(['抵挡特效','肉山','其他单位','阵容英雄'].map(k=>sum([...blocksByMatch.values()],k)),[576,220,1,355]);
const previewBlock=blocksByMatch.get('9165539324');
assert.deepEqual([previewBlock.肉山,previewBlock.自身抵挡,previewBlock.同帧暗影冲刺],[10,10,6].map(String));


const off=supplement('rules'),examples=new Set(),changedFields=new Set();
for(const r of off){
 const key=r.比赛+'/'+r.内部名,field=key+'/'+r.字段;
 assert.ok(manifest.has(r.比赛)&&revised.has(r.内部名),key);
 assert.ok(!changedFields.has(field)&&+r.差额!==0&&r.字段!=='施放',field);
 assert.equal(+r.启用 - +r.停用,+r.差额,field);
 changedFields.add(field);
 examples.add(key);
}
assert.equal(examples.size,19);
assert.ok(off.some(r=>r.内部名===bedlamKey&&r.比赛==='9165679765'&&r.字段==='弹道段'&&+r.差额===1));
const reassigned=off.filter(r=>r.字段.startsWith('物品误挂游魂/'));
assert.deepEqual(reassigned.map(r=>[r.内部名,r.字段,+r.停用,+r.启用]),
 [['elder_titan_ancestral_spirit','物品误挂游魂/item_ash_legion_shield',1,0]]);
assert.deepEqual(new Set(off.map(r=>r.内部名)),new Set(observations.map(r=>r.内部名)));
for(const g of open)assert.ok(all.has(g.比赛)&&g.原因&&
 (g.内部名==='—'?g.原因==='未配对的兵野发射':revised.has(g.内部名)),g.比赛);
console.log('PASS',all.size,'global unit comparisons,',sum([...unitRows.values()],'单位核对'),'positions,',
 sum([...shots.values()],'兵野发射'),'targeted launches,',examples.size,'individual rule comparisons');

// A single cast can appear under several conditions. Compare fields within
// one condition rather than adding their instance counts across conditions.
const condition=r=>r.内部名+'\t'+r.变体或条件;
const oldForms=new Map(forms.map(r=>[condition(r),r])),listedForms=new Set();
const updates=supplement('forms');
for(const r of updates){
 const key=condition(r),old=oldForms.get(key);
 assert.ok(r.内部名&&r.变体或条件&&!listedForms.has(key),key);
 listedForms.add(key);
 assert.ok(['新组合','补到样本','同局变化','本轮机制'].includes(r.类别),key);
 if(['新组合','补到样本'].includes(r.类别)){
  assert.equal(r.现实例,'0',key);
  assert.ok(+r.追加实例>0,key);
  if(r.类别==='补到样本')assert.equal(r.来源,'版本定义',key);
 }
 if(r.类别==='本轮机制')assert.ok(observations.some(x=>x.内部名===r.内部名),key);
 for(const k of ['实例','目标句柄','区域','弹道','施放专项数','施放专项符合'])
  assert.equal(r['原'+k],old?.[k]||'0',key+' '+k);
 for(const [p,source] of [['现',manifest],['追加',more]]){
  const n=+r[p+'实例'],passed=+r[p+'施放专项符合'];
  assert.ok(passed<=+r[p+'施放专项数']&&+r[p+'施放专项数']<=n,key);
  for(const field of ['目标句柄','区域','弹道'])assert.ok(+r[p+field]<=n,key+' '+field);
  if(n)assert.ok(source.has(r[p+'举例'].split('@')[0]),key+' '+p);
  if(r[p+'结论']==='已验证')assert.ok(n>0&&n===passed&&!r.变体或条件.includes('/'),key);
 }
}
for(const r of forms)if(observations.some(x=>x.内部名===r.内部名))assert.ok(listedForms.has(condition(r)));
console.log('PASS',updates.length,'changes and conditions reviewed');
const aims=supplement('aim'),aimKeys=new Set();
for(const r of aims){
 const tag=r.比赛+'/'+r.内部名;
 assert.equal(all.get(r.比赛)?.group,r.分组,tag);
 assert.ok(!aimKeys.has(tag),tag);
 aimKeys.add(tag);
 assert.equal(+r.施放,+r.点地候选 + +r.单位候选 + +r.其他或缺指令,tag);
 assert.equal(+r.单位候选,+r.同名主英雄 + +r.同名其他单位 + +r.单位指令未印证,tag);
 assert.ok(+r.点地另有目标日志<=+r.点地候选,tag);
 if(r.内部名==='monkey_king_boundless_strike')assert.equal(r.版本点法,'点地');
 else assert.equal(r.版本点法,'单位或点地');
 if(r.内部名==='lion_impale'){
  assert.equal(+r.施放,+r.单道尖刺 + +r.三道尖刺,tag);
  assert.equal(+r.三道尖刺,+r.三道几何符合,tag);
  assert.ok(+r.三道尖刺>=+r.其中点地 + +r.其中单位,tag);
  if(+r.三道尖刺)assert.ok(+r.相邻角最大偏差度<.01,tag);
 }
}
const previousAim=k=>aims.filter(r=>manifest.has(r.比赛)&&r.内部名===k);
for(const [k,expected] of [['lion_impale',[1778,555,1223,0]],['monkey_king_boundless_strike',[917,917,0,0]]]){
 const rows=previousAim(k);
 assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令'].map(col=>sum(rows,col)),expected,k);
}
assert.deepEqual(['三道尖刺','其中点地','其中单位'].map(col=>sum(previousAim('lion_impale'),col)),[102,35,67]);

const allSpikes=aims.filter(r=>r.内部名==='lion_impale');
assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令','点地另有目标日志','三道尖刺','其中点地','其中单位']
 .map(key=>sum(allSpikes,key)),[2061,635,1426,0,5,132,39,93]);
const allStrikes=aims.filter(r=>r.内部名==='monkey_king_boundless_strike');
assert.deepEqual(['施放','点地候选','单位候选','其他或缺指令'].map(key=>sum(allStrikes,key)),[949,949,0,0]);
const atPacket=(id,tick,key)=>open.find(r=>r.比赛===id&&+r.到达帧===tick&&r.内部名===key);
assert.equal(atPacket('9169051896',77576,'huskar_life_break').补充数据,'npc_dota_unit_undying_zombie_torso');
assert.equal(atPacket('9169987940',63926,'snapfire_firesnap_cookie').原因,'未见起跳，目标在饼干飞行途中阵亡');
for(const [tick,range] of [[95134,133],[119126,79]]){
 const r=atPacket('9165424925',tick,'spirit_breaker_charge_of_darkness');
 assert.match(r.补充数据,/同一毫秒对该目标有巨力重击/);
 assert.ok(r.补充数据.endsWith('约 '+range));
}
assert.equal(atPacket('9166249995',61756,'item_sphere').实体与物品,'9767286');
assert.equal(open.filter(r=>r.比赛==='9165539324'&&r.内部名==='spirit_breaker_charge_of_darkness'&&
 r.补充数据.includes('同帧目标的林肯法球触发自身抵挡')).length,6);
const delayed=supplement('delayed'),ordersUsed=new Set();
for(const r of delayed){
 const key=r.比赛+'/'+r.施法者+'/'+r.指令帧+'/'+r.指令序号;
 assert.ok(all.has(r.比赛)&&+r.技能编号>0&&+r.施法者>0&&r.内部名&&!r.内部名.startsWith('item_'),key);
 assert.equal(+r.到达帧- +r.指令帧,+r.相隔帧,key);
 assert.ok(+r.相隔帧>90&&+r.相隔帧<=120,key);
 assert.ok(r.指令类型==='5'&&r.单位目标==='—'||r.指令类型==='6'&&+r.单位目标>0,key);
 assert.ok(!ordersUsed.has(key),key);ordersUsed.add(key);
}
for(const [id,tick,age,command,unit] of [
 ['9166799984',30032,108,6,4802009],['9166799984',33090,106,6,8405336],['9169499989',50814,102,5,0]
]){
 const r=delayed.find(x=>x.比赛===id&&+x.到达帧===tick&&x.内部名===(command===6?'lion_impale':'monkey_king_boundless_strike'));
 assert.deepEqual([+r.相隔帧,+r.指令类型,r.单位目标==='—'?0:+r.单位目标],[age,command,unit],id);
}
console.log('PASS',aims.length,'skill/match combinations and',delayed.length,'delayed orders');

assert.equal(delayed.length,150);
assert.equal(new Set(delayed.map(r=>r.比赛)).size,52);
assert.equal(new Set(delayed.map(r=>r.内部名)).size,43);
assert.equal(delayed.filter(r=>r.指令类型==='5').length,101);
assert.equal(delayed.filter(r=>r.内部名==='furion_teleportation').length,81);

// Cross-check the version definition, the per-game aim report, and the
// independent raw commands grouped by upgrades at each cast.
const mixed=supplement('mixed'),orderGroups=new Set(),mixedKeys=new Set(mixed.map(r=>r.内部名));
const dualKeys=Object.keys(meta).filter(k=>(BigInt(meta[k][0])&24n)===24n);
const orderCounts=rows=>['施放行','点地候选','单位候选','其他指令','缺指令','原始指令核对',
 '单位指令与日志同名','其中自己'].map(c=>sum(rows,c));
for(const r of [...games.values(),...mixed]){
 const tag=r.比赛||r.内部名;
 const [total,point,unit,other,missing,raw,bound,self]=orderCounts([r]);
 assert.ok(total>0&&point>=0&&other>=0&&missing>=0&&self>=0&&self<=bound&&bound<=unit,tag);
 assert.equal(total,point+unit+other+missing,tag);
 assert.equal(raw,point+unit,tag);
}
assert.deepEqual(orderCounts([...games.values()]),[542931,142642,116499,254062,29728,259141,115641,14652]);
assert.deepEqual(orderCounts(mixed),[56729,37763,10829,7815,322,48592,10664,1600]);
assert.equal(mixedKeys.size,38);
assert.equal([...mixedKeys].filter(k=>entries.get(k).类型==='物品').length,5);
for(const r of mixed){
 const k=r.内部名,tag=k+'/'+r.神杖+'/'+r.魔晶;
 assert.ok(!orderGroups.has(tag),tag);
 orderGroups.add(tag);
 assert.match(r.神杖+r.魔晶,/^[01]{2}$/,tag);
 assert.equal(r.名称,entries.get(k).名称,k);
 const flags=meta[k]?.[0];
 if(!flags)assert.equal(k,'tinker_keen_teleport');
 assert.deepEqual([r.定义点地,r.定义单位],[16n,8n].map(mask=>flags?(BigInt(flags)&mask?'1':'0'):'—'),k);
 for(const [n,example] of [[r.点地候选,r.点地举例],[r.单位候选,r.单位举例]]){
  if(+n===0)assert.equal(example,'—',tag);
  else{
   const [id,tick]=example.split('@');
   assert.ok(games.has(id)&&Number.isInteger(+tick)&&+tick>0,tag);
  }
 }
}
assert.equal(dualKeys.length,20);
assert.deepEqual(new Set(aims.map(r=>r.内部名)),new Set([...dualKeys,'monkey_king_boundless_strike']));
for(const k of mixedKeys){
 const [total,point,unit,other,missing]=orderCounts(mixed.filter(r=>r.内部名===k));
 assert.ok(point>0&&unit>0,k);
 if(dualKeys.includes(k)){
  const rows=aims.filter(r=>r.内部名===k);
  assert.deepEqual([total,point,unit,other+missing],['施放','点地候选','单位候选','其他或缺指令']
   .map(c=>sum(rows,c)),k);
 }
}
for(const k of dualKeys)assert.ok(mixedKeys.has(k),k);
for(const [k,upgrade,expected] of [
 ['earthshaker_enchant_totem',0,[2430,0,0,2428,2,0,0,0]],
 ['earthshaker_enchant_totem',1,[1085,602,483,0,0,1085,482,482]],
 ['queenofpain_shadow_strike',0,[380,0,378,0,2,378,377,0]],
 ['queenofpain_shadow_strike',1,[311,311,0,0,0,311,0,0]],
]){
 assert.deepEqual(orderCounts(mixed.filter(r=>r.内部名===k&&+r.神杖===upgrade)),expected,k);
}
console.log('PASS',mixedKeys.size,'entries with point and unit commands, including',dualKeys.length,'dual definitions');

// The DEM gives two endpoints. A click and a hero's facing are separate
// inputs. Keep off-axis contacts visible in the report, whatever the cause.
const strokes=supplement('strikes'),strokeKey='monkey_king_boundless_strike';
const strokeIndex=new Map();
for(const r of strokes){
 const tag=r.比赛+'/'+r.到达帧+'/'+r.施法者;
 assert.ok(all.has(r.比赛)&&!strokeIndex.has(tag),tag);
 strokeIndex.set(tag,r);
 assert.equal(r.偷取,r.施法者==='rubick'?'1':'0',tag);
 assert.ok(+r.落棍毫秒>=+r.施放毫秒&&+r.指令帧<=+r.到达帧&&+r.点击距离>0,tag);
 assert.ok(Math.abs(+r.实测长度-1100)<.01&&+r.两端最大偏差<.01,tag);
 assert.equal(r.显示半宽,r.特效半宽,tag);
 assert.equal(+r.显示半宽>150,!!+r.偷取,tag);
 assert.ok(+r.中心超出半宽<=+r.接触特效,tag);
 assert.equal(+r.中心超出半宽>0,+r.最多超出>0,tag);
 assert.equal(!!r.之前同向指令帧,!!r.之前偏差度,tag);
 if(r.之前同向指令帧){
  assert.ok(+r.点击方向偏差度>1&&+r.之前偏差度<.01,tag);
  assert.ok(+r.之前同向指令帧<+r.指令帧&&+r.到达帧- +r.之前同向指令帧<=90,tag);
 }
}
for(const x of allStrikes)assert.equal(strokes.filter(r=>r.比赛===x.比赛).length,+x.施放,x.比赛);
assert.equal(strokes.length,sum(allStrikes,'施放'));
assert.equal(new Set(strokes.map(r=>r.比赛)).size,18);
assert.deepEqual(['偷取','魔晶','接触特效','中心超出半宽'].map(c=>sum(strokes,c)),[24,81,2679,80]);
assert.equal(strokes.filter(r=>r.施法者==='morphling').length,9);
assert.equal(strokes.filter(r=>+r.特效半宽===150).length,925);
assert.equal(strokes.filter(r=>+r.点击方向偏差度>1).length,132);
assert.equal(strokes.filter(r=>r.之前同向指令帧).length,131);
assert.equal(strokes.filter(r=>+r.起点朝向差度>1).length,8);
const reclick=strokeIndex.get('9169239061/149242/monkey_king');
assert.deepEqual([+reclick.指令帧,+reclick.之前同向指令帧,+reclick.点击方向偏差度],[149234,149228,126.30041]);
assert.equal(strokeIndex.get('9168341861/9362/monkey_king').接触特效,'2');
assert.equal(strokeIndex.get('9169199960/26026/monkey_king').最多超出,'58.671');
assert.ok(atPacket('9169199960',26026,strokeKey).原因.includes('落棍'));
for(const row of observations.filter(r=>r.内部名===strokeKey&&r.样本!=='v0.7.0')){
 const members=row.样本==='main'?manifest:more;
 const checked=strokes.filter(r=>members.has(r.比赛)).length;
 for(const f of ['全部实例','专项目标','专项符合','区域数'])assert.equal(+row[f],checked,row.样本+f);
}
const curiosity=supplement('curiosity'),rubickCasts=new Set();
for(const r of curiosity){
 const key=r.比赛+'/'+r.到达帧+'/rubick';
 assert.ok(!rubickCasts.has(key)&&+r.天赋学习帧<+r.到达帧&&+r.等级取样提前帧>=0,key);
 rubickCasts.add(key);
 const bonus=+r.永久层 + +r.等级 + +r.临时层;
 assert.equal(+r.原倍率计算,+r.装备加成 + +r.基础值+2*bonus,key);
 assert.equal(+r.天赋计算,+r.原倍率计算+bonus,key);
 assert.equal(r.天赋计算,r.特效值,key);
 assert.equal(r.显示值,r.特效值,key);
 if(r.内部名===strokeKey)assert.equal(strokeIndex.get(key)?.显示半宽,r.显示值,key);
}
assert.equal(curiosity.length,15);
for(const [k,n] of [[strokeKey,5],['undying_decay',6],['item_meteor_hammer',4]])
 assert.equal(curiosity.filter(r=>r.内部名===k).length,n,k);
const changedStacks=curiosity.find(r=>r.比赛==='9167659854'&&r.到达帧==='98224');
assert.deepEqual([+changedStacks.临时层,+changedStacks.区域出现时临时层,+changedStacks.显示值],[8,10,547]);
console.log('PASS',strokes.length,'staff impacts and',curiosity.length,'area bonuses after the Curiosity talent');
