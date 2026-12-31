register('events_map',{
 anonymous:['flight','timer']
},({color,esc,art,clamp,img})=>{
 function flight({viewport:{px},paint:{path,circle}},f){
  const a=px(f.tail),b=px(f.head),tint='#f8e5c7';
  path([a,b],tint+'88',.95);circle(...b,1.4,tint);
 }
 function timer({points,overlay:{pinAnnotation}},m){
  const pin = points.find(p => p.i === m.target);
  if (!pin) return;
  const tint = m.hot ? '#ff7459' : m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc('' + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.hot || m.caption) ? '<b>' + (m.hot ? '过热 ' : m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : m.hot ? 63 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function drawUnits({layers:{units,unitHidden,paintUnder,paintOver},viewport:{px,inView,unit,zoom},paint:{circle,ctx,path}}){
  const targets=[];
  for(const creep of units){
   if(unitHidden(creep.handle))continue;
   const [x,y]=px([creep.x,creep.y]);
   if(!inView([x,y],14))continue;
   const {kind,team,hp}=creep,wild=kind>=4,boss=kind>=6;
   const tint=team===2?'#53f5b1':team===3?'#ff696c':kind===5?'#ffb351':'#ffda76';
   const r=boss?clamp(unit*80,7.5,11):clamp(unit*42,wild?2.65:2.15,5)+(kind===5||kind===3?1:0);
   const edge='#10161f';
   paintUnder(creep.handle,x,y,r);
   if(creep.targeted)targets.push([x,y,r+2.5]);
   if(boss){
    circle(x,y,r,edge,tint,1.3);
    ctx.fillStyle=tint;ctx.font='bold '+Math.round(r*1.35)+'px sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(kind===6?'肉':'魔',x,y);
   }else if(wild){
    ctx.beginPath();
    ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
    ctx.fillStyle=tint;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.9;ctx.stroke();
    if(kind===5){
     path([[x,y-r*.5],[x+r*.5,y],[x,y+r*.5],[x-r*.5,y],[x,y-r*.5]],edge,1);
    }
   }else if(kind===3){
    ctx.fillStyle=edge;ctx.fillRect(x-r-1,y-r*.75-1,r*2+2,r*1.5+2);
    ctx.fillStyle=tint;ctx.fillRect(x-r,y-r*.75,r*2,r*1.5);
    if(zoom>=2)path([[x-r*.52,y],[x+r*.52,y]],edge,1.4);
   }else{
    circle(x,y,r,tint,edge,1);
    if(kind===1)circle(x,y,r*.45,edge);
    if(kind===2){
     path([[x,y-r*.5],[x,y-r*2.4],[x+r*1.3,y-r*1.9],[x,y-r*1.5]],edge,2.5);
     path([[x,y-r*.5],[x,y-r*2.4],[x+r*1.3,y-r*1.9],[x,y-r*1.5]],tint,1.25);
    }
   }
   paintOver(creep.handle,x,y,r);
   if(zoom>=3||boss&&zoom>=1.8){
    const width=boss?26:Math.round(r*2+4);
    ctx.fillStyle=edge;ctx.fillRect(x-width/2-1,y+r+1,width+2,3.5);
    ctx.fillStyle=tint;ctx.fillRect(x-width/2,y+r+2,Math.max(1,width*hp/100),1.5);
   }
  }
  for(const [x,y,r] of targets){
   circle(x,y,r,null,'#09141dc9',2.8);
   circle(x,y,r,null,'#fff',1.2);
  }
 }
 function drawPurges({scene,points,overlay:{claimed,label}}){
  for(const who of scene.purges){
   if(claimed.has(who))continue;
   const pin=points.find(p=>p.i===who);
   if(pin)label('purge',[pin.u,pin.v],2,-1.4,'','驱散','#b3ffe3');
  }
 }
 function announcement({viewport:{px,inView,w},playback:{heroNames},paint:{circle,path},overlay:{label}},g){
  const a=g.point&&px(g.point),pic=g.h>=0&&['death','buyback'].includes(g.g)?img('hero',heroNames[g.h]):'';
  const text=g.g==='roshan'?'肉山被击杀':g.title;
  if(a&&inView(a,2)){
   circle(...a,7,'#181421d9','#ffe7b1',1.3);
   path([[a[0]-3,a[1]-3],[a[0]+3,a[1]+3]],'#ffe7b1',1.3);
   path([[a[0]-3,a[1]+3],[a[0]+3,a[1]-3]],'#ffe7b1',1.3);
  }
  label(g.g,a&&inView(a)?a:[w/2,1],1,Math.PI/2,pic,text,'#ffe5af');
 }
 return {flight,timer,announcement,layers:[
  {stage:'units',order:10,on:[],draw:drawUnits},
  {stage:'afterHits',order:40,on:['purges'],draw:drawPurges}
 ]};
});
