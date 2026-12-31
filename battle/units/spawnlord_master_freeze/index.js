register('spawnlord_master_freeze',{},()=>{

 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_spawnlord_master_freeze_root","spawnlord_master_freeze","modifier_spawnlord_master_freeze"].includes(k))return 'stun';
 }
 return {stateCategory};
});
