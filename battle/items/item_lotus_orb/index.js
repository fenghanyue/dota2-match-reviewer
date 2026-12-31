register('item_lotus_orb',{},()=>{

 const defaultItem=k=>k==='item_lotus_orb';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_item_lotus_orb_active")return 'buff';
 }
 return {defaultItem, stateCategory};
});
