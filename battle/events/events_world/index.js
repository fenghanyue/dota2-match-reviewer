register('events_world', {
  globalLabels: [
    [0, 'death', '阵亡', 2, 'id'],
    [2, 'tower', '掉塔', 6, 'name'],
    [3, 'barracks', '掉兵营', 6, 'name'],
    [4, 'roshan', '击杀肉山', 6, 'name'],
    [6, 'buyback', '买活', 6, 'name']
  ]
}, () => {
  const lost = new RegExp('被摧毁$');
  function open({globalNames, millis, where, data, towers, index, allowed, p}) {
    function onPublicEvents(e) {
      const g = e[2];
      if (!Object.hasOwn(globalNames, g)) return;
      const at = millis(e[1]),
        h = e.target;
      const ref = where.get(
        e[0] +
          ':' +
          g +
          ':' +
          (g === 'death'
            ? h
            : g === 'roshan'
              ? 'npc_dota_roshan'
              : g === 'barracks'
                ? data.objectives?.find(o => o[0] === e[0] && o[2] === 'barracks' && e.eventId?.endsWith(o[4]))?.[4]
                : e[4])
      );
      let point = ref?.[3] > 0 && ref?.[4] > 0 ? [ref[3], ref[4]] : null;
      if (!point && g === 'tower') {
        const matching = towers.filter(s => s.publicDeath === e[1]);
        if (matching.length === 1) point = [matching[0].x, matching[0].y];
      }
      const title = g === 'barracks' ? e.caption.replace(lost, '') : globalNames[g];
      index.add('global', e, at, at + 2100, {
        g,
        h,
        title,
        point,
        eventId: e.eventId
      });
    }
    function paintGlobal(ev, frame) {
      const {from, extra} = ev;
      const {out} = frame;
      if (allowed(p, 'global', extra.g))
        out.globals.push({
          ...extra,
          at: from
        });
    }
    return {
      on: {
        publicEvents: onPublicEvents
      },
      paint: {
        global: paintGlobal
      }
    };
  }
  return {
    open
  };
});
