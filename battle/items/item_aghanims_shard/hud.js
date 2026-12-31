register('item_aghanims_shard', {upgrade: 'shard'}, () => {
  const shardArt =
    '<svg class="shards" aria-hidden="true" viewBox="0 0 36 16" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="gem" d="m1.2 6.4 4.2-5.1 5 .4.4 4.7-4.9 4.1-4.3-1.2zM34.8 6.4l-4.2-5.1-5 .4-.4 4.7 4.9 4.1 4.3-1.2zM11.4 9l3.3-5.3 6.5-.4 3.4 5.5-3.6 6.1-6.3-.2z"/>  <path class="glint" d="m2 6 3.6-4 4.1.2L5 6.3zM25.9 2.1l4.4.1 3.6 4.2-4-1.2zM12 9l3.2-4.6 5.8-.5-3 5.5z"/>  <path class="core" d="m12 9 6 .2 2.7 5-5.5-.4zM6.2 9.7 5 6l4.8-3.4.3 3.5zM29.9 9.8l-4.1-3.6.3-3.8 4.4 3z"/> </svg>';
  function light(state, consumed = false, expanded = false) {
    const kind = 'shard',
      name = '魔晶';
    const status = state === 'active' ? 'on' : state === 'none' ? 'off' : 'unknown';
    const mark = status === 'unknown' ? '?' : '';
    let label = name + (status === 'unknown' ? '状态未知' : status === 'off' ? '未生效' : '已生效');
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
      shardArt +
      (mark ? '<b aria-hidden="true" class="' + 'uncertain' + '">' + mark + '</b>' : '') +
      '</span>';
    return expanded ? '<span class="aghDetail ' + status + '">' + lamp + label + '</span>' : lamp;
  }
  function result(data, p, i, expanded) {
    const buffs = data.permanentBuffs?.[i];
    const consumed = Array.isArray(buffs) && buffs.some(e => Array.isArray(e) && e[0] === 'aghanims_shard' && e[1] === 1);
    const raw = data.aghanimUpgrades?.[i];
    let state = Array.isArray(raw) ? raw[1] : undefined;
    if (state == null) {
      if (consumed) state = 'active';
      else if (Array.isArray(buffs)) state = 'none';
    }
    return light(state, consumed, expanded);
  }
  return {light, result};
});
