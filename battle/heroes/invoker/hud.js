register('invoker', {upgradeProfile: true, legacyProfile: true}, () => {
  // Custom HUD symbols shared by the live roster and final scoreboard.
  // Only render the upgrade state passed in by the caller. Never infer an
  // earlier activation from the final inventory or a later Invoker choice.
  const scepterArt =
    '<svg class="staff" aria-hidden="true" viewBox="0 0 32 32" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="silver" d="M14.3 30.8v-2.6l-5.1-1.9-3.2 1.3.7-4L1 20l2.5-3.1 5 1 .2 3.2 4.8 1.8 2.5-3 2.5 3 4.8-1.8.2-3.2 5-1 2.5 3.1-5.7 3.6.7 4-3.2-1.3-5.1 1.9v2.6z" />  <path class="gem" d="M15.9 1 23 9.8l.6 5-3.9 6.1-7.4.1-4-6.1.6-5.1z"/>  <path class="glint" d="M16 1.8 15 12.4l-6.3 2.4 1-5.3z"/>  <path class="shine" d="m15 12.4 7.3-2.3-6.1-8.2z"/>  <path class="core" d="m15 12 7.5-1.8-6.4 10.2z"/>  <path class="facet" d="m15 12.6 1 8-3.7-.2-3.4-5.5z"/>  <path class="ridge" d="m3.6 18.5 4.1 1 .4 2.6 5 1.7M28.4 18.5l-4.1 1-.4 2.6-5 1.7M16 18v9" fill="none" stroke-width="1.75" stroke-linecap="round"/> </svg>';
  const shardArt =
    '<svg class="shards" aria-hidden="true" viewBox="0 0 36 16" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="gem" d="m1.2 6.4 4.2-5.1 5 .4.4 4.7-4.9 4.1-4.3-1.2zM34.8 6.4l-4.2-5.1-5 .4-.4 4.7 4.9 4.1 4.3-1.2zM11.4 9l3.3-5.3 6.5-.4 3.4 5.5-3.6 6.1-6.3-.2z"/>  <path class="glint" d="m2 6 3.6-4 4.1.2L5 6.3zM25.9 2.1l4.4.1 3.6 4.2-4-1.2zM12 9l3.2-4.6 5.8-.5-3 5.5z"/>  <path class="core" d="m12 9 6 .2 2.7 5-5.5-.4zM6.2 9.7 5 6l4.8-3.4.3 3.5zM29.9 9.8l-4.1-3.6.3-3.8 4.4 3z"/> </svg>';
  const orbNames = new Map([
    ['quas', '冰'],
    ['wex', '雷'],
    ['exort', '火']
  ]);
  function aghLight(shard, state, consumed = false, expanded = false) {
    const kind = shard ? 'shard' : 'scepter',
      name = shard ? '魔晶' : '神杖';
    const element = orbNames.get(state);
    const status = element || state === 'active' ? 'on' : state === 'none' ? 'off' : 'unknown';
    const mark = element || (status === 'unknown' || status === 'on' ? '?' : '');
    let label = name + (status === 'unknown' ? '状态未知' : status === 'off' ? '未生效' : '已生效');
    if (!shard && consumed && status === 'on') label = '已吸收神杖';
    if (status === 'on') label += element ? ' · ' + element + '系' : ' · 分系未记录';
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
      (shard ? shardArt : scepterArt) +
      (mark ? '<b aria-hidden="true" class="' + (element ? state : 'uncertain') + '">' + mark + '</b>' : '') +
      '</span>';
    return expanded ? '<span class="aghDetail ' + status + '">' + lamp + label + '</span>' : lamp;
  }
  function result(data, p, i, expanded, shard) {
    const list = v => (Array.isArray(v) ? v : []);
    const buffs = data.permanentBuffs?.[i];
    const consumed = list(buffs).some(
      e => Array.isArray(e) && e[0] === (shard ? 'aghanims_shard' : 'ultimate_scepter_2') && e[1] === 1
    );
    let state = list(data.aghanimUpgrades?.[i])[shard ? 1 : 0];
    // Old exports can establish consumption or an ordinary main-slot
    // Scepter. Invoker must activate his upgrade separately.
    if (state == null) {
      if (consumed) state = 'active';
      else if (!shard && p.items.slice(0, 6).includes('ultimate_scepter')) state = null;
      else if (Array.isArray(buffs) && (shard || p.items.length >= 6)) state = 'none';
    }
    return aghLight(shard, state, consumed, expanded);
  }
  const pairClass = (scepter, shard) => (scepter !== 'none' || shard !== 'none' ? ' invoker' : '');
  const upgradeTip = data => Array.isArray(data.aghanimUpgrades) ? null : '旧录像缺少祈求者的神杖、魔晶分系，可在录像库选择「…」重新解析。';
  return {result, pairClass, upgradeTip, aghLight};
});
