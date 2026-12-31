// Canvas primitives work only on projected screen coordinates and lengths.
function createBrush(ctx, tau) {
  function path(coords, tint, width = 1, dash = []) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(...coords[0]);
    for (let i = 1; i < coords.length; i++) ctx.lineTo(...coords[i]);
    ctx.lineWidth = width;
    ctx.strokeStyle = tint;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function circle(x, y, r, fill, stroke, width = 1, dash = []) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  function arrow(a, b, tint, width, dashed = false) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    path([a, b], tint, width, dashed ? [4, 3] : []);
    const e = width * 1.6 + 2;
    const wing = d => [b[0] - e * Math.cos(angle + d), b[1] - e * Math.sin(angle + d)];
    path([wing(-0.65), b, wing(0.65)], tint, width);
  }
  function band(a, b, start, end, tint, plain = false, dashed = false) {
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]),
      u = -Math.sin(d),
      v = Math.cos(d);
    const offset = ([x, y], r) => [x + u * r, y + v * r];
    const polygon = [offset(a, start), offset(b, end), offset(b, -end), offset(a, -start)];
    ctx.beginPath();
    ctx.moveTo(...polygon[0]);
    for (const xy of polygon.slice(1)) ctx.lineTo(...xy);
    ctx.closePath();
    ctx.fillStyle = tint + (dashed ? '15' : '28');
    ctx.fill();
    ctx.strokeStyle = tint + 'b0';
    ctx.lineWidth = 1.2;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.stroke();
    if (dashed) {
      ctx.setLineDash([]);
      return;
    }
    if (!plain) arrow(a, b, tint, 1.5);
  }
  // A centred hatch pattern over a segment, with an optional clip in pixels.
  function hatch(a, b, start, tint, stroke, clip) {
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]),
      u = -Math.sin(d),
      v = Math.cos(d);
    const offset = ([x, y], r) => [x + u * r, y + v * r];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (clip != null && length > 0) {
      const f = Math.min(0.5, clip / length);
      const mid = a.map((x, i) => (x + b[i]) / 2);
      a = a.map((x, i) => mid[i] + (x - mid[i]) * 2 * f);
      b = b.map((x, i) => mid[i] + (x - mid[i]) * 2 * f);
    }
    path([a, b], tint, 1.7);
    const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    for (let i = 0; i < n; i++) {
      const mid = a.map((x, j) => x + ((b[j] - x) * (i + 0.5)) / n);
      path([offset(mid, -start * 0.7), offset(mid, start * 0.7)], stroke, 1.5);
    }
  }
  return {ctx, path, circle, arrow, band, hatch};
}
