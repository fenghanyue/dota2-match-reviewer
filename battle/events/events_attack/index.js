register('events_attack', {}, ({finite}) => {
  // Ordinary, unkeyed attacks use a sampled path. Named abilities consume
  // their own flight rows, including reflected and linear projectiles.
  function open({index, cfg, p, decode, sample}) {
    const tracks = new WeakMap();
    function flights(row) {
      if (row[5] === 0) index.add('flights', row, row[0], row[1]);
    }
    function draw({row, from}, {out, t, side}) {
      if (side !== 'all' || !p.layers.flights || !p.layers.attacks) return;
      if (!tracks.has(row)) tracks.set(row, decode(row[13]));
      const track = tracks.get(row);
      const head = sample(track, t);
      const tail = sample(track, Math.max(from, t - 95));
      if (!head || !tail || !head.every(finite) || !tail.every(finite)) return;
      out.flights.push({
        key: cfg(row[2]),
        actor: row[3],
        target: row[4],
        attack: true,
        head,
        tail,
        cone: undefined,
        cast: row[6],
        handle: row[9],
        from,
        targetHandle: row[4] < 0 ? row[8] : 0
      });
    }
    return {on: {flights}, paint: {flights: draw}};
  }
  return {open};
});
