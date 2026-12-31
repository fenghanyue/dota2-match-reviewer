function reportSvg(chosen) {
  function graph(model, sample) {
    const {mode, mini, points, team, h, left, right, slots, value, end, max, x, y} = model;
    if (points.length < 2) return empty('暂无' + modes[mode] + '数据');
    const zero = y(0),
      axes = team ? [max, max / 2, 0, -max / 2, -max] : [max, max / 2, 0];
    const label = a => (a === 0 || mode === 3 ? a : (a < 0 ? '−' : team ? '+' : '') + Math.abs(a / 1000) + 'k');
    const tickCount = mini ? 3 : 5;
    const step = end < 60 ? Math.max(1, Math.round(end / tickCount)) : Math.max(1, Math.round(end / (60 * tickCount))) * 60;
    const ticks = [0];
    for (let t = step; t < end - step * 0.75; t += step) ticks.push(t);
    ticks.push(end);
    const t = sample?.[0];
    const attrs = mini
      ? 'aria-hidden="true"'
      : `id="trend" role="slider" tabindex="0" aria-label="选择比赛时间" aria-valuemin="${points[0][0]}" aria-valuemax="${end}" aria-valuenow="${t}" aria-valuetext="${fmt(t)}"`;
    const paths = slots.map(j => {
      const step = Math.ceil(points.length / 320);
      const coords = [];
      let previous = null;
      for (let k = 0; k < points.length; k++) {
        const v = value(points[k], j);
        if (!valid(v)) {
          previous = null;
          continue;
        }
        const last = k === points.length - 1 || !valid(value(points[k + 1], j));
        if (previous !== null && !last && (mode === 3 ? previous === v : k % step)) continue;
        const a = x(points[k][0]).toFixed(2),
          b = y(v).toFixed(2);
        coords.push(previous === null ? `M${a} ${b}` : mode === 3 ? `H${a}V${b}` : `L${a} ${b}`);
        previous = v;
      }
      if (!coords.length) return '';
      const path = coords.join('');
      const fill = team
        ? `<path d="${path}L${right} ${zero}L${x(points[0][0])} ${zero}Z" fill="url(#strokeC)" fill-opacity=".24"/>`
        : '';
      return (
        fill +
        `<path class="trendLine" d="${path}" fill="none" stroke="${team ? 'url(#strokeC)' : colorAt(j)}" stroke-width="${team || j === chosen() ? 2.3 : 1.7}" stroke-linejoin="round"/>`
      );
    });
    return `<svg class="graph" ${attrs} viewBox="0 0 340 ${h}">
    <defs><linearGradient id="strokeC" x1="0" y1="0" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="${(zero - 0.2) / h}" stop-color="#64d6aa"/><stop offset="${zero / h}" stop-color="#fb8179"/>
    </linearGradient></defs>
    ${axes
      .map(
        a => `<path d="M${left} ${y(a)}H${right}" stroke="${a ? '#ffffff16' : '#657486'}" stroke-dasharray="${a ? '3 4' : 'none'}"/>
      ${mini ? '' : `<text x="0" y="${y(a) + 4}">${label(a)}</text>`}`
      )
      .join('')}
    ${!team && chosen() >= 0 ? paths.filter((_, i) => i !== chosen()).join('') + paths[chosen()] : paths.join('')}
    ${ticks.map(s => `<text x="${x(s)}" y="${h - 4}" text-anchor="${s === 0 ? 'start' : s === end ? 'end' : 'middle'}">${s % 60 === 0 ? s / 60 + '′' : fmt(s)}</text>`).join('')}
    ${mini ? '' : `<g id="cursor">${cursor(model, sample)}</g>`}
  </svg>`;
  }
  return {graph};
}
