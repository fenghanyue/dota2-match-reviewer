register('pudge',{
 colors:{'pudge_meat_hook':'#ff8c5a','pudge_dismember':'#ff5d73'}
},({color,art,title,clamp,tau,switchText,switchName,esc})=>{
 const hook='pudge_meat_hook';
 const dismember='pudge_dismember';
 const targetedChannels={'pudge_dismember':{'label':'肢解','color':'#ff5d73'}};
 function drawChain(path,a,b,tint){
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
 function drawHookHead(path,circle,tip,angle,tint){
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
 function area({scene,viewport:{px,unit,zoom,inView},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}},z){
  function hookUnitLabel(catchUnit,ally,target){
   if(target>=0)return ally?'肉钩 · 救队友':'肉钩拉回';
   if(catchUnit==='dota_item_rune')return '肉钩 · 神符';
   if(catchUnit==='npc_dota_creep_siege')return '肉钩 · 攻城车';
   if(catchUnit==='npc_dota_creep_lane')return '肉钩 · 小兵';
   if(catchUnit==='npc_dota_creep_neutral')return '肉钩 · 野怪';
   if(catchUnit&&!catchUnit.startsWith('npc_dota_'))return '肉钩 · 幻象';
   if(catchUnit)return '肉钩 · 单位';
   return '肉钩命中';
  }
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
    if (k === hook) {
      const ink = z.ally ? '#74ffb8' : z.catchUnit === 'dota_item_rune' ? '#ffd866' : z.target >= 0 ? tint : '#f5be78';
      const br = 6 + z.phase * 13;
      circle(x, y, br, ink + '28', ink, 1.8);
      circle(x, y, 4.5, '#140d0e', ink, 1.4);
      path([[x - 5, y - 5], [x + 5, y + 5]], '#fff2e4', 1.5);
      path([[x - 5, y + 5], [x + 5, y - 5]], '#fff2e4', 1.5);
      ctx.restore();
      if (zoom >= 1.8 && !scene.flights.some(f => f.key === hook && f.retract && f.cast === z.cast) && !scene.connections.some(c => c.key === hook && c.cast === z.cast)) label(k, [x, y], 4, -.75, art(k), hookUnitLabel(z.catchUnit, z.ally, z.target), ink, z.cast);
      return;
    }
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
 function connection({scene,viewport:{px,inView,unit,size,zoom},paint:{circle,path,arrow},overlay:{guides,label}},c){
  const hookPull = c.key === hook;
  if (hookPull && scene.flights.some(f => f.key === hook && f.retract && f.cast === c.cast)) return;
  const a = px(c.origin),
    b = px(c.dest);
  if (!inView(a, 12) && !inView(b, 12)) return;
  const tint = hookPull ? c.ally ? '#74ffb8' : color(hook) : '#ffbd64';
  const r = c.target < 0 ? clamp(unit * 58, 5, 8) : size / 2 + 3;
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  if (hookPull) {
    if (length > 1) {
      drawChain(path,a, b, tint);
      drawHookHead(path,circle,b, Math.atan2(dy, dx), tint);
    }
    circle(...b, r, null, tint, 1.8);
    guides.push({
      a,
      b,
      r
    });
    if (zoom >= 1.8) label(c.key, b, 3, -.9, art(c.key), c.ally ? '肉钩 · 救队友' : '肉钩拉回', tint, c.cast);
    return;
  }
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
 function move({viewport:{px,zoom},paint:{circle,arrow},overlay:{label}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < (m.key === dismember ? 2.5 : 4)) return;
  if (m.key === hook) {
    const tint = m.ally ? '#74ffb8' : color(hook);
    circle(...a, 4, null, tint + 'c0', 1.3);
    arrow(a, b, tint + 'd4', 1.6, true);
    if (m.ended) {
      circle(...b, 5.5, tint + '38', tint, 1.8);
      circle(...b, 2, '#fff');
      if (zoom >= 2) label(m.key, b, 4, .85, '', m.ally ? '救回落点' : '拉回落点', tint);
    } else circle(...b, 4, tint + '55', tint);
    return;
  }
  if (m.key === dismember) {
    const tint = color(dismember);
    circle(...a, 3, null, tint + 'a0', 1.1);
    arrow(a, b, tint + 'cc', 1.4, true);
    circle(...b, 3.2, tint + '44', tint);
    return;
  }
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
 function control({scene,points,overlay:{claimed,label},viewport:{px,inView,size,w},paint:{path,circle,ctx}},m){
  if(m.purged)claimed.add(m.target);
  if (scene.itemControls.some(n => n.target === m.target && n.key === m.key && !n.ended && (m.ended || n.remaining > m.remaining))) return;
  const pin = points.find(p => p.i === m.target);
  const hex = false;
  const a = pin && !m.ended ? [pin.u, pin.v] : px(m.point);
  const tint = m.purged ? '#b3ffe3' : targetedChannels[m.key].color;
  for (const leg of m.trails) if (leg.length > 1) {
    const trail = leg.map(px);
    path(trail, '#113546cf', 4);
    path(trail, tint, 1.8);
    if (leg === m.trails[0]) circle(...trail[0], 3, '#113546', tint);
  }
  if (!inView(a, 24)) return;
  const effect = targetedChannels[m.key].label;
  if (m.ended) {
    circle(...a, 7, null, tint, 1.5);
    label(m.key, a, 2, -1.4, art(m.key), m.purged ? '已驱散' : effect + '结束', tint);
    return;
  }
  const r = size / 2 + 4;
  circle(...a, r, null, tint + '66', 2);
  if (m.normal > 0 && m.remaining > 0) {
    ctx.beginPath();
    ctx.arc(...a, r, -tau / 4, tau * (m.remaining / m.normal - .25));
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.3;
    ctx.stroke();
  }
  {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) path([[a[0] + dx * (r - 1.5), a[1] + dy * (r - 1.5)], [a[0] + dx * (r + 3.5), a[1] + dy * (r + 3.5)]], tint, 1.6);
  }
  const tight = w < 260 && scene.itemControls.length > 1;
  const timer = m.remaining > 0 ? (tight ? '' : ' ') + Math.max(.1, m.remaining / 1000).toFixed(1) + '秒' : '';
  label(m.key, a, 2, 1.15, tight && hex ? '' : art(m.key), (m.role === 'reverse' ? '反弹' : '') + effect + timer, tint);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (k === hook && scene.connections.some(z => z.cast === c.cast)) return;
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
 function flight({points,viewport:{px,zoom,unit,inView,size},paint:{arrow,circle,path,band,ctx},overlay:{label,guides,trails},layers:{units}},f){
  function hookUnitLabel(catchUnit,ally,target){
   if(target>=0)return ally?'肉钩 · 救队友':'肉钩拉回';
   if(catchUnit==='dota_item_rune')return '肉钩 · 神符';
   if(catchUnit==='npc_dota_creep_siege')return '肉钩 · 攻城车';
   if(catchUnit==='npc_dota_creep_lane')return '肉钩 · 小兵';
   if(catchUnit==='npc_dota_creep_neutral')return '肉钩 · 野怪';
   if(catchUnit&&!catchUnit.startsWith('npc_dota_'))return '肉钩 · 幻象';
   if(catchUnit)return '肉钩 · 单位';
   return '肉钩命中';
  }
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.key === hook) {
    const origin = px(f.origin ?? f.tail);
    const cPin = points.find(q => q.i === f.actor);
    const anchor = cPin ? [cPin.u, cPin.v] : f.casterPoint ? px(f.casterPoint) : origin;
    if (!f.retract) {
      if (Math.hypot(anchor[0] - origin[0], anchor[1] - origin[1]) > 3) path([origin, b], tint + '66', 1.1, [3, 3]);
      drawChain(path,anchor, b, tint);
      if (f.cone && zoom >= 1.5 && Math.hypot(b[0] - origin[0], b[1] - origin[1]) > .5) {
        const d = Math.atan2(b[1] - origin[1], b[0] - origin[0]),
          rad = f.cone[3] * unit;
        const ox = Math.sin(d) * rad,
          oy = Math.cos(d) * rad;
        path([[b[0] - ox, b[1] + oy], [b[0] + ox, b[1] - oy]], tint + 'b0', 1.3, [3, 3]);
      }
      const ang = Math.atan2(b[1] - origin[1], b[0] - origin[0]);
      drawHookHead(path,circle,b, ang, tint);
      if (zoom >= 1.8 && inView(b, 8)) label(f.key, b, 3, -.9, art(f.key), title(f.key), tint, f.cast);
    } else {
      const caught = f.target >= 0 || f.targetHandle > 0;
      const tPin = f.target >= 0 ? points.find(q => q.i === f.target) : null;
      const deadHero = f.target >= 0 && !tPin && !f.targetPoint;
      const ink = deadHero ? '#b9c8d8' : f.ally ? '#74ffb8' : f.catchUnit === 'dota_item_rune' ? '#ffd866' : caught ? tint : '#b9c8d8';
      let tip = b;
      if (f.target >= 0) {
        if (tPin) tip = [tPin.u, tPin.v];else if (f.targetPoint) tip = px(f.targetPoint);
      } else if (f.targetHandle > 0) {
        const creep = units.find(u => u.handle === f.targetHandle);
        if (creep) tip = px([creep.x, creep.y]);
      }
      if (Math.hypot(origin[0] - tip[0], origin[1] - tip[1]) > 3) path([origin, tip], ink + '55', 1.1, [3, 3]);
      drawChain(path,anchor, tip, ink);
      const ang = Math.hypot(tip[0] - anchor[0], tip[1] - anchor[1]) > 1 ? Math.atan2(tip[1] - anchor[1], tip[0] - anchor[0]) : Math.atan2(origin[1] - anchor[1], origin[0] - anchor[0]);
      drawHookHead(path,circle,tip, ang, ink);
      if (caught && !deadHero) {
        const lr = f.target >= 0 ? size / 2 + 3 : 7;
        circle(...tip, lr, null, ink, 1.8);
        guides.push({
          a: anchor,
          b: tip,
          r: lr
        });
      }
      if (zoom >= 1.8 && inView(tip, 8)) {
        label(f.key, tip, 3, -.9, art(f.key), deadHero ? '肉钩收回' : caught ? hookUnitLabel(f.catchUnit, f.ally, f.target) : '空钩收回', ink, f.cast);
      }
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
 function channel({points,overlay:{label,free,reserve,place,guides},paint:{circle,ctx,path},viewport:{size,w,h,px,inView}},c){
  function drawChannelBar(c,pin){
   const tint=color(c.key),spec=targetedChannels[c.key],nameText=spec?.label||title(c.key);
   if(c.interrupted){
    const dead=c.reason==='target_dead';
    label(c.key,[pin.u,pin.v],2,-1.2,art(c.key),nameText+' · '+(dead?'目标阵亡':'提前中断'),dead?'#ffc299':tint);
    return;
   }
   circle(pin.u,pin.v,size/2+3,null,tint+'cc',1.9);
   const frac=c.normal>0?clamp(c.elapsed/c.normal,0,1):.33;
   const timeText=c.normal>0?(c.elapsed/1000).toFixed(1)+'/'+(c.normal/1000).toFixed(1)+'秒':(c.elapsed/1000).toFixed(1)+'秒';
   const caption=nameText+' '+timeText;
   ctx.font='bold 11px sans-serif';
   const bw=Math.max(100,Math.ceil(ctx.measureText(caption).width)+40),bh=28,at=[pin.u,pin.v];
   let placedBar=false;
   for(const dist of [26,42,60,82]){
    for(const delta of [0,.6,-.6,1.2,-1.2,2.1,-2.1,Math.PI]){
     const ang=-Math.PI/2+delta;
     const x=clamp(at[0]+(dist+bw*.22)*Math.cos(ang)-bw/2,4,w-bw-4);
     const y=clamp(at[1]+(dist+bh*.45)*Math.sin(ang)-bh/2,4,h-bh-4);
     if(!free(x,y,bw,bh))continue;
     const b=[clamp(at[0],x+4,x+bw-4),clamp(at[1],y+4,y+bh-4)];
     path([at,b],tint+'c8',1);
     reserve(x,y,bw,bh);
     place('battleLabel channelBar',x,y,
      art(c.key)+'<span>'+esc(caption)+'</span><em class="channelTrack"><i style="width:'+Math.round(frac*100)+'%"></i></em>',
      '--accent:'+tint+';width:'+bw+'px;height:'+bh+'px');
     placedBar=true;break;
    }
    if(placedBar)break;
   }
   if(c.truncated)label(c.key,at,1,1.1,art(c.key),'录像结束',tint);
  }
  function drawChannelTarget(c,pin){
   if(!c.targetPoint)return;
   const tint=color(c.key),tPin=c.target>=0?points.find(q=>q.i===c.target):null;
   const b=tPin?[tPin.u,tPin.v]:px(c.targetPoint);
   if(!inView(b,20))return;
   const a=pin?[pin.u,pin.v]:null;
   if(a){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),r=tPin?size/2+4:7;
    if(len>r+size/2-2){
     const pt=d=>[a[0]+dx*d/len,a[1]+dy*d/len];
     const start=pt(Math.min(size/2,len*.35)),end=pt(Math.max(len-r,len*.65));
     path([start,end],'#140b12b8',3.4);
     path([start,end],tint,1.7,[4,3]);
     guides.push({a,b,r});
    }
   }
   if(c.target<0){
    circle(...b,7.5,tint+'28',tint,1.8);
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])
     path([[b[0]+dx*6,b[1]+dy*6],[b[0]+dx*10.5,b[1]+dy*10.5]],tint,1.5);
   }
  }
  const pin = points.find(q => q.i === c.actor);
  if (c.bar) {
    if (pin) drawChannelBar(c, pin);
    if (!c.interrupted) drawChannelTarget(c, pin);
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
 return {area,connection,move,control,cast,toggle,action,flight,flightLabel,hit,channel};
});
