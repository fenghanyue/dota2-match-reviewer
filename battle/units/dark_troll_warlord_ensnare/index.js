register('dark_troll_warlord_ensnare',{},()=>{

 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["dark_troll_warlord_ensnare","modifier_dark_troll_warlord_ensnare"].includes(k))return 'root';
 }
 return {stateCategory};
});
