// The two side masks and the raw source-visibility checks are mandatory.
// Individual owners can further restrict their own records. They see only
// eligible rows when combining concurrent icons.
function renderStatuses(j, view, seekTime, side, battle, statuses, panelState, prettyTime) {
  if (!ReplayProfile.enabled) return statusBar(j, view, seekTime, side, battle, statuses, panelState, prettyTime);
  const token = ReplayProfile.enter('view.statusBar');
  try {
    return statusBar(j, view, seekTime, side, battle, statuses, panelState, prettyTime);
  } finally {
    ReplayProfile.leave(token);
  }
}

function statusBar(j, view, seekTime, side, battle, statuses, panelState, prettyTime) {
  const {name, asset, item, spell, img, esc} = Replay;
  const valid = Number.isFinite,
    integer = n => (valid(n) ? Math.round(n) : '—');
  const k = view === 'rad' ? 1 : 2;
  const allowed = m => (m & (k << 2)) !== 0 && (m & k) !== 0;
  const entitled = view === 'all' || side === view;
  const readable = m => entitled || allowed(m);
  const ms = Math.floor(seekTime * 1000 + 0.000001);
  const {source, ability} = panelState;
  const entries = [],
    groups = new Map();
  for (const o of panelState.at(statuses[j], seekTime)) {
    if (!readable(o.mask)) continue;
    if (battle?.enhanced && !battle.stateAllowed(o, view, ms)) continue;
    const st = lastChangeAt(o.stacks, seekTime);
    if (!entitled) {
      if (o.stackOnly && !allowed(st?.[2])) continue;
      if (
        o.refreshWithStack &&
        valid(o.expectedEnd) &&
        seekTime >= o.expectedEnd &&
        !o.stacks.some(([t, , mask, end]) => t <= seekTime && seekTime < end && allowed(mask))
      )
        continue;
    }
    const rule = source(o);
    if (rule.visible && !rule.visible(o, entitled, st, seekTime, allowed)) continue;
    const priority = rule.priority?.(o) ?? (o.benefit === false ? 0 : o.benefit === true ? 2 : 3);
    entries.push({o, st, rule, priority});
  }
  entries.sort((a, b) => a.priority - b.priority);
  for (const entry of entries)
    if (entry.rule.combine) {
      if (!groups.has(entry.rule)) groups.set(entry.rule, []);
      groups.get(entry.rule).push(entry);
    }
  for (const [rule, list] of groups) groups.set(rule, new Set(rule.combine(list)));
  const a = groups.size ? entries.filter(e => !e.rule.combine || groups.get(e.rule).has(e)) : entries;
  const innates = [];
  if (entitled)
    for (const {key, records} of battle?.innates?.(j, seekTime, view) || []) {
      const icon = ability(key)?.innate?.(key, records, a);
      if (!icon) continue;
      const {meta, title, count} = icon;
      const label = esc('先天技能 · ' + title + (count ? ' · 计数 ' + count : ''));
      innates.push(
        '<button class="statusIcon innate" data-status="' +
          esc(JSON.stringify(meta)) +
          '" data-label="' +
          label +
          '" aria-label="' +
          label +
          '">' +
          img('spell', key) +
          (count && count < 10000 ? '<em>' + integer(count) + '</em>' : '') +
          '<small aria-hidden="true">先</small></button>'
      );
    }
  const extra = entitled ? panelState.extra(j, seekTime) : null;
  if (!a.length && !innates.length && !extra) return '';
  function button({o, st, rule, healing}) {
    const count = st && st[0] <= seekTime && readable(st[2]) ? st[1] : null;
    const reveal = !battle?.enhanced || battle.sourceKnown(o, view, ms);
    const s = reveal ? o.skill : null,
      type = s?.startsWith('item_') ? 'item' : 'spell';
    const skill = s ? (type === 'item' ? item(s) : spell(s)) : null;
    const actor = !reveal ? null : (rule.actorName?.(o) ?? (o.actor ? name(o.actor) : null));
    const remaining = reveal ? rule.statusRemaining(o, seekTime, readable) : null;
    const unknownControlSource = !skill && panelState.unknownSource(o);
    const on = reveal && rule.switchLabel?.(o, healing);
    const title = on || (reveal ? o.tag : BattleIndex.categories[BattleIndex.category(o.kind)]);
    const desc = [
      actor,
      skill,
      title === skill ? null : title,
      unknownControlSource ? '技能来源未记录' : null,
      count > 0 ? integer(count) + ' 层' : null,
      remaining ? '剩余 ' + remaining + ' 秒' : null
    ]
      .filter(Boolean)
      .join(' · ');
    const info = {
      title: on && skill ? skill + ' · ' + title : title || skill || '状态效果',
      actor,
      skill,
      from: o.from,
      count,
      remaining
    };
    if (on && o.openingSwitch) info.opening = true;
    const special = rule.customButton?.(o, reveal, prettyTime, info, type, s);
    if (special) return special;
    const style = on ? 'toggleOn' : o.benefit === false ? 'bad' : o.benefit === true ? 'good' : 'neutral';
    const badge = on ? '<small aria-hidden="true">' + (rule.switchBadge?.(o, title) ?? '开') + '</small>' : '';
    const artwork =
      rule.artwork?.(o) ??
      Replay.statusArtwork?.(reveal ? o.kind : '', s, o.benefit) ??
      (s && asset(type, s) ? img(type, s) : '<span aria-hidden="true">◇</span>');
    return (
      '<button data-status="' +
      esc(JSON.stringify(info)) +
      '" class="statusIcon ' +
      style +
      '" aria-label="' +
      esc(desc) +
      '" data-label="' +
      esc(desc) +
      '">' +
      artwork +
      (count > 0 ? '<em>' + integer(count) + '</em>' : '') +
      (remaining ? '<span class="statusTimer" aria-hidden="true">' + remaining + '</span>' : '') +
      badge +
      '</button>'
    );
  }
  const buttons = [];
  for (const entry of a) {
    if (!ReplayProfile.enabled) {
      buttons.push(button(entry));
      continue;
    }
    const token = ReplayProfile.owner(entry.rule.id, 'status');
    try {
      buttons.push(button(entry));
    } finally {
      ReplayProfile.leave(token);
    }
  }
  if (extra) buttons.splice(a.filter(entry => entry.priority <= extra.after).length, 0, extra.html);
  return '<div class="effects" aria-label="当前增益和减益">' + buttons.join('') + innates.join('') + '</div>';
}
