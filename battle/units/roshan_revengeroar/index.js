register('roshan_revengeroar',{},()=>{

 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_roshan_revengeroar_disarm")return 'silence';
 }
 return {stateCategory};
});
