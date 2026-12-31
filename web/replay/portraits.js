// Layout receives only the already visible scene and positions. The same
// actor can have a different form or portrait in different team views.
function createPortraitLayout({$, color, canDraw, clamp}) {
  const {name} = Replay,
    valid = Number.isFinite;
  function spreadPins(points, w, h, size, anonymous, mapUI, detail, who, view) {
    const half = size / 2 + 3,
      gap = size + (mapUI ? 8 : 4);
    // Prefer keeping the selected hero in place. Equal coordinates use a
    // deterministic direction so a dense group stays stable on reverse seek.
    for (let step = 0; step < 24; step++) {
      let moved = false;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        for (let j = 0; j < i; j++) {
          const q = points[j],
            dx = p.u - q.u,
            dy = p.v - q.v,
            dist = Math.hypot(dx, dy);
          if (dist >= gap - 0.01) continue;
          const a = dist ? dx / dist : Math.cos(i + j),
            b = dist ? dy / dist : Math.sin(i + j);
          const delta = gap - dist,
            share =
              detail && !anonymous?.has(who) && p.i === who
                ? 0.14
                : detail && !anonymous?.has(who) && q.i === who
                  ? 0.86
                  : 0.5;
          p.u += a * delta * share;
          p.v += b * delta * share;
          q.u -= a * delta * (1 - share);
          q.v -= b * delta * (1 - share);
          moved = true;
        }
      }
      for (const p of points) {
        p.u = clamp(p.u, half, w - half);
        p.v = clamp(p.v, half + 3, h - half - 4);
        if (mapUI) {
          const strip = $('#quickLayers').hidden ? 41 : 79;
          const left = view === 'all' ? 83 : 108;
          if (p.v < 41 + half && p.u < left + half) p.v = 41 + half;
          if (p.v < strip + half && p.u > w - (strip === 41 ? 82 : 215) - half) p.v = strip + half;
        }
      }
      if (!moved) break;
    }
    // At a corner, pushing both pins apart and clamping can keep sending
    // them to exactly the same position. Re-place only unresolved neighbours
    // on the nearest available ring. Leave world anchors x/y untouched.
    if (!mapUI) return;
    const placed = [],
      strip = $('#quickLayers').hidden ? 41 : 79;
    const free = (x, y) =>
      x >= half &&
      x <= w - half &&
      y >= half + 3 &&
      y <= h - half - 4 &&
      !(y < 41 + half && x < (view === 'all' ? 83 : 108) + half) &&
      !(y < strip + half && x > w - (strip === 41 ? 82 : 215) - half) &&
      placed.every(q => Math.hypot(x - q.u, y - q.v) >= size + 1);
    for (const pin of points) {
      if (!free(pin.u, pin.v)) {
        search: for (let ring = 1; ring <= 12; ring++) {
          const radius = (ring * gap) / 2;
          for (let i = 0; i < ring * 8; i++) {
            const a = (i * Math.PI) / (ring * 4),
              x = pin.u + radius * Math.cos(a),
              y = pin.v + radius * Math.sin(a);
            if (free(x, y)) {
              pin.u = x;
              pin.v = y;
              break search;
            }
          }
        }
      }
      placed.push(pin);
    }
  }
  function layout(rows, viewport, match, selection) {
    if (!ReplayProfile.enabled) return placePortraits(rows, viewport, match, selection);
    return ReplayProfile.measure(
      'view.portraits',
      rows.length + (match.scene?.replicas?.length ?? 0),
      placePortraits,
      rows,
      viewport,
      match,
      selection
    );
  }
  function placePortraits(rows, viewport, match, selection) {
    const {project, w, h, size, zoom} = viewport,
      {mapUI, battle, scene, time, heroNames} = match;
    const {detail, who, view} = selection;
    const styles = scene && mapUI?.markers(scene, viewport);
    const points = [];
    rows.forEach((r, i) => {
      const form = styles?.form(i);
      if (form ? !form.enabled : !r || !valid(r[0]) || !valid(r[1]) || !canDraw(i, r)) return;
      const location = form ? form.point : battle?.enhanced ? battle.hero(i, time, view) : r[2] > 0 ? r.slice(0, 2) : null;
      if (!location) return;
      const [u, v] = project(...location);
      const x = (u * w) / 100,
        y = (v * h) / 100;
      // Displacement can briefly push a live hero just past the bottom of
      // the artwork. Keep intersecting pins selectable in the full-map view.
      // The world point and the manually cropped viewport stay unchanged.
      const edge = battle?.enhanced && zoom === 1 ? size / 2 : 0;
      if (x < -edge || x > w + edge || y < -edge || y > h + edge) return;
      const dy = styles?.offset(i, x, y) ?? 0;
      points.push({x, y, u: x, v: y + dy, i, form});
    });
    const allies = [];
    for (const [n, r] of (scene?.replicas || []).entries()) {
      const [u, v] = project(...r.point),
        x = (u * w) / 100,
        y = (v * h) / 100;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const pin = {x, y, u: x, v: y, i: r.model, copy: r, id: r.anonymous ? 'fog' + n : 'copy' + r.handle + '-' + r.serial};
      if (r.anonymous) points.push(pin);
      else allies.push(pin);
    }
    spreadPins(points, w, h, size, scene?.anonymous, mapUI, detail, who, view);
    // Smaller friendly copies keep their own anchor. Move only the portrait
    // if it would cover another portrait, then draw a leader back to the unit.
    const small = zoom < 2 ? 10 : zoom < 3 ? 16 : 22;
    for (const pin of allies) {
      search: for (let ring = 0; ring <= 5; ring++) {
        for (let step = 0; step < Math.max(1, ring * 8); step++) {
          const angle = (step * Math.PI) / (4 * ring || 1),
            d = ring * small * 0.6;
          const x = pin.x + d * Math.cos(angle),
            y = pin.y + d * Math.sin(angle);
          if (styles?.avoid(x, y)) continue;
          if (
            x < small / 2 ||
            y < small / 2 ||
            x > w - small / 2 ||
            y > h - small / 2 ||
            points.some(q => Math.hypot(x - q.u, y - q.v) < (small + (q.small || size)) / 2 + 2)
          )
            continue;
          pin.u = x;
          pin.v = y;
          break search;
        }
      }
      pin.small = small;
      points.push(pin);
    }
    const lines = points
      .filter(p => Math.hypot(p.u - p.x, p.v - p.y) > size * 0.35)
      .map(
        p =>
          '<g style="color:' +
          color(p.i) +
          '"><path d="M' +
          p.x +
          ' ' +
          p.y +
          'L' +
          p.u +
          ' ' +
          p.v +
          '" stroke="currentColor" stroke-width="1.4"/><circle cx="' +
          p.x +
          '" cy="' +
          p.y +
          '" r="2.3" fill="currentColor"/></g>'
      )
      .join('');
    const pins = points.map(p => {
      const r = rows[p.i],
        marks = p.form || p.copy ? null : scene?.badges.get(p.i);
      if (p.copy) {
        const {anonymous, hp} = p.copy,
          extra = styles?.replica(p.copy);
        const bar =
          hp && (anonymous || extra?.bar || zoom >= 3)
            ? '<span class="pinHealth"><i style="width:' + hp + '%"></i></span>'
            : '';
        return {
          i: p.i,
          id: p.id,
          cls: 'marker' + (anonymous ? '' : ' battleReplica'),
          label: '选择' + name(heroNames[p.i]) + (anonymous ? '' : (extra?.caption ?? ' · 幻象')),
          layout:
            '--team:' +
            color(p.i) +
            ';--size:' +
            (p.small || size) +
            'px;left:' +
            p.u.toFixed(2) +
            'px;top:' +
            p.v.toFixed(2) +
            'px',
          html: Replay.minimapIcon(heroNames[p.i]) + bar + (extra?.badge ?? '')
        };
      }
      const hp =
        !p.form && r[3] > 0 && r[2] > 0
          ? '<span class="pinHealth"><i style="width:' + clamp(Math.round((r[2] / r[3]) * 100), 1, 100) + '%"></i></span>'
          : '';
      const mark = marks?.length ? mapUI.badge(marks, scene, p, points, size, w, h) : '';
      const state = marks?.length ? ' · ' + (Replay.effect[marks[0].key]?.[0] || BattleIndex.generic(marks[0].rank)) : '';
      const cls = 'marker ' + (styles?.classes(p.i, marks) ?? '') + (detail && p.i === who ? 'chosen' : '');
      const label = p.form?.label ?? '选择' + name(heroNames[p.i]) + state;
      const layout =
        '--team:' + color(p.i) + ';--size:' + size + 'px;left:' + p.u.toFixed(2) + 'px;top:' + p.v.toFixed(2) + 'px';
      const html = (styles?.portrait(p.i) ?? Replay.minimapIcon(heroNames[p.i])) + hp + mark;
      return {i: p.i, cls, label, layout, html};
    });
    return {
      points,
      pins,
      background: (styles?.background ?? '') + '<svg class="pinline" aria-hidden="true">' + lines + '</svg>'
    };
  }
  return {layout, spreadPins};
}
