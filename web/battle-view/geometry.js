// Canvas primitives work only on projected screen coordinates and lengths.
function createBrush(ctx,unit,tau){
 function path(coords,tint,width=1,dash=[]){
  ctx.beginPath();ctx.setLineDash(dash);
  ctx.moveTo(...coords[0]);for(let i=1;i<coords.length;i++)ctx.lineTo(...coords[i]);
  ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.stroke();ctx.setLineDash([]);
 }
 function circle(x,y,r,fill,stroke,width=1,dash=[]){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
 }
 function arrow(a,b,tint,width,dashed=false){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  path([a,b],tint,width,dashed?[4,3]:[]);
  const e=width*1.6+2;
  const wing=d=>[b[0]-e*Math.cos(angle+d),b[1]-e*Math.sin(angle+d)];
  path([wing(-.65),b,wing(.65)],tint,width);
 }
 function band(a,b,start,end,tint,wall=false,warning=false,formation=null){
  const d=Math.atan2(b[1]-a[1],b[0]-a[0]),u=-Math.sin(d),v=Math.cos(d);
  const offset=([x,y],r)=>[x+u*r,y+v*r];
  const polygon=[offset(a,start),offset(b,end),offset(b,-end),offset(a,-start)];
  ctx.beginPath();ctx.moveTo(...polygon[0]);
  for(const xy of polygon.slice(1))ctx.lineTo(...xy);
  ctx.closePath();ctx.fillStyle=tint+(warning?'15':'28');ctx.fill();
  ctx.strokeStyle=tint+'b0';ctx.lineWidth=1.2;
  if(warning)ctx.setLineDash([4,3]);
  ctx.stroke();
  if(warning){ctx.setLineDash([]);return}
  if(!wall){arrow(a,b,tint,1.5);return}
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(formation!==null&&length>0){
   const f=Math.min(.5,formation*unit/length);
   const mid=a.map((x,i)=>(x+b[i])/2);
   a=a.map((x,i)=>mid[i]+(x-mid[i])*2*f);
   b=b.map((x,i)=>mid[i]+(x-mid[i])*2*f);
  }
  path([a,b],tint,1.7);
  const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/8);
  for(let i=0;i<n;i++){
   const mid=a.map((x,j)=>x+(b[j]-x)*(i+.5)/n);
   path([offset(mid,-start*.7),offset(mid,start*.7)],'#e1f9fece',1.5);
  }
 }
 function drawChain(a,b,tint){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if(len<1)return;
  path([a,b],'#130d0ecc',3.4);
  path([a,b],tint+'c4',1.25);
  const step=7,n=Math.floor(len/step),ux=dx/len,uy=dy/len,pxv=-uy,pyv=ux;
  for(let i=1;i<n;i++){
   const cx=a[0]+ux*i*step,cy=a[1]+uy*i*step,lw=i%2?2.1:1.3;
   path([[cx-pxv*lw,cy-pyv*lw],[cx+pxv*lw,cy+pyv*lw]],i%2?'#ffe6d2d8':tint,i%2?1.25:1.05);
  }
 }
 function drawHookHead(tip,angle,tint){
  const c=Math.cos(angle),s=Math.sin(angle);
  const pt=(x,y)=>[tip[0]+x*c-y*s,tip[1]+x*s+y*c];
  const spine=[pt(-7,0),pt(3.5,0)];
  const sickle=[pt(3.5,0),pt(1,5.2),pt(-4.8,6.2),pt(-6.2,3.1)];
  const barb=[pt(1.2,0),pt(-2.8,-3.8)];
  for(const [stroke,lw] of [['#140d0e',3.6],[tint,1.85]]){
   path(spine,stroke,lw);path(sickle,stroke,lw);path(barb,stroke,lw*.9);
  }
  circle(...pt(3.5,0),1.5,'#fff4eb');
 }
 function displacement(a,b,ink){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1)return;
  path([a,b],'#16142f',4);arrow(a,b,ink,2.4);circle(...a,2.3,ink,'#16142f',1);
 }
 return {ctx,path,circle,arrow,band,drawChain,drawHookHead,displacement};
}
