// Draw order is part of playback fidelity. Mixed event lists are visited
// in their recorded order and routed to the mechanic owner, not the actor.
function mountCanvas({canvas, labels, quick}, model, playback, dispatch, catalog) {
  const {stage, send} = dispatch,
    {clamp, tau, art} = catalog,
    ctx = canvas.getContext('2d');
  function draw(scene, points, project, w, h, size, zoom, time, copies = []) {
    const scale = clamp(window.devicePixelRatio || 1, 1, 3);
    const cw = Math.round(w * scale),
      ch = Math.round(h * scale);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const px = ([x, y]) => {
      const [u, v] = project(x, y);
      return [(u * w) / 100, (v * h) / 100];
    };
    const unit = Math.abs(px([1000, 0])[0] - px([0, 0])[0]) / 1000;
    const inView = ([x, y], r = 0) => x >= -r && x <= w + r && y >= -r && y <= h + r;
    const viewport = {px, project, w, h, zoom, unit, size, inView};
    const paint = createBrush(ctx, tau);
    const overlay = createLabels({scene, points, viewport, paint}, labels, catalog);
    const {reserve, free, place, pinAnnotation, label} = overlay;
    const {path, circle, arrow, band} = paint;
    Object.assign(overlay, {
      anchors: new Map(),
      copyAnchors: new Set(),
      claimed: new Set(),
      unitGroups: new Set(),
      rainCenters: new Map(),
      trails: [],
      layout: {floor: h}
    });
    const frame = {scene, points, time, viewport, paint, overlay, playback};
    for (const {u, v} of points) reserve(u - size / 2 - 1, v - size / 2 - 4, size + 6, size + 10);
    stage('reserve', frame);
    for (const r of scene.replicas || []) {
      const [x, y] = px(r.point);
      if (inView([x, y], 10)) reserve(x - 6, y - 6, 12, 12);
    }
    for (const {u, v, small = size} of copies) reserve(u - small / 2 - 1, v - small / 2 - 4, small + 6, small + 10);
    reserve(0, 0, 109, 39);
    reserve(w - 81, 0, 81, 40);
    if (!quick.hidden) reserve(quick.offsetLeft, quick.offsetTop, quick.offsetWidth, quick.offsetHeight);
    stage('pins', frame);
    for (const m of scene.skillTimers?.values() ?? []) send('timer', frame, m);
    for (const m of scene.clockStates?.values() ?? []) send('timer', frame, m);
    for (const m of scene.copyDisarms ?? []) send('timer', frame, m);
    stage('afterTimers', frame);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    frame.layers = unitLayersAt(model.unitsAt(time, scene.flights));
    stage('behindUnits', frame);
    stage('units', frame);
    stage('ground', frame);
    for (const m of scene.skillTimers?.values() ?? []) send('timerGround', frame, m);
    stage('beforeAreas', frame);
    for (const rule of model.heroRules) {
      if (rule.drawWhen && !rule.drawWhen.some(k => scene[k]?.length ?? scene[k]?.size ?? !!scene[k])) continue;
      const tools = {
        scene,
        points,
        ctx,
        path,
        circle,
        px,
        unit,
        size,
        pinAnnotation,
        art,
        label,
        clamp,
        inView,
        arrow,
        band,
        place,
        reserve,
        zoom,
        time,
        free,
        w,
        h
      };
      if (!ReplayProfile.enabled) {
        rule.draw(tools);
        continue;
      }
      const token = ReplayProfile.owner(rule.id, 'view');
      try {
        rule.draw(tools);
      } finally {
        ReplayProfile.leave(token);
      }
    }
    for (const z of scene.areas) send('area', frame, z);
    for (const c of scene.connections) send('connection', frame, c);
    stage('beforeMoves', frame);
    for (const m of scene.blinks ?? []) send('blink', frame, m);
    for (const m of scene.trails ?? []) send('trail', frame, m);
    stage('afterBlink', frame);
    for (const m of scene.moves) send('move', frame, m);
    stage('afterMoves', frame);
    for (const m of scene.itemControls) send('control', frame, m);
    stage('afterControls', frame);
    for (const c of scene.casts) send('cast', frame, c);
    for (const c of scene.toggles) send('toggle', frame, c);
    for (const a of scene.actions) send('action', frame, a);
    stage('beforeFlights', frame);
    for (const f of scene.flights) send('flight', frame, f);
    for (const g of overlay.trails) send('flightLabel', frame, g);
    stage('afterFlights', frame);
    for (const hit of scene.hits) send('hit', frame, hit);
    stage('afterHits', frame);
    stage('beforeChannels', frame);
    for (const c of scene.channels) send('channel', frame, c);
    for (const card of scene.cards) send('card', frame, card);
    if (zoom > 1.01) {
      const length = [100, 250, 500, 1000, 2000, 3000, 5000].find(n => n * unit >= 32) || 5000;
      const bw = length * unit;
      const x = w - 10 - Math.max(52, bw),
        y = overlay.layout.floor - 28;
      if (free(x, y, Math.max(52, bw), 22)) {
        reserve(x, y, Math.max(52, bw), 22);
        place('battleScale', x, y, length + ' 单位<i style="width:' + bw + 'px"></i>', 'width:' + Math.max(52, bw) + 'px');
      }
    }
    stage('beforeGlobals', frame);
    for (const g of scene.globals) send('announcement', frame, g);
    if (!model.enhanced && zoom === 1) place('battleLegacy', 7, h - 25, '重新解析原始录像可看战斗效果');
    if (!ReplayProfile.enabled) return overlay.flush();
    const token = ReplayProfile.enter('view.labels');
    try {
      overlay.flush();
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function clear() {
    labels.replaceChildren();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  return {draw, clear};
}
