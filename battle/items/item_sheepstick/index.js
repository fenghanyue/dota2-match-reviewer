register('item_sheepstick',{"aliases":["modifier_sheepstick_debuff"]},()=>{

 const defaultItem=k=>k==='item_sheepstick';
 function stateCategory(k,flags){
  if(k==="modifier_sheepstick_debuff")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["item_sheepstick","modifier_item_sheepstick"].includes(k))return 'stun';
 }
 return {defaultItem, stateCategory};
});
