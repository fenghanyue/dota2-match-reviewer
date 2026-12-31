register('item_satanic',{},()=>{

 const defaultItem=k=>k==='item_satanic';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_item_satanic_unholy")return 'buff';
 }
 return {defaultItem, stateCategory};
});
