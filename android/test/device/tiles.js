(()=>{
  const canvas=document.querySelector('#mapTiles');
  if(!canvas?.hidden||canvas.width||canvas.height)return 'FAIL initial map';
  window.tileResult=null;
  (async()=>{
    const decode=window.createImageBitmap,images=[],samples=[];
    // Hold each native bitmap until reset, so only an explicit close
    // can return its dimensions to zero during this check.
    window.createImageBitmap=async(...args)=>{
      const b=await decode.apply(window,args);images.push(b);return b;
    };
    try{
      const probe=document.createElement('canvas'),reader=probe.getContext('2d',{willReadFrequently:true});
      for(const z of [4,8]){
        setZoom(z===8?12:z);
        if(zoom!==z)throw Error('zoom limit '+zoom);
        if(z===8){panX=panY=1-z;renderMap()}
        const limit=performance.now()+30000;
        for(;;){
          await new Promise(resolve=>setTimeout(resolve,100));
          if(performance.now()>limit)throw Error('incomplete tiles at '+z);
          if(canvas.hidden||!canvas.width)continue;
          probe.width=canvas.width;probe.height=canvas.height;
          reader.drawImage(canvas,0,0);
          if(reader.getImageData(0,0,probe.width,probe.height).data.every((v,i)=>i%4!==3||v===255))break;
        }
        const live=images.filter(b=>b.width),bytes=live.reduce((n,b)=>n+4*b.width*b.height,0);
        if(!bytes||bytes>24*1024**2||probe.width>1440)throw Error('tile budget '+bytes);
        samples.push(z+'x '+live.length+' tiles '+bytes+' B');
        setZoom(1);
        if(images.some(b=>b.width)||!canvas.hidden||canvas.width||canvas.height)throw Error('release');
      }
      return 'PASS map tiles '+samples.join(', ')+' reset 0 B';
    }finally{window.createImageBitmap=decode}
  })().then(s=>window.tileResult=s,e=>window.tileResult='FAIL '+e);
  return true;
})()
