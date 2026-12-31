register('lina',{
 colors:{'lina_dragon_slave':'#ff742e','lina_light_strike_array':'#ffbf57','lina_laguna_blade':'#ff343f','lina_flame_cloak':'#ff883a'},
 details:['lina-stun']
},({color,art,title,switchText,switchName,tau,esc})=>{
 const strikeArray='lina_light_strike_array';
 const laguna='lina_laguna_blade';
 const dragon='lina_dragon_slave';
 function area({viewport:{px,unit,inView,zoom},paint:{circle,ctx,path,arrow,band,hatch},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === strikeArray) {
    if (z.warning) {
      circle(x, y, r, '#ff83121e', '#51220c', 3.6, [5, 3]);
      circle(x, y, r, null, tint, 1.9, [5, 3]);
    } else {
      ctx.save();
      ctx.globalAlpha = 1 - z.phase * z.phase;
      circle(x, y, r, '#ff5b1777', '#ff792a', 3);
      circle(x, y, r * (.6 + .4 * z.phase), '#ffe58249', '#fff9b4', 2.1);
      ctx.restore();
    }
    return;
  }
  if (z.axis) {
    const end = px(z.axis);
    if (k === laguna) {
      if (!inView([x, y], r + 16) && !inView(end, r + 16)) return;
      const beam = tint;
      if (!z.secondary && r > 0) circle(...end, r, beam + '1f', beam, 1.4, [5, 3]);
      ctx.save();
      if (z.secondary) {
        path([[x, y], end], '#420d1c99', 3.8);
        path([[x, y], end], '#ff88a6', 1.6, [5, 2]);
        circle(...end, 2.8, '#ffe3eb', beam, 1.1);
      } else {
        ctx.shadowBlur = 8;
        ctx.shadowColor = beam;
        path([[x, y], end], beam + '55', 6.2);
        arrow([x, y], end, beam, 2.4);
        path([[x, y], end], '#ffe4ec', 1.1);
        circle(...end, 3.4, '#fff0f4', beam, 1.3);
        if (zoom >= 2) label(k, z.reflected ? [(x + end[0]) / 2, (y + end[1]) / 2] : end, 4, -.65, art(k), z.reflected ? '反弹 · ' + title(k) : title(k), beam, z.reflected ? null : z.cast);
      }
      ctx.restore();
      return;
    }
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
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,ctx,path,band},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.key === dragon && f.cone) {
    // A forward-moving band with a bright front. Keep the world
    // dimensions at all zooms and leave the swept area unfilled.
    const origin = f.cone.slice(0, 2),
      dx = f.head[0] - origin[0],
      dy = f.head[1] - origin[1];
    const travelled = Math.hypot(dx, dy);
    if (travelled > 1) {
      const d = Math.atan2(b[1] - px(origin)[1], b[0] - px(origin)[0]),
        u = -Math.sin(d),
        v = Math.cos(d);
      const far = f.cone[3] * unit,
        tailDist = Math.hypot(f.head[0] - f.tail[0], f.head[1] - f.tail[1]);
      const near = (f.cone[3] - (f.cone[3] - f.cone[2]) * Math.min(1, tailDist / travelled)) * unit;
      const offset = ([x, y], r) => [x + u * r, y + v * r],
        front = [offset(b, -far), offset(b, far)];
      ctx.beginPath();
      ctx.moveTo(...front[0]);
      ctx.lineTo(...front[1]);
      ctx.lineTo(...offset(a, near));
      ctx.lineTo(...offset(a, -near));
      ctx.closePath();
      if (f.key === dragon) {
        const heat = ctx.createLinearGradient(...a, ...b);
        heat.addColorStop(0, '#f82f0908');
        heat.addColorStop(.8, '#ff6613ae');
        heat.addColorStop(1, '#ffe57fd9');
        ctx.fillStyle = heat;
        ctx.fill();
        path(front, tint, 5);
        path(front, '#fff4b5', 2);
        for (let i = -2; i <= 2; i++) {
          const mid = [a[0] + (b[0] - a[0]) * .4, a[1] + (b[1] - a[1]) * .4];
          path([offset(i % 2 ? mid : a, i * near / 3), offset(b, i * far / 3)], '#ffb030d9', 1.6);
        }
      } else {
        ctx.fillStyle = tint + '29';
        ctx.fill();
        path(front, tint, 2.5);
      }
      path([offset(a, -near), front[0]], tint + '8c', 1.1);
      path([offset(a, near), front[1]], tint + '8c', 1.1);
      if (f.key !== dragon && Math.hypot(a[0] - b[0], a[1] - b[1]) > 4) arrow(a, b, tint, 1.6);
    }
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
  const pin = (hit.key === dragon || hit.key === laguna) && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.key === dragon || hit.key === laguna) {
    const radius = (pin ? size / 2 + 3 : 7) + hit.phase * 11;
    circle(x, y, radius, tint + '55', tint, 3.6);
    circle(x, y, radius, null, '#fff7ba', 1.75);
    if (hit.key === laguna && zoom >= 2) label(hit.key, [x, y], 3, 1.3, '', '−' + hit.amount, '#ffb9ae');
  } else if (hit.amount > 0 && hit.countered) {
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
 function badge({},r){
  return {avoid:true,icon:'✦'};
 }
 return {area,cast,action,flight,flightLabel,hit,channel,timer,badge};
});
