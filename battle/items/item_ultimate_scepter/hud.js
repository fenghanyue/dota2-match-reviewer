register('item_ultimate_scepter', {upgrade: 'scepter'}, () => {
  const scepterArt =
    '<svg class="staff" aria-hidden="true" viewBox="0 0 32 32" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="silver" d="M14.3 30.8v-2.6l-5.1-1.9-3.2 1.3.7-4L1 20l2.5-3.1 5 1 .2 3.2 4.8 1.8 2.5-3 2.5 3 4.8-1.8.2-3.2 5-1 2.5 3.1-5.7 3.6.7 4-3.2-1.3-5.1 1.9v2.6z" />  <path class="gem" d="M15.9 1 23 9.8l.6 5-3.9 6.1-7.4.1-4-6.1.6-5.1z"/>  <path class="glint" d="M16 1.8 15 12.4l-6.3 2.4 1-5.3z"/>  <path class="shine" d="m15 12.4 7.3-2.3-6.1-8.2z"/>  <path class="core" d="m15 12 7.5-1.8-6.4 10.2z"/>  <path class="facet" d="m15 12.6 1 8-3.7-.2-3.4-5.5z"/>  <path class="ridge" d="m3.6 18.5 4.1 1 .4 2.6 5 1.7M28.4 18.5l-4.1 1-.4 2.6-5 1.7M16 18v9" fill="none" stroke-width="1.75" stroke-linecap="round"/> </svg>';
  function light(state, consumed = false, expanded = false) {
    const kind = 'scepter',
      name = '神杖';
    const status = state === 'active' ? 'on' : state === 'none' ? 'off' : 'unknown';
    const mark = status === 'unknown' ? '?' : '';
    let label = name + (status === 'unknown' ? '状态未知' : status === 'off' ? '未生效' : '已生效');
    if (consumed && status === 'on') label = '已吸收神杖';
    const lamp =
      '<span class="aghLight ' +
      status +
      '" data-kind="' +
      kind +
      '" role="img" aria-label="' +
      label +
      '" title="' +
      label +
      '">' +
      scepterArt +
      (mark ? '<b aria-hidden="true" class="' + 'uncertain' + '">' + mark + '</b>' : '') +
      '</span>';
    return expanded ? '<span class="aghDetail ' + status + '">' + lamp + label + '</span>' : lamp;
  }
  function result(data, p, i, expanded) {
    const buffs = data.permanentBuffs?.[i];
    const consumed =
      Array.isArray(buffs) && buffs.some(e => Array.isArray(e) && e[0] === 'ultimate_scepter_2' && e[1] === 1);
    const raw = data.aghanimUpgrades?.[i];
    let state = Array.isArray(raw) ? raw[0] : undefined;
    if (state == null) {
      if (consumed) state = 'active';
      else if (p.items.slice(0, 6).includes('ultimate_scepter')) state = 'active';
      else if (Array.isArray(buffs) && p.items.length >= 6) state = 'none';
    }
    return light(state, consumed, expanded);
  }
  return {light, result};
});
