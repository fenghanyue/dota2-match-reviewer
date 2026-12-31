register('kunkka',{
 colors:{'kunkka_torrent':'#67dcff','kunkka_x_marks_the_spot':'#ff6966','kunkka_ghostship':'#7effd2','kunkka_tidal_wave':'#6ce6ff'}
},({color,art,title,switchText,switchName,clamp,tau,esc})=>{
 const torrent='kunkka_torrent';
 const ship='kunkka_ghostship';
 const xMark='kunkka_x_marks_the_spot';
 const tidal='kunkka_tidal_wave';
 function area({viewport:{px,unit,size,inView,zoom},paint:{path,circle,arrow,band,hatch,ctx},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = z.stolen && (k === torrent || k === ship) ? '#bdfb79' : color(k);
  if (k === xMark) {
    const pos = z.dest && px(z.dest),
      distance = pos && Math.hypot(pos[0] - x, pos[1] - y);
    if (distance > size * .6 + 9) {
      path([[x, y], pos], '#220808bb', 3.6);
      path([[x, y], pos], tint, 1.9, [4, 3]);
    }
    // Keep the ends of the X outside a portrait still on its mark.
    const extent = distance != null && distance < size * .6 ? size * .46 : 6;
    for (const sign of [-1, 1]) {
      const bar = [[x - extent, y - extent * sign], [x + extent, y + extent * sign]];
      path(bar, '#350e1a', 5.4);
      path(bar, tint, 3);
    }
    return;
  }
  if (k === torrent) {
    if (!inView([x, y], r + 5)) return;
    if (r > 0) {
      circle(x, y, r, tint + (z.warning ? '22' : '50'), tint, z.warning ? 1.6 : 2.5, z.warning ? [5, 3] : []);
      if (z.warning) {
        for (const [dx, dy, s] of [[-.4, .12, 2], [.3, .34, 2.4], [.1, -.4, 1.7]]) circle(x + dx * r, y + dy * r, s, '#51d6f866', '#dbffff', 1.1);
      } else for (const dx of [-.58, 0, .58]) {
        arrow([x + r * dx, y + r * .48], [x + r * dx, y - r * (dx ? .42 : .72)], '#defcff', 2);
      }
    } else circle(x, y, 3, tint);
    const countdown = z.remaining ? ' ' + (Math.max(100, z.remaining) / 1000).toFixed(1) + '秒' : '';
    label(k, [x, y], 3, -.9, art(k), z.warning ? '洪流' + countdown : '喷发', tint, z.cast);
    return;
  }
  if (k === ship && z.impact) {
    circle(x, y, r, tint + '33', tint, 3 - z.phase);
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
 function move({viewport:{px,size},paint:{path,arrow,circle},overlay:{label}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (m.key === xMark || m.key === tidal) {
    if (dist < 1) return;
    const ink = color(m.key),
      gap = Math.min(.4, (size * .75 + 3) / dist);
    const tip = b.map((v, i) => v + (a[i] - v) * gap);
    path([a, b], '#171429', 4.8);
    path([a, b], ink, 2.5);
    arrow(a, tip, ink, 2.5);
    circle(...a, 3.6, ink, '#171429', 1.6);
    if (m.key === xMark) label(xMark, a, 2, -1.2, art(xMark), m.manual ? '手动送回' : '送回', ink, m.cast);
    return;
  }
  if (dist < 4) return;
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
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
 function flight({viewport:{px,unit,zoom,inView},paint:{ctx,path,arrow,circle,band},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : f.stolen && f.key === ship ? '#bdfb79' : color(f.key);
  if (f.key === ship || f.key === tidal) {
    const origin = px(f.origin),
      end = px(f.dest),
      angle = Math.atan2(end[1] - origin[1], end[0] - origin[0]);
    ctx.save();
    if (f.key === ship) {
      // The wake ends exactly at this hull. Its sailing line can overlap
      // that of a later launch, including another caster's stolen ship.
      path([origin, b], '#194b57', 4);
      path([origin, b], tint, 1.9);
      path([b, end], tint + 'd9', 1.4, [5, 4]);
      ctx.translate(...b);
      ctx.rotate(angle);
      const scale = clamp(unit * 115, .64, 1.3);
      ctx.scale(scale, scale);
      const hull = [[-13, -6], [4, -6], [15, 0], [4, 6], [-13, 6], [-11, 0], [-13, -6]];
      path(hull, '#0c2639', 4);
      ctx.fillStyle = '#087d78';
      ctx.fill();
      path(hull, tint, 1.8);
      for (const dx of [-6, 2]) {
        path([[dx, -7], [dx + 3, 0], [dx, 7]], '#ebfff7', 3);
      }
      arrow([18, 0], [25, 0], tint, 1.8);
    } else {
      ctx.translate(...b);
      ctx.rotate(angle);
      const r = (f.width || 0) * unit;
      if (r) {
        const crest = Array.from({
          length: 41
        }, (_, i) => [Math.sin(i * Math.PI / 4) * Math.min(3, r * .12), r * (i / 20 - 1)]);
        path(crest, '#146daa99', 12);
        path(crest, tint, 5);
        path(crest, '#efffff', 1.7);
        for (const y of [-.7, 0, .7]) arrow([-12, r * y], [8, r * y], '#bfffff', 1.8);
      } else arrow([-12, 0], [3, 0], tint, 2);
    }
    ctx.restore();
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
 function drawReserveShip({scene,viewport:{px,unit,inView},overlay:{reserve}}){
  // Keep labels off the ship itself, especially when the two teams'
  // routes cross. Leave the full route available for status labels.
  for(const f of scene.flights)if(f.key===ship){
   const [x,y]=px(f.head),r=15*clamp(unit*115,.64,1.3);
   if(inView([x,y],r))reserve(x-r,y-r,r*2,r*2);
  }
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,timer,layers:[
  {stage:'reserve',order:20,on:['flights'],draw:drawReserveShip}
 ]};
});
