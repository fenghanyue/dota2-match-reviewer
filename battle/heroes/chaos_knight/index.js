register('chaos_knight',{},()=>{

 const recommended=new Set(["chaos_knight_armageddon","chaos_knight_armageddons_flank_end","chaos_knight_chaos_bolt","chaos_knight_phantasm","chaos_knight_reality_rift"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
