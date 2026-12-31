register('enraged_wildkin_tornado',{},()=>{

 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["enraged_wildkin_tornado","modifier_enraged_wildkin_tornado"].includes(k))return 'stun';
 }
 return {stateCategory};
});
