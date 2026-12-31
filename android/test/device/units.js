(()=>{
  if(!battle.hasCreeps)return 'FAIL missing map units';
  const menu=document.querySelector('#mapLayers');
  const toggle=k=>document.querySelector('#quickLayers [data-layer='+k+']').click();
  const canvas=document.querySelector('#battleCanvas');
  // Repeated reads from the map itself can switch Chromium
  // from GPU to software rasterization halfway through a test.
  const probe=document.createElement('canvas');
  const reader=probe.getContext('2d',{willReadFrequently:true});
  const pixels=()=>{
    probe.width=canvas.width;probe.height=canvas.height;
    reader.drawImage(canvas,0,0);
    return reader.getImageData(0,0,probe.width,probe.height).data;
  };
  const units=()=>battle.unitsAt(95000);
  const baseline=JSON.stringify(units());
  if(!units().some(u=>u.kind<4)||!units().some(u=>u.kind>=4))return 'FAIL empty layers';
  menu.click();
  for(const side of ['rad','dire','all']){
    setView(side);seek(95);
    if(JSON.stringify(units())!==baseline)return 'FAIL units in '+side;
    const all=pixels();
    toggle('lanes');
    const neutral=pixels();
    if(units().some(u=>u.kind<4)||all.every((v,i)=>v===neutral[i]))return 'FAIL lanes';
    toggle('neutrals');
    const off=pixels();
    if(units().length||off.every((v,i)=>v===neutral[i]))return 'FAIL neutrals';
    seek(20);seek(95);
    toggle('neutrals');toggle('lanes');
    if(JSON.stringify(units())!==baseline)return 'FAIL restored unit state '+side;
    const restored=pixels();
    if(restored.length!==all.length||restored.some((v,i)=>v!==all[i]))return 'FAIL restored pixels '+side;
  }
  menu.click();
  return 'PASS map units='+units().length+' in three views';
})()
