register('events_replicas', {}, () => {
  function open({cfg, p, allowedKey, facts}) {
    // The v1 player used this saved toggle when both skill and fallback
    // were absent. It was enabled in the recommended and ultimate modes.
    // Read only the preference, without invoking an unrelated specialist.
    function historicalChoice() {
      const override = p.overrides['skill:phantom_lancer_juxtapose'];
      return p.skill && (typeof override === 'boolean' ? override : p.skillMode !== 'none');
    }
    function replica(r, from, value, out, t) {
      const key = cfg(r[7]);
      if (!p.layers.areas || !(key ? allowedKey(key) : historicalChoice())) return;
      const meta = facts.replicaTag?.(r, from, t);
      out.replicas.push({
        ...value,
        model: r[2],
        owner: r[3],
        handle: r[5],
        serial: r[6],
        key,
        variant: r[9],
        from,
        ...(meta ? {meta} : {})
      });
    }
    return {replica};
  }
  const bearer = c => (c[22] >= 0 && c[22] === c[24] ? '分身' : '');
  return {open, bearer};
});
