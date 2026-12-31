// Resolve the visible upgrade or permanent benefit by its own ID. The
// displayed player and the owner of a permanent benefit need not coincide.
function replayHud(registry, {key, asset}, {img}) {
  const profiles = new Set(),
    benefits = new Map(),
    indicators = new Map(),
    rules = new Map();
  let legacyProfile, container;
  const profiler = typeof ReplayProfile === 'undefined' ? null : ReplayProfile;
  for (const [id, {metadata: meta}] of registry) {
    for (const kind of meta.permanent || []) {
      if (benefits.has(kind)) throw Error('Duplicate benefit ' + kind);
      benefits.set(kind, id);
    }
    if (meta.upgradeProfile) profiles.add(id);
    if (meta.legacyProfile) legacyProfile = id;
    if (meta.container) container = id;
    if (meta.upgrade) {
      if (indicators.has(meta.upgrade)) throw Error('Duplicate upgrade ' + meta.upgrade);
      indicators.set(meta.upgrade, id);
    }
  }
  function use(id) {
    if (!rules.has(id)) rules.set(id, registry.get(id)?.make({key, asset, img}));
    return rules.get(id);
  }
  function invoke(id, action, a, b, c, d, e, f) {
    if (!id) return;
    if (!profiler?.enabled) return use(id)?.[action]?.(a, b, c, d, e, f);
    const token = profiler.owner(id, 'hud');
    try {
      return use(id)?.[action]?.(a, b, c, d, e, f);
    } finally {
      profiler.leave(token);
    }
  }
  function profile(value) {
    if (value === true) return legacyProfile;
    if (value && profiles.has(value)) return value;
  }
  function permanent(kind, value, data, p, i, upgrades) {
    return invoke(benefits.get(kind), 'permanent', kind, value, data, p, i, upgrades);
  }
  function upgradeTip(hero, data) {
    const id = profile(key(hero));
    return invoke(id, 'upgradeTip', data);
  }
  function aghLight(shard, state, hero = false, consumed = false, expanded = false) {
    const id = profile(hero);
    if (id) return invoke(id, 'aghLight', shard, state, consumed, expanded);
    return invoke(indicators.get(shard ? 'shard' : 'scepter'), 'light', state, consumed, expanded) ?? '';
  }
  function aghPair(a, b, hero = false) {
    const cls = invoke(profile(hero), 'pairClass', a, b) ?? '';
    return invoke(container, 'pair', a, b, cls, hero, aghLight) ?? '';
  }
  function upgradeResult(data, p, i, shard, expanded) {
    const id = profile(key(p.hero)) ?? indicators.get(shard ? 'shard' : 'scepter');
    return invoke(id, 'result', data, p, i, expanded, shard) ?? '';
  }
  return Object.freeze({permanent, upgradeTip, aghLight, aghPair, upgradeResult});
}
