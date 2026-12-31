function playerSlots({placeholders}, {item, canonical, meta}, {img}) {
  // Old schema-1 exports have no neutral fields. Omit the row instead of implying the slots were empty.
  function neutralIcons(values, interactive = false, cooldowns = []) {
    if (!Array.isArray(values)) return '';
    const contents = ['中立装备', '附魔']
      .map((kind, j) => {
        const key = values[j];
        if (typeof key !== 'string' || !token('item', key)) return '';
        const cd = cooldowns[j],
          show = interactive && Number.isFinite(cd) && cd > 0;
        const desc = kind + '：' + item(key) + (show ? ' · 冷却 ' + cd.toFixed(1) + ' 秒' : '');
        return interactive
          ? '<button type="button" class="slot" data-label="' +
              esc(desc) +
              '" aria-label="' +
              esc(desc) +
              '">' +
              img('item', key, '', desc) +
              (show ? '<em>' + cd.toFixed(1) + '</em>' : '') +
              '</button>'
          : img('item', key, '', desc);
      })
      .join('');
    if (!contents) return '';
    return interactive
      ? '<div class="neutral-gear"><div class="lbl">中立<span>装备与附魔</span></div><div class="slots">' +
          contents +
          '</div></div>'
      : '<span class="neutral-inline" aria-label="中立装备与附魔">' + contents + '</span>';
  }
  // Keep the live slot order. These named entries are engine placeholders, even
  // though Valve assigns them artwork; the real invoked/stolen/devoured spell
  // uses its own key as soon as it occupies the slot.
  function cooldownSlots(rows) {
    if (!Array.isArray(rows)) return rows;
    return rows.filter(row => {
      const k = canonical('spell', Array.isArray(row) ? row[0] : row);
      return (
        k &&
        !owns(placeholders, k) &&
        !k.startsWith('special_bonus') &&
        !k.startsWith('generic_hidden') &&
        !k.startsWith('ability_') &&
        k !== 'attribute_bonus' &&
        !meta('spell', k)?.innatePassive
      );
    });
  }
  return {neutralIcons, cooldownSlots};
}
