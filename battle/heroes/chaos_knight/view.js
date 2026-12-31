register('chaos_knight',{
 details:['chaos-stun']
},({switchText,switchName,title,art,color,esc,clamp})=>{
 const channelOutcomes={'interrupted':'蓄力打断'};
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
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
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
 }
 function flight({viewport:{px,unit,zoom,inView},paint:{path,circle,arrow,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.imitation) {
    path([a, b], tint + '9a', 1.3, [3, 3]);
    circle(...b, 2, tint + 'ac');
    return;
  }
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
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function blink({viewport:{px,size},paint:{circle}},m){
  const [x, y] = px(m.point),
    ink = '#ff995d';
  circle(x, y, m.arrival ? size * .67 : 10, ink + '24', ink, 1.8, m.arrival ? [] : [3, 3]);
  if (!m.arrival) circle(x, y, 3, ink);
 }
 function trail({viewport:{px},paint:{path,circle}},m){
  const trail = m.trail.map(px),
    tint = '#ffad53';
  if (m.handle) {
    path(trail, '#ffe7c6c4', 1.2, [3, 3]);
    return;
  }
  path(trail, '#211c26', 5);
  path(trail, tint, 2.6);
  circle(...trail[0], 2.5, tint);
 }
 function drawReserveRifts({scene,viewport:{px},overlay:{reserve}}){
  for(const r of scene.rifts||[]){
   const [x,y]=px(r.dest);reserve(x-10,y-10,20,20);
  }
 }
 function drawWindup({scene,points,overlay:{pinAnnotation},viewport:{size}}){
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
  if(scene.windup){
   const pin=points.find(p=>p.i===scene.windup.actor);
   if(pin)channelBar(pin,scene.windup);
  }
 }
 function drawRifts({scene,viewport:{px},paint:{arrow,circle}}){
  for(const r of [...scene.rifts].sort((a,b)=>b.role-a.role)){
   const a=px(r.origin),b=px(r.dest),ink=['#ff9a4f','#72edff','#ffe6bc'][r.role];
   if(r.role===2)arrow(a,b,ink+'c0',1.4,true);
   else{
    arrow(a,b,'#211821',4.6);arrow(a,b,ink,2.8);
    circle(...a,3,'#1e1e23',ink,1.6);
   }
  }
 }
 function drawRiftOffsets({scene,viewport:{zoom,size,project,w,h},markers:{nudge,avoid}}){
  if(zoom>=3)nudge(i=>scene.rifts.some(c=>c.target===i)?(i===scene.rifts[0].actor?1:-1)*size*1.35:0);
  avoid((x,y)=>scene.rifts.some(r=>{
   const [a,b]=project(...r.dest);
   return Math.hypot(x-a*w/100,y-b*h/100)<size*1.1;
  }));
 }
 function badge({},r){
  return {avoid:true};
 }
 return {cast,action,flight,flightLabel,hit,blink,trail,badge,layers:[
  {stage:'reserve',order:10,on:['rifts'],draw:drawReserveRifts},
  {stage:'beforeMoves',order:30,on:['windup'],draw:drawWindup},
  {stage:'beforeMoves',order:40,on:['rifts'],draw:drawRifts},
  {stage:'markers',order:100,on:['rifts'],draw:drawRiftOffsets}
 ]};
});
