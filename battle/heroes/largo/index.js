register('largo',{"regionWidths":[27]},()=>{

 function validateRegion(r,i,{raw,fail}){
  if(raw.names[r[25]]!=='dota_item_rune'||!Number.isInteger(r[26])||r[26]< -1||r[26]>255)fail('regions',i);
 }
 return {validateRegion};
});
