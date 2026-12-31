// Screen-space occupancy, connector routing and bounded caption layout.
function createLabels({scene, points, viewport, paint}, labels, {title, color, clamp, esc}) {
  const {w, h, size, inView} = viewport,
    {ctx, path} = paint;
  const markups = [],
    occupied = [],
    requests = [],
    guides = [];
  const reserve = (x, y, bw, bh) => occupied.push([x, y, bw, bh]);
  const free = (x, y, bw, bh) =>
    x >= 3 &&
    x + bw <= w - 3 &&
    y >= 3 &&
    y + bh <= h - 3 &&
    !occupied.some(([a, b, c, d]) => x < a + c + 2 && x + bw + 2 > a && y < b + d + 2 && y + bh + 2 > b);
  const place = (cls, x, y, html, style = '') =>
    markups.push({
      cls,
      html,
      layout: 'left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;' + style
    });
  // Keep pin annotations outside every portrait, its health bar and any
  // control mark. Alternate sides when multiple heroes are close together.
  function pinAnnotation(pin, bw, bh, cls, html, style, bar = false, diagonal = false) {
    const {u, v} = pin,
      edge = size / 2;
    const offsets = bar
      ? [
          [0, -edge - bh / 2 - 15],
          [0, edge + bh / 2 + 11],
          [-edge - bw / 2 - 5, 0],
          [edge + bw / 2 + 8, 0]
        ]
      : [
          [-edge - bw / 2 - 4, 0],
          [0, -edge - bh / 2 - 15],
          [edge + bw / 2 + 8, 0],
          [0, edge + bh / 2 + 11]
        ];
    // Tight stone clusters can use an adjacent corner instead of dropping
    // a countdown. Keep the candidate close and apply the same no-overlap test.
    if (diagonal)
      for (const dy of [-edge - bh / 2 - 11, edge + bh / 2 + 9])
        for (const dx of [-edge - bw / 2 - 2, edge + bw / 2 + 4]) offsets.push([dx, dy]);
    if (pin.reticle) {
      // Stay just above the target ring. If the centre is occupied,
      // try both shoulders before a lateral or lower placement.
      const gap = pin.reticle + bh / 2 + 3;
      offsets.unshift([0, -gap], [gap, -gap * 0.7], [-gap, -gap * 0.7], [gap + 6, -gap], [-gap - 6, -gap]);
    }
    for (const step of [0, 9, 18]) {
      for (const [dx, dy] of offsets) {
        const x = Math.round(u + dx + Math.sign(dx) * step - bw / 2),
          y = Math.round(v + dy + Math.sign(dy) * step - bh / 2);
        if (
          !free(x, y, bw, bh) ||
          points.some(
            ({i, u, v}) =>
              scene.badges.get(i)?.length &&
              x < u + edge + 16 &&
              x + bw > u + edge - 9 &&
              y < v - edge + 12 &&
              y + bh > v - edge - 9
          )
        )
          continue;
        if (pin.anchorColor)
          path(
            [
              [u, v],
              [clamp(u, x, x + bw), clamp(v, y, y + bh)]
            ],
            pin.anchorColor,
            1.3
          );
        place(cls, x, y, html, 'width:' + bw + 'px;height:' + bh + 'px;' + style);
        reserve(x, y, bw, bh);
        return true;
      }
    }
    return false;
  }
  function label(k, at, priority, tilt, icon = '', text = title(k), tint = color(k), cast = null) {
    if (inView(at, 8)) requests.push({k, at, priority, tilt, icon, text, tint, cast});
  }
  function flush() {
    // Leave the ring and connecting line clear of skill labels. Sample
    // from a visible end so even a cross-map charge costs one screenful.
    for (const {a, b, r} of guides) {
      reserve(b[0] - r, b[1] - r, 2 * r, 2 * r);
      const [start, end] = inView(a, 12) ? [a, b] : [b, a];
      const dx = end[0] - start[0],
        dy = end[1] - start[1],
        length = Math.hypot(dx, dy);
      for (let d = 0; d < length; d += 10) {
        const pt = [start[0] + (dx * d) / length, start[1] + (dy * d) / length];
        if (!inView(pt, 12)) break;
        reserve(pt[0] - 5, pt[1] - 5, 10, 10);
      }
    }
    const placed = new Set(),
      named = new Set();
    for (const {k, at, priority, tilt, icon, text, tint, cast} of requests.sort((a, b) => a.priority - b.priority)) {
      const token = k + ':' + Math.round(at[0]) + ':' + Math.round(at[1]);
      if (placed.has(token) && priority > 1) continue;
      let done = false;
      // When an effect already has a caption, retain the icon at its
      // caster. Separate casts of the same spell still get their own labels.
      const compact = cast != null && named.has(cast) && icon;
      for (const caption of compact ? [''] : icon && text && priority > 1 ? [text, ''] : [text]) {
        const s = Array.from(caption).slice(0, 10).join('');
        ctx.font = 'bold 11px sans-serif';
        const bw = Math.ceil(ctx.measureText(s).width) + (icon ? 21 : 0) + (s ? 13 : 3),
          bh = icon ? 23 : 20;
        for (const distance of [32, 49, 66, 88, 115]) {
          for (const delta of [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.2, -2.2, 2.75, -2.75, Math.PI]) {
            const a = tilt + delta;
            const x = clamp(at[0] + (distance + bw * 0.37) * Math.cos(a) - bw / 2, 4, w - bw - 4);
            const y = clamp(at[1] + (distance + bh * 0.37) * Math.sin(a) - bh / 2, 4, h - bh - 4);
            if (!free(x, y, bw, bh)) continue;
            const b = [clamp(at[0], x + 3, x + bw - 3), clamp(at[1], y + 3, y + bh - 3)];
            if (priority !== 1 || at[1] !== 1) path([at, b], tint + 'b8', 0.95);
            reserve(x, y, bw, bh);
            place('battleLabel', x, y, icon + esc(s), '--accent:' + tint + ';height:' + bh + 'px;width:' + bw + 'px');
            if (cast != null && s) named.add(cast);
            placed.add(token);
            done = true;
            break;
          }
          if (done) break;
        }
        if (done) break;
      }
    }
    while (labels.children.length > markups.length) labels.lastChild.remove();
    for (const [i, m] of markups.entries()) {
      const el = labels.children[i] || labels.appendChild(document.createElement('span'));
      if (el.className !== m.cls) el.className = m.cls;
      if (el.layout !== m.layout) {
        el.style.cssText = m.layout;
        el.layout = m.layout;
      }
      if (el.markup !== m.html) {
        el.innerHTML = m.html;
        el.markup = m.html;
      }
    }
  }
  return {reserve, place, free, label, pinAnnotation, guides, flush};
}
