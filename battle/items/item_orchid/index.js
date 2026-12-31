register('item_orchid',{"aliases":["modifier_orchid_malevolence_debuff"]},()=>{

 const defaultItem=k=>k==='item_orchid';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_orchid_malevolence_debuff")return 'silence';
 }
 return {defaultItem, stateCategory};
});
