function playerEquipment(data, players, upgrades) {
  function aghanim(i, shard, expanded) {
    return Replay.hud.upgradeResult(data, players[i], i, shard, expanded);
  }
  const gear = (i, interactive = false) => {
    const {items, neutral} = players[i];
    if (!interactive) {
      const group = (offset, count) =>
        Array.from({length: count}, (_, n) =>
          offset + n < items.length ? img('item', items[offset + n]) : emptyArt('item', '', true)
        ).join('');
      return `<span class="gearMain" role="group" aria-label="主栏">${group(0, 6)}</span>
        <span class="gearBag" role="group" aria-label="背包">${group(6, 3)}</span>
        ${neutralIcons(neutral) || '<span class="neutral-inline"></span>'}
        <span class="gearAgh">${aghanim(i, false, false)}${aghanim(i, true, false)}</span>`;
    }
    const slots = (a, offset) =>
      a
        .map((k, j) =>
          k
            ? `<button data-a="item:${i}:${offset + j}" aria-label="${esc(item(k))}">${img('item', k)}</button>`
            : img('item', k)
        )
        .join('');
    const main = slots(items.slice(0, 6), 0) || emptyArt('item', '', true);
    const pack = items.length > 6 ? `<div class="packline"><small>背包</small>${slots(items.slice(6), 6)}</div>` : '';
    return main + pack + neutralIcons(neutral, true);
  };
  function permanent(i, expanded = false) {
    const entries = data.permanentBuffs?.[i];
    if (!Array.isArray(entries)) return '';
    const chips = [];
    for (const pair of entries) {
      if (!Array.isArray(pair)) continue;
      const [k, v] = pair;
      if (!Number.isInteger(v) || v <= 0) continue;
      const display = Replay.hud.permanent(k, v, data, players[i], i, upgrades);
      if (!display) continue;
      const {icon, label} = display;
      chips.push('<span class="permanent">' + icon + label + '</span>');
    }
    return chips.length
      ? '<div class="permanentList">' + (expanded ? '<small>永久增益</small>' : '') + chips.join('') + '</div>'
      : '';
  }
  function timeline(i, buy) {
    const purchases = players[i].purchases;
    if (buy) {
      if (!purchases) return '<p class="footnote">此录像没有购买记录。请重新解析原始录像，或查看首次进主栏的时间。</p>';
      return (
        '<p class="footnote">记录包含合成和配方。赛前记录从开局回看。</p>' +
        (purchases.map(([t, k]) => point(i, t, img('item', k), item(k), Replay.labels.purchaseNote(k))).join('') ||
          '<p class="empty">未记录购买</p>')
      );
    }
    const first = list(data.frames[0]?.[2]?.[i]?.[8]).slice(0, 6).map(itemKey).filter(Boolean);
    const gear = Review.filterEvents(data, {filter: 'gear', focus: i});
    return (
      `<p class="footnote">按装备首次进入主栏的时间排列。</p>` +
      (first.length ? `<div class="starting"><small>开局</small>${first.map(k => img('item', k)).join('')}</div>` : '') +
      (gear.map(e => point(i, e[1], img('item', e[5]), item(e[5]), '')).join('') || '<p class="empty">没有后续装备记录</p>')
    );
  }
  return {aghanim, gear, permanent, timeline};
}
