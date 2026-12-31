register('medusa',{},()=>{

 const recommended=new Set(["medusa_cold_blooded","medusa_mystic_snake","medusa_split_shot","medusa_stone_gaze"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_medusa_stone_gaze")return 'buff';
  if(k==="modifier_medusa_stone_gaze_stone")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_medusa_gorgon_grasp_root")return 'root';
 }
 return {defaultSkill, stateCategory};
});
