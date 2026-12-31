register('spirit_breaker',{},()=>{

 const validConnection=(skill,r)=>skill==='spirit_breaker_charge_of_darkness'&&r[5]>0&&r[6]>0;
 return {validConnection};
});
