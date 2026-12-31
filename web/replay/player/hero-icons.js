// Accessible labels, empty slots, level pips and public signal lamps.
function createHeroIcons() {
  const {emptyArt, item, spell, esc, img} = Replay;
  function meters(h, m, a, b, dead) {
    const bar = (label, v, d) =>
      '<div class="meter" aria-label="' +
      label +
      '"><b style="width:' +
      (d > 0 ? clamp(((v ?? 0) / d) * 100, 0, 100) : 0) +
      '%"></b><span>' +
      integer(v) +
      ' / ' +
      integer(d) +
      '</span></div>';
    return (
      '<div class="meters">' +
      (dead ? '<strong class="deadBadge">' + dead + '</strong>' : bar('生命', h, m)) +
      bar('魔法', a, b) +
      '</div>'
    );
  }
  function icons(values, group, showCooldown = true) {
    if (group === 'spell' && Array.isArray(values) && values.length === 0) return '';
    if (!Array.isArray(values))
      return (
        '<div class="slots"><span class="slot unknown-slot">' +
        emptyArt(group, '', true) +
        '</span><span class="lbl">状态未知</span></div>'
      );
    if (!values.length) return '<div class="slots"><span class="lbl">无装备</span></div>';
    return (
      '<div class="slots">' +
      values
        .map(v => {
          let [k, l, cd] = Array.isArray(v) ? v : [v, null, null];
          if (!k) return '<span class="slot empty" role="img" aria-label="空栏位"></span>';
          if (!showCooldown) cd = null;
          let label = group === 'item' ? item(k) : spell(k);
          let desc =
            label + (valid(l) ? ' · ' + l + ' 级' : '') + (valid(cd) && cd > 0 ? ' · 冷却 ' + cd.toFixed(1) + ' 秒' : '');
          const pips =
            group === 'spell' && Number.isInteger(l) && l > 0
              ? '<span class="dots" aria-hidden="true">' + '<i></i>'.repeat(Math.min(l, 8)) + '</span>'
              : '';
          return (
            '<button class="slot ' +
            (group === 'spell' ? 'spell' : '') +
            '" data-label="' +
            esc(desc) +
            '" aria-label="' +
            esc(desc) +
            '">' +
            img(group, k) +
            pips +
            (cd > 0 ? '<em>' + cd.toFixed(1) + '</em>' : '') +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function lamp(signal) {
    const [style, label] =
      signal === 'ready'
        ? ['green', '大招就绪']
        : signal === 'mana'
          ? ['blue', '大招就绪，魔法不足']
          : signal === 'cooldown'
            ? ['off', '大招冷却中']
            : signal === 'unlearned'
              ? ['off', '未学习大招']
              : ['unknown', '大招状态未知'];
    return `<span class="lamp ${style}" aria-label="${label}" title="${label}">${style === 'unknown' ? '?' : ''}</span>`;
  }
  return {meters, icons, lamp};
}
