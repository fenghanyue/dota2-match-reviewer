register('lion',{},()=>{

 const validConnection=(skill,r)=>skill==='lion_mana_drain'&&r[6]>0&&r[8]===0;
 return {validConnection};
});
