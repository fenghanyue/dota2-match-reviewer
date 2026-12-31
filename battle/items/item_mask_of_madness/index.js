register('item_mask_of_madness',{},()=>{

 const defaultItem=k=>k==='item_mask_of_madness';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_item_mask_of_madness_berserk")return 'buff';
 }
 return {defaultItem, stateCategory};
});
