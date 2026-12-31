register('item_cyclone',{"aliases":["modifier_eul_cyclone"]},()=>{

 const defaultItem=k=>k==='item_cyclone';
 function stateCategory(k,flags){
  if(k==="modifier_eul_cyclone")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["item_cyclone","modifier_item_cyclone"].includes(k))return 'stun';
 }
 return {defaultItem, stateCategory};
});
