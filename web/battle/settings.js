// Player controls, persistence and lookup of an owner's filter decisions.
// A preference object is allocated once per replay.
const BattleSettings=(()=>{
 'use strict';
 const {definition,owner,descriptors,profile,validKey}=BattleSources;
 const {millis}=BattleTimeline;
 const globalNames={death:'阵亡',shield:'破盾',tower:'掉塔',barracks:'掉兵营',roshan:'击杀肉山',aegis:'拿盾',buyback:'买活'};
 const globals=Object.keys(globalNames);
 const layers={areas:'范围',flights:'弹道',items:'物品',states:'受控'};
 const unitLayers={lanes:'兵线',neutrals:'野怪'};
 const categories={control:'群体控制',stun:'眩晕与限制行动',silence:'沉默与缴械',root:'缠绕',buff:'关键增益',other:'其他效果'};
 const groupKeys={global:'全局事件',skill:'技能释放',item:'物品使用',state:'增益和减益'};
 function timedState(skill,kind){
  const timer=definition(owner(skill))?.timedState;
  return timer?timer(skill,kind):kind===undefined?undefined:null;
 }
 const targetedChannels=Object.create(null),groupControl=Object.create(null);
 const omitItems=new Set(),omitEffects=new Set(),initial=new Map(),extras=new Map();
 for(const module of descriptors()){
  if(module.omitItem)omitItems.add(module.id);
  for(const key of module.omitEffects||[])omitEffects.add(key);
  if(module.initialEffects)initial.set(module.id,module.initialEffects);
  if(module.extraEffects)extras.set(module.id,module.extraEffects);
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
 function menu(data,b,effects){
  const skills=new Map();
  function add(table){
   for(const [id,entries] of table)if(data.heroNames.includes(id))
    for(const [key,value] of Object.entries(entries))effects.set(key,value);
  }
  add(initial);
  for(const [slot,name] of data.heroNames.entries()){
   const id=Replay.key(name),keys=new Set(BattleCatalog.heroes[id]||[]);
   definition(id)?.panel?.(keys,b);
   skills.set(slot,keys);
  }
  for(const [kind,value] of Object.entries(Replay.effect))if(!omitEffects.has(kind))effects.set(kind,value);
  add(extras);
  return skills;
 }
 function permits({data,p,stolen}){
  return function allowedKey(k,j,c){
   if(!validKey(k))return false;
   const permit=definition(owner(k))?.permit;
   if(permit&&!permit(k,Replay.key(data.heroNames[j]),p))return false;
   return k.startsWith('item_')?p.layers.items&&allowed(p,'item',k):allowed(p,'skill',k,stolen(c));
  };
 }
 function choicesFor({b,statuses,skills,effects,castKey,showCast,slot,stolen,stateAllowed,sourceKnown,hasEvidence}){
  // Defaults are entirely versioned. Extra names (e.g. stolen abilities or
  // sub-skills absent from the hero page) require past, visible evidence.
  // Rebuild the list on opening settings, including after a backwards seek.
  function collect(seconds,side){
   const time=millis(seconds);
   const groups=new Map([...skills].map(([slot,keys])=>[slot,new Set(keys)]));
   const states=new Map(effects),items=new Set(BattleCatalog.items),flags=new Map();
   for(const id of omitItems)items.delete(id);
   for(const c of b?.casts||[]){
    if(!Array.isArray(c)||c[0]>time||!showCast(c,side,c[0]))continue;
    const k=castKey(c);
    if(!validKey(k)||definition(owner(k))?.hideButton?.(k,c,hasEvidence))continue;
    if(k.startsWith('item_'))items.add(k);
    else{
     // A clone can share the selected hero's name but never its handle.
     // Keep spells without a confirmed roster owner in their own group.
     const owner=slot(c[2])?c[2]:slot(c[24])?c[24]:slot(c[22])?c[22]:-1;
     if(!groups.has(owner))groups.set(owner,new Set());
     groups.get(owner).add(k);
     if(stolen(c))flags.set(owner+':'+k,true);
    }
   }
   for(const list of statuses)for(const s of list){
    if(!validKey(s.kind)||s.end<=s.from)continue;
    const effect=owner(s.kind),skill=owner(s.skill);
    if(definition(effect)?.hideOption?.(s)||skill!==effect&&definition(skill)?.hideOption?.(s))continue;
    const t=millis(s.from);
    if(t>time||!stateAllowed(s,side,t)||!sourceKnown(s,side,t))continue;
    if(s.flags)flags.set(s.kind,s.flags);
    if(!states.has(s.kind)&&validKey(s.skill))states.set(s.kind,[s.tag,s.skill,s.benefit]);
   }
   return {groups,states,items,flags};
  }
  return (seconds,side)=>{
   if(!profile?.enabled)return collect(seconds,side);
   const token=profile.enter('index.choices');
   try{return collect(seconds,side)}
   finally{profile.leave(token)}
  };
 }
 return Object.freeze({menu,permits,choicesFor,timedState,category,priority,generic,globals,globalNames,layers,unitLayers,categories,groupKeys,targetedChannels,groupControl,save,select,chosen,defaults,allowed,preferences});
})();
