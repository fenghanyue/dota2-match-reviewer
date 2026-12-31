register('huskar',{},()=>{

 const validConnection=(skill,r)=>skill==='huskar_life_break'&&r[5]>0&&r[6]===0&&r[8]!==0;
 return {validConnection};
});
