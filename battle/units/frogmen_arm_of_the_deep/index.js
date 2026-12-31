register('frogmen_arm_of_the_deep',{},()=>{

 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_frogmen_arm_of_the_deep_stun")return 'stun';
 }
 return {stateCategory};
});
