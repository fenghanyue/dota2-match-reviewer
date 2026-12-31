register('item_bloodthorn',{"aliases":["modifier_bloodthorn_debuff"]},()=>{

 const defaultItem=k=>k==='item_bloodthorn';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_bloodthorn_debuff")return 'silence';
 }
 return {defaultItem, stateCategory};
});
