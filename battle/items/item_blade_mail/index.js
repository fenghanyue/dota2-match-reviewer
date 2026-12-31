register('item_blade_mail',{},()=>{

 const defaultItem=k=>k==='item_blade_mail';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_item_blade_mail_reflect")return 'buff';
 }
 return {defaultItem, stateCategory};
});
