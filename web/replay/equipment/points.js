function equipmentPoints(rows, heroName, includeAll) {
  const groups = [];
  function points(h, scale, pad) {
    groups[h] = arrange(rows[h], scale, includeAll());
    return groups[h]
      .map(({x, cover, items}, j) => {
        const another = items.find(r => r !== cover);
        const hint = another ? '，共 ' + items.length + ' 条记录' : '';
        return `<button class="eqPoint${another ? ' stacked' : ''}" style="left:${pad + x}px" data-a="gearPoint:${h}:${j}"
     aria-label="${heroName(h)} ${time(cover.t)} ${esc(item(cover.k))}${hint}">${another ? img('item', another.k, 'behind') : ''}${img('item', cover.k)}</button>`;
      })
      .join('');
  }
  function open(h, j) {
    const group = groups[h]?.[j];
    if (!group) return;
    const line = (label, t) =>
      `<div class="between eqWhen"><span>${label} <time>${time(t)}</time></span>${btn('看这波', 'watchItem:' + h + ':' + Math.max(0, t), 'play', 'eqJump')}</div>`;
    show(
      heroName(h) + ' · 出装记录' + (group.items.length > 1 ? '（' + group.items.length + ' 条）' : ''),
      group.items
        .map(
          ({k, t, kind, main}) =>
            `<div class="eqDetail"><div class="group">${img('item', k)}<b>${esc(item(k))}</b></div>
      ${line(kind, t)}
      ${kind === '购买 / 合成' ? (main != null ? line('首次进主栏', main) : '<small>无对应主栏记录</small>') : ''}</div>`
        )
        .join('')
    );
  }
  return {points, open};
}
