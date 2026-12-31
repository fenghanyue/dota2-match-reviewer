register('lycan',{},()=>{

 const recommended=new Set(["lycan_howl","lycan_shapeshift","lycan_summon_wolves","lycan_wolf_bite"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_lycan_shapeshift")return 'buff';
 }
 return {defaultSkill, stateCategory};
});
