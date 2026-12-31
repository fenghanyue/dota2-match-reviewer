// Public scene layout is stable for old replays, the map and external checks.
// The scheduler calls per-source producers only for the current time slice.
const BattleScene = (() => {
  'use strict';
  const {millis} = BattleTimeline,
    {profile} = BattleSources;
  // Preserve nullable output fields from older scene snapshots, even when
  // no owner is active. This schema contains no executable handlers.
  const nullable = [];
  for (const spec of BattleSources.descriptors())
    for (const entry of spec.nullable || []) nullable.push(entry);
  function open({timeline, dispatch, appendReplicas, p}) {
    function assemble(seconds, side) {
      const t = millis(seconds),
        out = emptyBattleScene();
      if (dispatch.replicas)
        appendReplicas(out, t, side, (row, from, value) =>
          dispatch.replica(row, from, value, out, t, side)
        );
      for (const [field, layer, group, key, normal, ultimate] of nullable) {
        const mode = p[group + 'Mode'];
        const enabled =
          p.overrides[group + ':' + key] ??
          (mode === 'all' || (mode === 'default' && normal) || (mode === 'ultimate' && ultimate));
        if (!p.layers[layer] || !p[group] || !enabled) delete out[field];
      }
      const frame = {out, t, side, items: new Set()};
      dispatch.first(frame);
      dispatch.scene(frame);
      dispatch.overlay(out, t, side);
      dispatch.after(frame);
      for (const [j, marks] of out.badges) {
        const display = marks
          .filter(m => !frame.items.has(j + ':' + m.skill))
          .sort((a, b) => a.rank - b.rank || Number(!!b.icon) - Number(!!a.icon));
        for (const mark of display) delete mark.family;
        if (display.length) out.badges.set(j, display);
        else out.badges.delete(j);
      }
      dispatch.summarize(frame);
      dispatch.last(frame);
      return out;
    }
    function at(seconds, side) {
      if (!profile?.enabled) return assemble(seconds, side);
      const token = profile.enter('index.scene');
      try {
        return assemble(seconds, side);
      } finally {
        profile.leave(token);
      }
    }
    function measureCandidate(event, side) {
      const token = profile.owner(event.source, 'playback');
      try {
        return event.accept(event.row, side);
      } finally {
        profile.leave(token);
      }
    }
    function playbackTime(from, to, side) {
      const token = profile?.enabled ? profile.enter('index.playback') : null;
      try {
        const missed = timeline.missed(millis(from), millis(to), side, token ? measureCandidate : null);
        return missed === null ? to : missed / 1000;
      } finally {
        if (token) profile.leave(token);
      }
    }
    return Object.freeze({at, playbackTime});
  }
  return Object.freeze({open});
})();
