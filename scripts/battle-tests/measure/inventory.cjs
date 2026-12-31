'use strict';
const path=require('node:path'),vm=require('node:vm');
const {read,empty}=require('./helpers.cjs');
const scripts=path.resolve(__dirname,'../..');
const patch='7.42',root=path.resolve(scripts,'..');
const json=k=>JSON.parse(read(path.join(scripts,k+'-'+patch+'.json')));
const catalog=json('catalog'),meta=json('battle-behavior'),items=json('items-coverage');
const sheets=json('skills-coverage').officialHeroPageAbilities;
const talents=vm.runInNewContext(read(path.join(root,'web/talents.js'))+'\nTalentData');
const fixture=f=>read(path.join(scripts,'fixtures','battle',f+'.csv')).trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const manifest=new Map(fixture('samples').map(([group,id,build,sha,ability,item,damage])=>[id,{group,build,sha,ability,item,damage}]));
const baseline=new Map(fixture('baseline-19').map(([k,...rest])=>[k,rest]));
const tag=k=>k.startsWith('item_')?'物品':k.startsWith('special_bonus_')?'天赋':'技能';
const roleFlags=[[2,'被动'],[4,'无目标'],[8,'单位'],[16,'点地'],[32,'范围'],[128,'引导'],[512,'开关'],[4096,'自动施放']];

function createInventory(){
 const roster=new Map(),definitions=new Map(),variants=new Map(),trees=new Map();
 const outliers=new Map(),summonRows=[],samples=[],edgeCases=[],unknown=[],switches=[],proofs=[],views=[],errors=[],cohorts=new Map(),byKey=new Map();
 function entry(k,type=tag(k)){
  if(!definitions.has(k))definitions.set(k,{k,type,name:'',origins:new Set(),owners:new Set(),aliases:[],roles:[],forms:new Set(),games:new Set(),sample:'',event:'',builds:new Set(),stats:empty()});
  return definitions.get(k);
 }
 function form(row,name){
  if(!variants.has(row.k))variants.set(row.k,new Map());
  const forms=variants.get(row.k);
  if(!forms.has(name))forms.set(name,{total:0,blind:0,confirmation:0,radiusTest:0,point:0,flight:0,unit:0,checked:0,passed:0,sample:''});
  return forms.get(name);
 }
 function register(){
  for(const [hero,v] of Object.entries(catalog.heroes)){
   roster.set(hero,{...v,games:0,builds:new Set(),sample:'',blind:0});
   for(const [,a,b] of talents.tree(hero))for(const talent of [a,b]){
    const row=entry(talent.key);
    row.name=talent.name;row.owners.add(hero);row.origins.add('天赋树');
    if(!trees.has(hero))trees.set(hero,new Set());
    trees.get(hero).add(talent.key);
   }
   for(const [k,roles] of Object.entries(sheets[hero])){
    const row=entry(k);row.owners.add(hero);row.origins.add('英雄页');
    row.roles.push(...roles);
   }
  }
  for(const [type,entries] of Object.entries({ability:catalog.abilities,item:catalog.items})){
   const key=k=>type==='item'?'item_'+k:k;
   for(const [k,v] of Object.entries(entries)){
    const row=entry(key(k));
    if(!row.name)row.name=v.name;
    row.origins.add('目录');
   }
   for(const [alias,target] of Object.entries(catalog.aliases[type])){
    const row=definitions.get(key(target));
    if(row&&alias!==target)row.aliases.push(alias);
   }
  }
  for(const [tier,keys] of Object.entries(items.neutralTiers))for(const k of keys)entry('item_'+k).roles.push('中立'+tier+'级');
  for(const k of items.enchantments)entry('item_'+k).roles.push('中立附魔');
  for(const k of items.excludedUnnamedInternalKeys)entry('item_'+k).roles.push('未命名');
  for(const [k,[raw,max,innate,branches,traits]] of Object.entries(meta)){
   const row=entry(k),b=BigInt(raw);
   row.origins.add(k.startsWith('item_')?'物品页':'技能定义');
   for(const [flag,title] of roleFlags)if(b&BigInt(flag))row.roles.push(title);
   if(innate)row.roles.push('先天');
   row.roles.push(...traits);
   if(row.type==='技能')for(let n=1;n<=max;n++)row.forms.add('等级'+n);
   if(b&512n){row.forms.add('开');row.forms.add('关')}
   for(const t of branches)row.forms.add(t);
   for(const t of row.forms)form(row,t);
  }
  for(const k of baseline.keys())entry(k).origins.add('19局');
 }
 const innateRows=[],aimRows=[],timing=new Map(),mapChecks=[];
 register();
 return {catalog,sheets,talents,meta,manifest,baseline,entry,form,
  roster,definitions,variants,trees,outliers,summonRows,samples,edgeCases,unknown,switches,
  proofs,views,errors,cohorts,byKey,innateRows,aimRows,timing,mapChecks};
}
module.exports={createInventory};
