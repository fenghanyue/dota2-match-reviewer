register('drow_ranger',{"aliases":["modifier_drowranger_wave_of_silence","modifier_drowranger_wave_of_silence_knockback"]},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==='modifier_drow_ranger_wave_of_silence_buff')return flags&2?'root':flags&4?'silence':'other';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_drowranger_wave_of_silence","drow_ranger_wave_of_silence","modifier_drow_ranger_wave_of_silence"].includes(k))return 'silence';
  if(k==="modifier_drowranger_wave_of_silence_knockback")return 'stun';
 }
 return {defaultSkill, stateCategory};
});
