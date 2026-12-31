'use strict';
const fs=require('node:fs'),path=require('node:path');
const {sorted,digest,list,table}=require('./helpers.cjs');
const {columns:innateColumns}=require('../../battle-innates.cjs');
const {statusTable}=require('../../battle-timing.cjs');
const {mapColumns}=require('../../battle-mechanics.cjs');
const {status,assessment,metrics,labels,observed}=require('./coverage.cjs');
const {historical}=require('./sessions.cjs');
function generate(dir,full,ctx){
 const {catalog,sheets,talents,meta,manifest,baseline,entry,roster,definitions,
  variants,outliers,summonRows,samples,edgeCases,unknown,switches,proofs,views,errors,
  cohorts,byKey,innateRows,aimRows,timing,mapChecks}=ctx;
 const files=new Map(),index=[],fields=[],forms=[],identity=[],dev=byKey.get('reference')||new Map();
 const archives=sorted(baseline).map(k=>{
  const [count,mask,targets,point,radius,tracking,linear]=baseline.get(k),s=dev.get(k)||{};
  if(full&&+count!==(s.logs||0))errors.push([k,'logs',+count,s.logs||0]);
  return [k,mask,count,s.logs||0,s.paired||0,s.miss||0,s.extra||0,targets,s.unit||0,
   point,s.point||0,radius,s.particleSize||0,tracking,s.tracking||0,linear,s.linear||0];
 });
 for(const hero of sorted(roster)){
  const h=roster.get(hero);
  index.push([hero,'英雄',h.name,'','目录|英雄页',list(h.builds),'十人阵容','选中英雄句柄',h.games,h.sample,
   h.games?'阵容与队伍':'',0,0,status[h.games?0:2],h.games?'技能与形态分项列出':'需要出场实录']);
  identity.push(['hero',hero,h.id,digest(JSON.stringify([catalog.heroes[hero],sheets[hero],talents.tree(hero)])),list(Object.keys(catalog.aliases.hero).filter(k=>catalog.aliases.hero[k]===hero&&k!==hero))]);
 }
 for(const k of sorted(definitions)){
  const row=entry(k),[state,reason]=assessment(row,meta),s=row.stats;
  const rule=state===4?'随所属条目':historical.has(k)?'通用+专用':'通用';
  const known=row.type==='物品'?catalog.items[k.slice(5)]:catalog.abilities[k];
  identity.push([row.type==='物品'?'item':'ability',k,known?.id,digest(JSON.stringify([known,meta[k],list(row.owners),list(row.roles),list(row.aliases)])),list(row.aliases)]);
  const expected=list(row.roles)||(row.type==='天赋'?'技能参数':meta[k]?'按实际行为':'查内部名');
  index.push([k,row.type,row.name,list(row.owners),list(row.origins),list(row.builds),expected,rule,
   row.games.size,row.event||row.sample,observed(s),s.miss||0,s.extra||0,status[state],reason]);
  fields.push(metrics(k,s));
  const keys=variants.get(k)||new Map();
  for(const name of sorted(keys)){
   const f=keys.get(name);
   // Owning an upgrade during a verified cast does not verify every
   // changed parameter. Never promote an untested derivative by inheritance.
   const base=!name.includes('/')&&!['神杖','魔晶','幻象','非选中单位','充能'].includes(name);
   const passed=state===0&&base&&f.passed===f.total&&f.total>0;
   const conclusion=f.total?(passed?0:1):name.includes('facet')?3:2;
   forms.push([k,name,row.forms.has(name)?'版本定义':'实录组合',f.total,f.blind,f.confirmation,f.radiusTest,f.unit,f.point,f.flight,
    f.checked,f.passed,f.sample,status[conclusion]]);
  }
 }
 files.set('map.tsv',table(mapColumns,mapChecks));
 files.set('aim.tsv',table(['比赛','分组','内部名','版本点法','施放','点地候选','单位候选','其他或缺指令',
  '同名主英雄','同名其他单位','单位指令未印证','点地另有目标日志','单道尖刺','三道尖刺',
  '其中点地','其中单位','三道几何符合','相邻角最大偏差度'],aimRows));
 files.set('innate-status.tsv',table(innateColumns,innateRows));
 files.set('summons.tsv',table(['比赛','分组','内部名','实际单位','首次毫秒','不同施放','不同句柄','实体时段','位置变化时段',
  '位置或视野变化','累计毫秒','终局截断'],summonRows));
 files.set('timing.tsv',table(...statusTable(timing)));
 files.set('unassigned.tsv',table(['比赛','分组','诊断','资源或内部名','来源单位','首次毫秒','消息数'],unknown));
 files.set('treads.tsv',table(['比赛','分组','英雄','毫秒','切换属性','生命上限变化','魔法上限变化','对照','同物品顺序','前帧','施放帧','后帧','物品句柄'],switches));
 files.set('vision.tsv',table(['比赛','构建','采样时刻','公开事件','公开标记检查','隐藏头像检查','状态角标','来源遮盖','施放及效果','隐藏主体'],views));
 files.set('edges.tsv',table(['比赛','构建','英雄','秒','横坐标','纵坐标','距图边像素上界（412 宽）'],edgeCases));
 files.set('evidence.tsv',table(['比赛','构建','内部名','验证项','示例毫秒','实测','期望','结论'],proofs));
 files.set('inventory.tsv',table(['内部名','类型','名称','所属英雄','来源','实录构建','预期表现','规则','局数','举例','已核字段','未配对日志','额外选中主体','结论','理由或待查'],index));
 files.set('identity.tsv',table(['类型','内部名','编号','定义摘要','别名'],identity));
 files.set('forms.tsv',table(['内部名','变体或条件','来源','实例','盲测','复核','半径复测','目标句柄','区域','弹道','施放专项数','施放专项符合','举例','结论'],forms));
 files.set('fields.tsv',table(labels,fields));
 for(const group of ['blind','confirmation','radius']){
  const subset=byKey.get(group)||new Map();
  files.set(group+'.tsv',table(labels,sorted(subset).map(k=>metrics(k,subset.get(k)))));
 }
 files.set('comparison.tsv',table(['内部名','掩码','原日志','现日志','配对','未配对','额外','原目标名','现目标句柄','原候选位置','现区域','原半径候选','现粒子尺寸','原追踪','现追踪','原直线','现直线'],archives));
 files.set('unmatched.tsv',table(['比赛','内部名','到达帧','时间毫秒','原因'],[...outliers.values()]));
 files.set('matches.tsv',table(['比赛','分组','构建','时长秒','字节','基础帧','技能日志','物品日志','伤害日志','已配对','未配对','额外','非选中主体','触发','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段','有移除','地标一致','越界存活点','异常天赋','直线未识别','追踪未识别','来源未知'],samples));
 const groupRows=[];
 for(const group of sorted(cohorts)){
  const {heroes,games,stats:s,maxBytes}=cohorts.get(group);
  groupRows.push([group,games,heroes.size,maxBytes,s.ability,s.item,s.damageRows,s.paired||0,s.miss||0,s.extra||0,
   s.instances,s.point,s.radius,s.legs,s.hits,s.intervals]);
 }
 files.set('groups.tsv',table(['分组','局数','英雄数','最大字节','技能日志','物品日志','伤害日志','配对','未配对','额外','全部实例','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段'],groupRows));
 const counts=[...new Set(index.map(r=>r[1]))].map(t=>{
  const rows=index.filter(r=>r[1]===t);
  return [t,rows.length,...status.map(s=>rows.filter(r=>r.at(-2)===s).length)];
 });
 counts.push(['形态条件',forms.length,...status.map(s=>forms.filter(r=>r.at(-1)===s).length)]);
 files.set('counts.tsv',table(['类别','合计',...status],counts));
 if(full)for(const [id,group] of samples)if(manifest.get(id)?.group!==group)errors.push([id,'unexpected group']);
 if(full)for(const id of manifest.keys())if(!samples.some(r=>r[0]===id))errors.push([id,'missing']);
 fs.mkdirSync(dir,{recursive:true});
 for(const [name,content] of files)fs.writeFileSync(path.join(dir,name),content);
 console.log('Matches',samples.length,'definitions',index.length,'conditions',forms.length,'unmatched',outliers.size);
 console.log(files.get('counts.tsv').trim());
 if(errors.length){
  console.error('Verification differences',JSON.stringify(errors));
  process.exitCode=1;
 }
}
module.exports={generate};
