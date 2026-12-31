register('windrunner',{
 colors:{'windrunner_shackleshot':'#ffd772','windrunner_powershot':'#9df587','windrunner_windrun':'#9df587','windrunner_gale_force':'#8df9e4','windrunner_focusfire':'#ff7160'},
 details:['wr-stun','wr-focus','wr-run','wr-shackle']
},({color,art,title,clamp,switchText,switchName,esc,tau})=>{
 const gale='windrunner_gale_force';
 const wrShackle='windrunner_shackleshot';
 const powershot='windrunner_powershot';
 const channelOutcomes={'interrupted':'蓄力打断'};
 function area({viewport:{px,unit,inView,zoom},paint:{circle,arrow,band,hatch,path,ctx},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === gale && r > 0) {
    if (!inView([x, y], r + 4)) return;
    circle(x, y, r, tint + '1d', tint, 1.7);
    if (z.axis) {
      const [u, v] = px(z.axis),
        len = Math.hypot(u - x, v - y);
      if (len > 0) {
        const dx = (u - x) / len,
          dy = (v - y) / len,
          span = .38 * r;
        for (const lane of [-.47, 0, .47]) {
          const offset = (lane === 0 ? .1 : -.12) * r,
            cx = x - lane * r * dy + offset * dx,
            cy = y + lane * r * dx + offset * dy;
          const start = [cx - span * dx, cy - span * dy],
            end = [cx + span * dx, cy + span * dy];
          arrow(start, end, '#0d353f', 3.4);
          arrow(start, end, '#b1ffeb', 2);
        }
      }
    }
    if (zoom >= 2.1) label(k, [x + r * .71, y + r * .64], 4, .7, art(k), '狂风之力', tint, z.cast);
    return;
  }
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
 function connection({points,scene,viewport:{px,inView,size,unit,zoom},paint:{path,circle,arrow},overlay:{guides,label}},c){
  const a = px(c.origin),
    b = px(c.dest);
  if (!inView(a, 12) && !inView(b, 12)) return;
  if (c.key === wrShackle) {
    const from = points.find(p => p.i === c.source),
      to = points.find(p => p.i === c.target);
    const start = from ? [from.u, from.v] : a,
      end = to ? [to.u, to.v] : b,
      tint = color(c.key);
    // Bend the rope around two touching portraits to keep it legible.
    const dx = end[0] - start[0],
      dy = end[1] - start[1],
      len = Math.hypot(dx, dy);
    const line = len > 0 && len < size + 10 ? Array.from({
      length: 9
    }, (_, i) => {
      const a = i / 8,
        b = size * .7 * Math.sin(a * Math.PI) / len;
      return [start[0] + dx * a - dy * b, start[1] + dy * a + dx * b];
    }) : [start, end];
    path(line, '#37150e', 4.4);
    path(line, tint, 2.7);
    path(line, '#fff3cc', 1.1, [3, 4]);
    const radius = c.key === wrShackle && !to ? 5 : size / 2 + 2;
    circle(...end, radius, null, tint, 1.8);
    if (c.key === wrShackle) {
      if (!from) circle(...start, 5, null, tint, 1.8);
      if (c.tree) {
        const [x, y] = end;
        circle(x, y, 7, '#15351c', tint, 1.5);
        path([[x, y - 4], [x - 3, y + 1], [x + 3, y + 1], [x, y - 4]], '#bdffa5', 1.4);
        path([[x, y + 1], [x, y + 4]], '#bdffa5', 1.4);
      }
    }
    guides.push({
      a: start,
      b: end,
      r: radius
    });
    return;
  }
  const tint = '#ffbd64';
  const r = c.target < 0 ? clamp(unit * 58, 5, 8) : size / 2 + 3;
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  if (length > r + size / 2) {
    const point = d => [a[0] + dx * d / length, a[1] + dy * d / length];
    const start = point(size / 2),
      end = point(length - r);
    path([start, end], '#081529a8', 3.5);
    arrow(start, end, tint, 1.5, true);
  }
  circle(...b, r, null, tint, 1.6);
  guides.push({
    a,
    b,
    r
  });
  if (!scene.casts.some(z => z.cast === c.cast)) {
    const n = 1;
    const text = title(c.key);
    label(c.key, a, 6, -1.1, art(c.key), zoom >= 2 ? text : '', tint, c.cast);
  }
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if (k === powershot && scene.channels.some(q => q.key === k && q.cast === c.cast)) return;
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const pin = hit.key === powershot && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.key === powershot) {
    circle(x, y, size / 2 + 3 + hit.phase * 13, null, tint, 2.25);
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{pinAnnotation,label},viewport:{size,px},paint:{ctx,circle}},c){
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
  const pin = points.find(q => q.i === c.actor);
  if (c.charge) {
    if (pin) channelBar(pin, c);
    return;
  }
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
 function drawTarget({scene,points,viewport:{px,inView,size},paint:{circle},overlay:{pinAnnotation}}){
  for(const m of scene.focusTargets){
   const pin=points.find(p=>p.i===m.target),[x,y]=pin?[pin.u,pin.v]:px(m.point);
   if(!inView([x,y],8))continue;
   const radius=pin?size/2+3:10;
   circle(x,y,radius,null,'#281015',3);
   circle(x,y,radius,null,color(m.key),1.7);
   const caption='集中火力目标';
   const reticle='<svg viewBox="0 0 24 24" role="img" aria-label="'+caption+'"><circle cx="12" cy="12" r="8" fill="#351718" stroke="#ff7361" stroke-width="2.5"/>'+
    '<path d="M12 1v7m0 8v7M1 12h7m8 0h7" stroke="#fff9d9" stroke-width="2"/><circle cx="12" cy="12" r="2.4" fill="#ff524d"/></svg>';
   pinAnnotation({u:x,v:y,reticle:radius},24,24,'battleFocusTarget',reticle,'',true,true);
  }
 }
 function badge({regular,pin,blocked,scene},r){
  if(r.detail==='wr-stun')return {icon:'✦'};
  // A short rope can be completely hidden by a timer on the same side.
  const right=!regular&&pin&&((r.detail==='wr-focus'||r.detail==='wr-run')&&blocked(-1)&&!blocked(1)||
   r.detail==='wr-shackle'&&scene?.connections.some(c=>c.key===wrShackle&&
   (c.source===pin.i&&c.origin[0]>c.dest[0]||c.target===pin.i&&c.dest[0]>c.origin[0])));
  return {placement:right?' wrRight':''};
 }
 return {area,connection,cast,action,flight,flightLabel,hit,channel,badge,layers:[
  {stage:'pins',order:40,on:['focusTargets'],draw:drawTarget}
 ]};
});
