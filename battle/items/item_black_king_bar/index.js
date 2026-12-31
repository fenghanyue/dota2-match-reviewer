register('item_black_king_bar',{"aliases":["modifier_black_king_bar_immune"]},()=>{

 const defaultItem=k=>k==='item_black_king_bar';
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_black_king_bar_immune","modifier_item_black_king_bar_immune"].includes(k))return 'buff';
 }
 return {defaultItem, stateCategory};
});
