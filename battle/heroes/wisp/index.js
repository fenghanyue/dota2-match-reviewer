register('wisp',{"fields":["ioTethers"]},()=>{
 const ioTether='wisp_tether';
 const ioRadiusButtons=new Set(['wisp_spirits_in','wisp_spirits_out']);
 function validateEvidence({raw,fail,records,stamp,track}){
  if(raw.ioTethers!==undefined){
   if(!records(raw.ioTethers))fail('ioTethers');
   const confirmed=new Map((raw.connections||[]).filter(r=>raw.names[raw.casts[r[2]]?.[1]]===ioTether)
    .map(r=>[r.slice(0,4).join(':'),r])),seen=new Set();
   for(const [i,r] of raw.ioTethers.entries()){
    if(!Array.isArray(r)||r.length!==7||!r.slice(0,5).every(Number.isInteger))fail('ioTethers',i);
    const id=r.slice(0,4).join(':'),row=confirmed.get(id);
    if(!row||seen.has(id)||r[4]<0||r[4]>2||!Array.isArray(r[5])||r[5].length%2||
       !track(r[6],4)||row[4]!==-1&&r[6].length||!r[5].length&&!r[6].length)fail('ioTethers',i);
    seen.add(id);
    for(let j=0,end=r[0];j<r[5].length;j+=2){
     const a=r[5][j],b=r[5][j+1];
     if(!stamp(a)||!stamp(b)||a<end||b<=a||b>r[1])fail('ioTethers',i);
     end=b;
    }
    for(let j=0;j<r[6].length;j+=4)if(r[6][j]<r[0]||r[6][j]>=r[1]||
      !r[6].slice(j+1,j+4).every(Number.isInteger)||r[6][j+1]<=0||r[6][j+1]>=32768||
      r[6][j+2]<=0||r[6][j+2]>=32768||r[6][j+3]<0||r[6][j+3]>15)fail('ioTethers',i);
   }
  }
 }
 const validConnection=(skill,r)=>skill==='wisp_tether'&&r[5]>0&&r[6]>0;
 const recommended=new Set(["wisp_overcharge","wisp_relocate","wisp_spirits","wisp_tether"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function panel(keys){
  for(const k of keys)if(ioRadiusButtons.has(k))keys.delete(k);
 }
 const hideButton=k=>ioRadiusButtons.has(k);
 return {validateEvidence, validConnection, defaultSkill, panel, hideButton};
});
