register('troll_warlord',{},()=>{

 const validConnection=(skill,r)=>skill==='troll_warlord_battle_trance'&&r[5]>0&&r[6]>0&&r[8]===0;
 return {validConnection};
});
