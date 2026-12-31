// Battle v1 entry point. Each replay owns its settings, timeline and
// specialist instances. Loading a new replay never mutates an older one.
const BattleIndex = (() => {
  'use strict';
  const {owner, involved, profile} = BattleSources;
  const {visible, worldPoint} = BattleVisibility;
  const {
    timedState,
    category,
    priority,
    generic,
    globals,
    globalNames,
    layers,
    unitLayers,
    categories,
    groupKeys,
    targetedChannels,
    save,
    select,
    chosen,
    defaults
  } = BattleSettings;
  function initialize(data, statuses, publicEvents, towers, supplement) {
    const p = BattleSettings.preferences(),
      timeline = new BattleTimeline.Intervals();
    const input = BattleInput.open(data, p),
      {b, enhanced, cfg, castKey, stolen, paths, creeps, unitsAt} = input;
    const visibility = BattleVisibility.open({data, b, paths});
    const {
      hero,
      alive,
      known,
      disguiseStart,
      stateAllowed,
      sourceKnown,
      slot,
      same,
      showCast,
      knownDuring,
      appendReplicas
    } = visibility;
    const lookup = BattleInput.references({
      b,
      statuses,
      cfg,
      slot,
      alive,
      same,
      globals,
      globalRefs: BattleSettings.globalRefs
    });
    const dispatch = BattleDispatch.open({data, b, publicEvents, statuses, cfg, castKey, timeline});
    const {active, modules, hideButton} = dispatch;
    const effects = new Map(),
      contributions = [];
    const registerEffect = (order, key, value) => contributions.push({order, key, value});
    const allowedKey = BattleSettings.permits({data, p, stolen});
    const {allowed} = BattleSettings;
    const inputs = Object.freeze({
      data,
      frames: data.frames,
      statuses,
      publicEvents,
      towers,
      supplement,
      p,
      registerEffect,
      ...input,
      ...visibility,
      ...lookup,
      ...BattleTimeline,
      visibleDuring: knownDuring,
      visible,
      worldPoint,
      allowed,
      allowedKey,
      category,
      priority,
      globals,
      globalNames,
      replicaKey: BattleSources.replicaKey
    });
    dispatch.run(inputs);
    const skills = BattleSettings.menu(data, b, effects, contributions);
    dispatch.attach(inputs, effects);
    const choices = BattleSettings.choicesFor({
      b,
      statuses,
      skills,
      effects,
      castKey,
      showCast,
      slot,
      stolen,
      stateAllowed,
      sourceKnown,
      hideButton
    });
    const {at, playbackTime} = BattleScene.open({timeline, dispatch, appendReplicas, p});
    const capabilities = Object.freeze(BattleSources.capabilities(b));
    const model = {
      at,
      active,
      modules,
      heroRules: dispatch.heroRules(),
      hero,
      alive,
      known,
      disguiseStart,
      enhanced,
      stolen,
      ...capabilities,
      hasCreeps: !!creeps,
      unitsAt,
      innates: lookup.innates,
      stateAllowed,
      sourceKnown,
      p,
      skills,
      effects,
      choices,
      playbackTime
    };
    // Keep the historical flags in place while allowing new views to pass
    // the entire read-only feature table to the responsible source.
    return Object.defineProperty(model, 'capabilities', {value: capabilities});
  }
  function create(data, statuses, publicEvents, towers, supplement) {
    if (!profile?.enabled) return initialize(data, statuses, publicEvents, towers, supplement);
    const token = profile.enter('index.create');
    try {
      return initialize(data, statuses, publicEvents, towers, supplement);
    } finally {
      profile.leave(token);
    }
  }
  return {
    create,
    owner,
    involved,
    timedState,
    category,
    priority,
    generic,
    globals,
    globalNames,
    layers,
    unitLayers,
    categories,
    groupKeys,
    targetedChannels,
    save,
    select,
    chosen,
    defaults,
    visible
  };
})();
