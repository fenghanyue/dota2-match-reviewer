// Player controls, persistence and lookup of an owner's filter decisions.
// A preference object is allocated once per replay.
const BattleSettings=(()=>{
 'use strict';
 const {definition,owner,descriptors}=BattleSources;
 const globalNames={death:'阵亡',shield:'破盾',tower:'掉塔',barracks:'掉兵营',roshan:'击杀肉山',aegis:'拿盾',buyback:'买活'};
 const globals=Object.keys(globalNames);
 const layers={areas:'范围',flights:'弹道',items:'物品',states:'受控'};
 const unitLayers={lanes:'兵线',neutrals:'野怪'};
 const categories={control:'群体控制',stun:'眩晕与限制行动',silence:'沉默与缴械',root:'缠绕',buff:'关键增益',other:'其他效果'};
 const groupKeys={global:'全局事件',skill:'技能释放',item:'物品使用',state:'增益和减益'};
 function timedState(skill,kind){
  return definition(owner(skill))?.timedState?.(skill,kind)??null;
 }
 const targetedChannels=Object.create(null),groupControl=Object.create(null);
 for(const module of descriptors()){
  Object.assign(targetedChannels,module.targetedChannels);
  Object.assign(groupControl,module.groupControl);
 }
 Object.freeze(targetedChannels);
 Object.freeze(groupControl);
 const priority=(k,flags)=>Object.keys(categories).indexOf(category(k,flags));
 const generic=rank=>Object.values(categories)[rank]||'状态效果';
 function category(k,flags=0){
  return definition(owner(k))?.stateCategory?.(k,flags)??definition('events_legacy').stateCategory(k,flags);
 }
 function defaults(){
  return {layers:{areas:true,flights:true,items:true,states:true,attacks:false,lanes:true,neutrals:true},global:true,skill:true,item:true,state:true,
   globalMode:'default',skillMode:'default',itemMode:'default',stateMode:'default',overrides:{},categories:{}};
 }
 const storageKey='replay.map.v1';
 function preferences(){
  const p=defaults();
  try{
   const saved=JSON.parse(localStorage.getItem(storageKey));
   if(!saved)return p;
   for(const key of Object.keys(groupKeys)){
    if(typeof saved[key]==='boolean')p[key]=saved[key];
    if(['default','all','none','ultimate'].includes(saved[key+'Mode']))p[key+'Mode']=saved[key+'Mode'];
   }
   for(const key of Object.keys(p.layers))if(typeof saved.layers?.[key]==='boolean')p.layers[key]=saved.layers[key];
   for(const key of Object.keys(categories))if(typeof saved.categories?.[key]==='boolean')p.categories[key]=saved.categories[key];
   for(const [key,value] of Object.entries(saved.overrides||{}))
    if(/^(global|item|skill|state):[a-z0-9_]{1,96}$/.test(key)&&typeof value==='boolean')p.overrides[key]=value;
  }catch{ /* Private storage may be unavailable. Keep session preferences. */ }
  return p;
 }
 function save(p){
  try{localStorage.setItem(storageKey,JSON.stringify(p));return true}catch{return false}
 }
 function select(p,g,mode){
  p[g]=true;p[g+'Mode']=mode;
  for(const k of Object.keys(p.overrides))if(k.startsWith(g+':'))delete p.overrides[k];
  if(g==='state')p.categories={};
 }
 function chosen(p,g,k,flags){
  const override=p.overrides[g+':'+k];
  if(typeof override==='boolean')return override;
  if(g==='state'&&Object.hasOwn(p.categories,category(k,flags)))return p.categories[category(k,flags)];
  const mode=p[g+'Mode'];
  if(mode==='none'||mode==='all')return mode==='all';
  if(g==='global')return true;
  const module=definition(owner(k));
  if(g==='item')return module?.defaultItem?.(k)??false;
  if(g==='state')return !!module?.defaultState?.(k)||category(k,flags)!=='other';
  return (module?.defaultSkill??definition('events_legacy').defaultSkill)(k,mode,flags);
 }
 function allowed(p,g,k,flags){return p[g]&&chosen(p,g,k,flags)}
 return Object.freeze({timedState,category,priority,generic,globals,globalNames,layers,unitLayers,categories,groupKeys,targetedChannels,groupControl,save,select,chosen,defaults,allowed,preferences});
})();
