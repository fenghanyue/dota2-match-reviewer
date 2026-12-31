register('item_wind_waker',{"aliases":["modifier_wind_waker"]},()=>{

 const defaultItem=k=>k==='item_wind_waker';
 function stateCategory(k,flags){
  if(k==="modifier_wind_waker")return 'stun';
 }
 return {defaultItem, stateCategory};
});
