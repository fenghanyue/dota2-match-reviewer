register(
  'events_replicas',
  {
    replicaKey: 'phantom_lancer_juxtapose'
  },
  () => {
    function open({cfg, replicaKey, data, p, allowedKey, facts}) {
      function replica(r, from, value, out, t, side) {
        const key = cfg(r[7]),
          model = r[2],
          owner = r[3];
        const skill = key || replicaKey(data.heroNames[owner]) || replicaKey('events_replicas');
        if (!p.layers.areas || !allowedKey(skill)) return;
        const meta = facts.replicaTag?.(r, from, t);
        out.replicas.push({
          ...value,
          model,
          owner,
          handle: r[5],
          serial: r[6],
          key,
          variant: r[9],
          from,
          ...(meta
            ? {
                meta
              }
            : {})
        });
      }
      return {
        replica
      };
    }
    const bearer = c => (c[22] >= 0 && c[22] === c[24] ? '分身' : '');
    return {
      open,
      bearer
    };
  }
);
