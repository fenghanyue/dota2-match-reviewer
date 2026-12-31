register('item_aegis',{
 globals:['shield','aegis']
},({art,img})=>{
 function drawGround({scene,overlay:{label},viewport:{px}}){
  for(const ground of scene.ground)label('item_aegis',px(ground),3,.5,art('item_aegis'),'落地');
 }
 function announcement({viewport:{px,inView,w},playback:{heroNames},paint:{circle,path},overlay:{label}},g){
  const a=g.point&&px(g.point),pic=g.h>=0?img('hero',heroNames[g.h]):'';
  const text=g.title;
  if(a&&inView(a,2)){
   circle(...a,7,'#181421d9','#ffe7b1',1.3);
   path([[a[0]-3,a[1]-3],[a[0]+3,a[1]+3]],'#ffe7b1',1.3);
   path([[a[0]-3,a[1]+3],[a[0]+3,a[1]-3]],'#ffe7b1',1.3);
  }
  label(g.g,a&&inView(a)?a:[w/2,1],1,Math.PI/2,pic,text,'#ffe5af');
 }
 return {announcement,layers:[
  {stage:'beforeGlobals',order:10,on:['ground'],draw:drawGround}
 ]};
});
