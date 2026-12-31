register('centaur',{},()=>{

 const validConnection=(skill,r)=>skill==='centaur_mount'&&r[5]>0&&r[6]>0&&r[8]===0&&r[4]>=0&&r[5]===r[6];
 return {validConnection};
});
