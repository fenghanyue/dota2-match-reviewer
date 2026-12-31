register('lycan',{},()=>{
 const wolves='lycan_summon_wolves';
 const howl='lycan_howl';
 const wolfBite='lycan_wolf_bite';
 const wolfShift='lycan_shapeshift';
 const wolfForm='modifier_'+wolfShift;
 const packHunter='lycan_pack_hunter';
 const lycanAux=k=>k==='modifier_'+howl||k.startsWith('modifier_'+packHunter)||
  k.startsWith('modifier_'+wolves+'_')||k.startsWith(wolfForm+'_')||k.startsWith('modifier_'+wolfBite);
 const recommended=new Set(["lycan_howl","lycan_shapeshift","lycan_summon_wolves","lycan_wolf_bite"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_lycan_shapeshift")return 'buff';
 }
 const hideOption=s=>lycanAux(s.kind);
 return {defaultSkill, stateCategory, hideOption};
});
