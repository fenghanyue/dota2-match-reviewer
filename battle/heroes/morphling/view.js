register('morphling',{
 colors:{'morphling_waveform':'#58e3ff','morphling_adaptive_strike_agi':'#93d7ff'},
 switchNames:{'morphling_morph_str':'转力量','morphling_morph_agi':'转敏捷'},
 details:['morph-str','morph-agi','morph-copy','morph-base']
},({color,Replay,switchText,switchName,title,art,img})=>{
 const waveform='morphling_waveform';
 const adaptive='morphling_adaptive_strike_agi';
 function move({points,viewport:{px,size},paint:{path,arrow,circle}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (m.key === waveform || m.key === adaptive) {
    const ink = color(m.key),
      wave = m.key === waveform,
      pin = points.find(p => p.i === m.actor);
    const occupied = pin && Math.hypot(pin.u - b[0], pin.v - b[1]) <= size * .6;
    if (dist > .2) {
      const dx = (b[0] - a[0]) / dist,
        dy = (b[1] - a[1]) / dist;
      path([a, b], wave ? '#0d748eaa' : '#15374c', wave ? 5 : 3);
      const trim = occupied ? size / 2 + 3 : 0;
      if (dist > trim + 5) arrow(a, [b[0] - dx * trim, b[1] - dy * trim], ink, wave ? 2.1 : 1.7);else if (occupied) {
        // The real push can be smaller than a pin. Keep its world line
        // to scale and put only the directional chevron outside the pin.
        const x = pin.u + dx * (trim + 6),
          y = pin.v + dy * (trim + 6);
        const chevron = [[x - dy * 4, y + dx * 4], [x + dx * 5, y + dy * 5], [x + dy * 4, y - dx * 4]];
        path(chevron, '#0a1724', 4);
        path(chevron, ink, 2);
      }
      if (wave) circle(...a, 3, null, ink + 'c0', 1.25);
    }
    if (wave && m.ended) circle(...b, occupied ? size / 2 + 3 : 6, ink + '20', ink, 1.7);
    return;
  }
  if (dist < 4) return;
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
 function cast({points,scene,time,playback:{heroNames},viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  const water=actor=>Replay.key(heroNames[actor])==='morphling';
  const shift=(actor,key)=>water(actor)&&(key==='morphling_morph_str'||key==='morphling_morph_agi');
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if (shift(c.actor, k) || k === waveform && scene.moves.some(m => m.cast === c.cast) || k === 'morphling_morph_replicate' && scene.badges.get(c.actor)?.some(m => m.copy)) return;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function toggle({points,playback:{heroNames},viewport:{px,zoom},overlay:{label}},c){
  const water=actor=>Replay.key(heroNames[actor])==='morphling';
  const shift=(actor,key)=>water(actor)&&(key==='morphling_morph_str'||key==='morphling_morph_agi');
  if (shift(c.actor, c.key)) return;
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
 function flight({scene,viewport:{px,unit,zoom,inView},paint:{arrow,circle,band,path,ctx},overlay:{label,trails}},f){
  if (f.key === waveform && scene.moves.some(m => m.cast === f.cast)) return;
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
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function drawMovingPortraits({scene,markers:{decorate}}){
  for(const m of scene.moves)if(m.key==='morphling_waveform'&&!m.ended)decorate(m.actor,40,'battleWaveform');
 }
 function badge({},r){
  if(r.detail==='morph-str')return {icon:'力'};
  if(r.detail==='morph-agi')return {icon:'敏'};
  if(r.copy)return {icon:img('hero',r.copy)};
 }
 return {move,cast,toggle,action,flight,flightLabel,hit,badge,layers:[
  {stage:'markers',order:60,on:['moves'],draw:drawMovingPortraits}
 ]};
});
