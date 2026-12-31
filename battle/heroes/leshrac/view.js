register('leshrac',{
 colors:{'leshrac_split_earth':'#a7f4ff','leshrac_diabolic_edict':'#ff9976','leshrac_greater_lightning_storm':'#cf9cff'},
 details:['earth-stun']
},({color,art,title,switchText,switchName,tau,esc,clamp})=>{
 const earth='leshrac_split_earth';
 const edict='leshrac_diabolic_edict';
 const channelOutcomes={'interrupted':'蓄力打断'};
 function area({viewport:{px,unit,zoom,inView},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (z.axis) {
    const end = px(z.axis);
    if (r > 0) {
      const start = [x, y], wall = z.shape === 2, ink = wall ? '#a0e8ff' : tint;
      band(start, end, r, r, ink, wall, z.warning);
      if (wall && !z.warning)
        hatch(start, end, r, ink, '#e1f9fece', z.formation == null ? null : z.formation * unit);
    } else path([[x, y], end], '#ccacff', 2.5);
    if (zoom >= 2.1) label(k, end, 5, -.65, art(k), title(k), tint, z.cast);
    return;
  }
  if (!inView([x, y], r + 3)) return;
  if (z.impact) {
    ctx.save();
    ctx.globalAlpha = 1 - z.phase * z.phase;
    if (r > 0) {
      circle(x, y, r, tint + '36', tint, 1.8, []);
      circle(x, y, r * (.45 + .55 * z.phase), null, tint, 1.2);
    } else {
      path([[x - 4, y], [x + 4, y]], tint, 2);
      path([[x, y - 4], [x, y + 4]], tint, 2);
    }
    ctx.restore();
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), title(k), tint, z.cast);
    return;
  }
  if (z.unit) {
    if (r > 0) circle(x, y, r, null, tint, 1.1, [4, 4]);
    circle(x, y, 4, '#111e29', tint, 1.3);
    path([[x - 2, y], [x + 2, y]], tint);
    path([[x, y - 2], [x, y + 2]], tint);
    if (zoom >= 2.5 && z.unitKey && inView([x, y], 8) && !unitGroups.has(z.cast)) {
      // Keep at most one secondary caption for a group such as ten wards.
      unitGroups.add(z.cast);
      label(k, [x, y], 8, -.6, art(k), title(k));
    }
    return;
  }
  if (!z.radius) {
    circle(x, y, 4, tint + '88', tint, 1.2);
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), z.warning ? '预警' : title(k), tint, z.warning ? null : z.cast);
    return;
  }
  {
    const band = z.shape === 1;
    circle(x, y, r, band ? null : tint + (z.warning ? '0b' : '20'), tint, z.warning ? 1 : 1.4, z.warning ? [2, 5] : [6, 4]);
    if (band && r > 4) circle(x, y, r - 4, null, tint + 'aa', 1);
    const a = -.55;
    if (zoom >= 2.1) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function cast({scene,points,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded || scene.leshAuras?.some(z => z.actor === c.actor && z.key === c.key && z.remaining > 0)) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function toggle({points,viewport:{px,zoom},overlay:{label}},c){
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const a = pin ? [pin.u, pin.v] : px(c.point);
  label(k, a, 7, -1.1, art(k), (zoom >= 2 ? switchName(k) + ' · ' : '') + switchText(k, true), '#93ffcb');
 }
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
 }
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,band,path,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.cone) {
    const near = f.cone[2] * unit,
      far = f.cone[3] * unit;
    if (near !== far) band(px(f.cone.slice(0, 2)), b, near, far, tint);else if (zoom >= 2 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .5) {
      // A narrow projectile only affects its moving front. Leave the
      // space it has already passed clear, even on a long-range shot.
      const d = Math.atan2(b[1] - a[1], b[0] - a[0]),
        x = Math.sin(d) * far,
        y = Math.cos(d) * far;
      path([[b[0] - x, b[1] + y], [b[0] + x, b[1] - y]], tint + '95', 1.2, [3, 3]);
    }
  }
  if (f.attack) {
    path([a, b], tint + '88', .95);
    circle(...b, 1.4, tint);
    return;
  }
  {
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = tint;
    path([a, b], tint + '50', 6);
    arrow(a, b, tint, 2.1);
    circle(...b, 2.3, '#fff');
    ctx.restore();
  }
  if (zoom >= 2 && inView(b, 8)) {
    const group = trails.find(g => g.key === f.key && g.cast === f.cast && g.actor === f.actor && Math.hypot(g.point[0] - b[0], g.point[1] - b[1]) <= 64);
    if (group) group.count++;else trails.push({
      key: f.key,
      cast: f.cast,
      actor: f.actor,
      point: b,
      count: 1
    });
  }
 }
 function flightLabel({overlay:{label}},g){
  label(g.key,g.point,3,-.9,'',title(g.key)+(g.count>1?' ×'+g.count:''));
 }
 function hit({scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const [x, y] = px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.key === earth) {
    circle(x, y, size / 2 + 3 + hit.phase * 6, null, tint, 1.7);
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{label},paint:{ctx,circle},viewport:{size,px}},c){
  const pin = points.find(q => q.i === c.actor);
  if (c.interrupted) {
    if (pin) label(c.key, [pin.u, pin.v], 2, -1, art(c.key), '提前结束');
    return;
  }
  if (pin) {
    if (c.truncated) label(c.key, [pin.u, pin.v], 1, -1, art(c.key), '录像结束');
    const frac = c.normal > 0 ? Math.min(1, c.elapsed / c.normal) : .33;
    const a = c.normal > 0 ? -Math.PI / 2 : c.elapsed / 200;
    ctx.beginPath();
    ctx.arc(pin.u, pin.v, size / 2 + 3, a, a + tau * frac);
    ctx.strokeStyle = color(c.key);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (c.dest) {
    const a = px(c.dest);
    circle(...a, 10, '#7de9fb26', '#9cf1ff', 1.4, [3, 3]);
    label(c.key, a, 5, -1, '', '传送');
  }
 }
 function timer({points,overlay:{pinAnnotation}},m){
  const pin = points.find(p => p.i === m.target);
  if (!pin) return;
  const tint = m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc('' + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.caption) ? '<b>' + (m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function drawAuras({scene,points,viewport:{px,unit,inView},paint:{circle},overlay:{pinAnnotation}}){
  for(const z of scene.leshAuras||[]){
   const [u,v]=px(z.point),tint=color(z.key),r=z.radius*unit;
   if(r>0&&inView([u,v],r+3)){
    circle(u,v,r,tint+'10',tint+'bd',1.6,z.key===edict?[5,3]:[]);
    if(z.frozen)circle(u,v,3,tint,'#2e1b20',1);
   }
   if(!z.remaining||!inView([u,v],16))continue;
   const anchor=z.frozen?{u,v,anchorColor:tint}:points.find(p=>p.i===z.actor);
   if(!anchor)continue;
   const clock=(Math.max(100,z.remaining)/1000).toFixed(1);
   const content='<span aria-label="'+esc(title(z.key)+' · 剩余 '+clock+' 秒')+'">'+art(z.key)+'<b>'+clock+'</b></span>';
   pinAnnotation(anchor,42,18,'battleHeroMark battleStatusTimer clockTimer',content,'--mark-color:'+tint+';',false,true);
  }
 }
 function drawEarth({scene,time,viewport:{px,unit,inView},paint:{circle,ctx,path}}){
  for(const z of scene.splitEarth||[]){
   const [x,y]=px(z.point),r=z.radius*unit;
   if(!inView([x,y],r+3))continue;
   if(z.warning){
    circle(x,y,r,'#86deff12','#a7f4ffce',1.6,[4,3]);
   }else{
    ctx.save();ctx.globalAlpha=clamp(1-(time-z.from)/275,0,1);
    circle(x,y,r,'#a3f5ff73','#f4ffff',2);
    for(let j=0;j<7;j++){
     const a=tau*j/7,pt=(d,b)=>[x+r*d*Math.cos(b),y+r*d*Math.sin(b)];
     path([pt(.14,a),pt(.58,a-.23),pt(.91,a)],'#eeffff',1.7);
    }
    ctx.restore();
   }
  }
 }
 function drawEarthWindup({scene,points,overlay:{pinAnnotation},viewport:{size}}){
  function channelBar(pin,c){
   const state=c.outcome||(c.interrupted?'interrupted':null);
   const end=Object.hasOwn(channelOutcomes,state)?channelOutcomes[state]:c.truncated?'录像结束':'';
   if(end){
    const tint=state==='interrupted'?'#ffaaa4':color(c.key);
    return pinAnnotation(pin,65,17,'battleChannelResult','<span data-outcome="'+esc(state||'truncated')+'">'+end+'</span>',
     '--channel-color:'+tint+';',true);
   }
   const known=c.normal>0,percent=known?Math.round(clamp(c.elapsed/c.normal,0,1)*100):0;
   const value=known?' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"':'';
   return pinAnnotation(pin,Math.round(size*1.45),8,'battleChannelBar',
    '<span role="progressbar" aria-label="'+esc(title(c.key)+'蓄力')+'"'+value+'><i></i></span>',
    '--channel-color:'+color(c.key)+';--channel-progress:'+(known?percent:35)+'%;',true);
  }
  if(scene.earthWindup){
   const pin=points.find(p=>p.i===scene.earthWindup.actor);
   if(pin)channelBar(pin,scene.earthWindup);
  }
 }
 function drawStormBolts({points,time,scene,paint:{ctx,path,circle},viewport:{px,size}}){
  // A short, deterministic arc. Each segment is taken from the current
  // flight, clipped to the playhead. Use the displaced pin for the halo
  // only; the start, trail and stop stay in world coordinates.
  function lightning(m,start,head){
   const ink='#8fddff',pin=points.find(p=>p.i===m.actor);
   ctx.save();
   ctx.globalAlpha=1-m.fade;
   const arc=[];
   for(const point of m.trail){
    const q=px(point),prev=arc.at(-1);
    if(prev){
     const dx=q[0]-prev[0],dy=q[1]-prev[1],n=Math.hypot(dx,dy);
     if(n>5){
      const d=(arc.length%4===1?1:-1)*Math.min(3,n/4)/n;
      arc.push([prev[0]+dx*.48-dy*d,prev[1]+dy*.48+dx*d]);
     }
    }
    arc.push(q);
   }
   if(arc.length>1){
    path(arc,'#126fea97',6);path(arc,'#55bbff',3);path(arc,'#e2fbff',1.3);
   }
   if(m.elapsed<450)circle(...start,4,'#145fa3',ink,1.4);
   if(m.ended){
    circle(...head,6+m.fade*18,'#68beff30',ink,1.8);
   }else if(pin){
    const r=size/2+3,angle=time/140;
    circle(pin.u,pin.v,r+2,'#398dff54','#248fff',2.4);
    for(let j=0;j<3;j++){
     const a=angle+j*tau/3;
     const orbit=(t,d)=>[pin.u+Math.cos(t)*d,pin.v+Math.sin(t)*d];
     path([orbit(a,r),orbit(a+.42,r+4),orbit(a+.49,r),orbit(a+1.2,r+2)],'#c1f5ff',1.8);
    }
   }
   ctx.restore();
  }
  for(const b of scene.stormBolts||[]){
   const a=px(b.origin),dest=px(b.dest);
   const mid=b.origin.map((v,i)=>(v+b.dest[i])/2);
   lightning({trail:[b.origin,mid,b.dest],fade:b.fade,elapsed:0,ended:true},a,dest);
  }
 }
 function badge({},r){
  return {avoid:true,icon:'✦'};
 }
 return {area,cast,toggle,action,flight,flightLabel,hit,channel,timer,badge,layers:[
  {stage:'ground',order:10,on:['leshAuras'],draw:drawAuras},
  {stage:'ground',order:20,on:['splitEarth'],draw:drawEarth},
  {stage:'beforeMoves',order:10,on:['earthWindup'],draw:drawEarthWindup},
  {stage:'beforeMoves',order:20,on:['stormBolts'],draw:drawStormBolts}
 ]};
});
