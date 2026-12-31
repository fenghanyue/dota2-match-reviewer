register('winter_wyvern',{
 colors:{'winter_wyvern_arctic_burn':'#91daff','winter_wyvern_cold_embrace':'#6cf7ed','winter_wyvern_winters_curse':'#dc9dff','winter_wyvern_splinter_blast':'#91daff'}
},({switchText,switchName,title,art,color,esc,tau})=>{
 const splinter='winter_wyvern_splinter_blast';
 const ice='winter_wyvern_cold_embrace';
 const curse='winter_wyvern_winters_curse';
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
 function flight({viewport:{px,unit,zoom,inView},paint:{path,arrow,circle,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === splinter) {
    path([a, b], '#092741', 4);
    path([a, b], tint, 2);
    if (f.shard) arrow(a, b, '#ddfaff', 1.6);else circle(...b, 5, '#dcfcff', '#58bdf9', 2);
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
 function timerGround({points,viewport:{size},paint:{path}},m){
  if (m.key !== ice && !(m.key === curse && m.label === '冰冻')) return;
  const pin = points.find(p => p.i === m.target);
  if (!pin) return;
  const {
      u,
      v
    } = pin,
    tint = color(m.key),
    r = size * .55 + 3;
  const vertex = (a, d) => [u + Math.cos(a) * d, v + Math.sin(a) * d];
  const edge = Array.from({
    length: 7
  }, (_, j) => vertex(j * tau / 6, r));
  path(edge, '#071a35', 4);
  path(edge, tint, 2);
  for (let j = 0; j < 6; j++) {
    const a = j * tau / 6;
    path([vertex(a - .14, r), vertex(a, r + 4), vertex(a + .14, r)], tint, 1.7);
  }
 }
 function drawIceRings({scene,viewport:{px,unit,inView},paint:{circle}}){
  for(const z of scene.iceRings||[]){
   const [x,y]=px(z.point),r=z.radius*unit;
   if(!inView([x,y],r+3))continue;
   if(z.key===curse){
    circle(x,y,r,'#942aff21','#de9affc4',1.6,[5,3]);
   }else{
    circle(x,y,r,null,'#afe3ff95',1,[3,3]);
    circle(x,y,r*(.15+.85*z.phase),null,'#defbffba',1.4);
   }
  }
 }
 function drawCurseLines({scene,points,viewport:{size},paint:{path,arrow}}){
  for(const line of scene.curseLines||[]){
   const a=points.find(p=>p.i===line.source),b=points.find(p=>p.i===line.target);
   if(!a||!b)continue;
   const dx=b.u-a.u,dy=b.v-a.v,len=Math.hypot(dx,dy);
   if(len<1)continue;
   const offset=Math.max(0,size+20-len)*.65;
   const step=t=>[a.u+dx*t-dy*offset*Math.sin(t*Math.PI)/len,a.v+dy*t+dx*offset*Math.sin(t*Math.PI)/len];
   const curve=Array.from({length:13},(_,j)=>step(j/12));
   path(curve,'#230c33',3.8);
   path(curve,color(curse),1.8);
   arrow(step(.43),step(Math.max(.58,1-(size/2+6)/len)), '#ffedff',2);
  }
 }
 return {cast,toggle,action,flight,flightLabel,hit,timer,timerGround,layers:[
  {stage:'ground',order:60,on:['iceRings'],draw:drawIceRings},
  {stage:'beforeAreas',order:10,on:['curseLines'],draw:drawCurseLines}
 ]};
});
