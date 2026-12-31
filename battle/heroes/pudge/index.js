register('pudge',{},()=>{

 const validConnection=(skill,r)=>skill==='pudge_meat_hook'&&r[6]>0&&r[8]===0;
 return {validConnection};
});
