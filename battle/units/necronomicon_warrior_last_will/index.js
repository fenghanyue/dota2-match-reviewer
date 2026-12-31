register('necronomicon_warrior_last_will', {}, () => {
  function open({index, cfg, facts, allowedKey, visible, known}) {
    function onHits(r) {
      index.add('hits', r, r[0], r[0] + 360);
    }
    function paintHits(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const named = cfg(r[1]),
        k = named;
      const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
      if (reflected !== undefined) {
        if (reflected) out.hits.push(reflected);
        return;
      }
      if (!allowedKey(k) || !visible(r[4], side) || !known(r[3], from, side) || !known(r[3], t, side)) return;
      if (side !== 'all' && (!known(r[2], from, side) || !known(r[2], t, side))) return;
      out.hits.push({
        key: k,
        actor: r[2],
        at: from,
        target: r[3],
        point: r.slice(5, 7),
        phase: (t - from) / (end - from)
      });
    }
    return {
      on: {
        hits: onHits
      },
      paint: {
        hits: paintHits
      }
    };
  }
  return {
    open
  };
});
