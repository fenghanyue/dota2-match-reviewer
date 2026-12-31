// Badge layout is independent of the source. A private formatter may
// choose artwork, wording and an alternative corner for each detail.
function createBadgeView({detail}, {esc, art, spell}) {
  const symbols = ['Ⅱ', '✦', '×', '⌁', '◆', '•'];
  function badge(marks, scene, pin, points, size, width, height) {
    if (!marks?.length) return '';
    const regular = marks.filter(m => !m.detail),
      m = regular[0];
    const blocked = dir =>
      pin.u + dir * (size / 2 + 28) < 0 ||
      pin.u + dir * (size / 2 + 28) > width ||
      points.some(
        p => p !== pin && (p.u - pin.u) * dir > 0 && (p.u - pin.u) * dir < size + 28 && Math.abs(p.v - pin.v) < size
      );
    const details = marks
      .filter(m => m.detail)
      .map(r => {
        const spec = detail({scene, pin, regular: m, blocked}, r) ?? {};
        const extra = spec.extra ?? ' mapStateIcon mapStateDetail mapStateDetail-' + r.detail;
        const suffix =
          spec.suffix ?? (r.remaining ? ' · 剩余 ' + r.remaining + ' 秒' : r.count ? ' · ' + r.count + ' 层' : '');
        const label = (r.label || spec.text || spell(r.skill)) + suffix;
        const icon = spec.icon ?? art(r.skill);
        let placement = spec.placement ?? '';
        if (pin && spec.avoid && blocked(-1)) {
          // The portraits can be a single pin-width apart. Try the other
          // corner first, then the spaces above and below the health bar.
          const half = size / 2,
            offset = half + 7;
          const options = [
            ['', -offset, 4 - half],
            [' wrRight' + (m ? ' stormLower' : ''), offset, (m ? 22 : 4) - half],
            [' stormAbove', 0, -half - 11],
            [' stormBelow', 0, half + 14]
          ];
          let best = Infinity;
          for (const [cls, dx, dy] of options) {
            const x = pin.u + dx,
              y = pin.v + dy;
            let cost = x < 17 || x > width - 17 || y < 8 || y > height - 8 ? 1000 : 0;
            for (const other of points)
              if (other !== pin) {
                const gap = Math.hypot(Math.max(0, Math.abs(other.u - x) - 17), Math.max(0, Math.abs(other.v - y) - 8));
                cost += Math.max(0, half + 3 - gap);
              }
            if (cost < best) {
              best = cost;
              placement = cls;
            }
            if (!cost) break;
          }
        }
        return (
          '<span class="mapState' +
          extra +
          placement +
          '" aria-label="' +
          esc(label) +
          '">' +
          icon +
          (r.remaining ? '<small>' + esc(r.remaining) + '</small>' : r.count ? '<small>' + esc(r.count) + '</small>' : '') +
          '</span>'
        );
      })
      .join('');
    if (!m) return details;
    const label = Replay.effect[m.key]?.[0] || BattleIndex.generic(m.rank);
    return (
      details +
      '<span class="mapState state' +
      m.rank +
      (m.icon ? ' mapStateIcon' : '') +
      '" aria-label="' +
      esc(label) +
      '">' +
      (m.icon ? art(m.icon) : symbols[m.rank]) +
      (regular.length > 1 ? '<sup>+' + (regular.length - 1) + '</sup>' : '') +
      '</span>'
    );
  }
  return badge;
}
