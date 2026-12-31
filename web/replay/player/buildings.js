// Fixed tower locations, public death announcements and sightings in each perspective.
function towerLayer(record, cursor, selection, camera) {
  let towers = [];
  // Tower locations are public and fixed. Raw health is only used to match
  // unnamed entities to a public destruction announcement, never as an enemy
  // team's source of hidden health or unannounced deaths.
  function packTowers(spec, frames, events) {
    const sites = new Map();
    function add(id, x, y, team, key, at) {
      if (!Number.isInteger(id) || !valid(x) || !valid(y) || (team !== 2 && team !== 3) || sites.has(id)) return;
      sites.set(id, {
        id,
        x,
        y,
        team,
        key,
        at,
        liveTick: null,
        fallTick: null,
        publicDeath: Infinity,
        seenDeath: {rad: Infinity, dire: Infinity}
      });
    }
    for (const row of Array.isArray(spec) ? spec : [])
      if (Array.isArray(row)) add(row[0], row[1], row[2], row[3], row[4] ?? null, frames[0]?.[1] ?? 0);
    for (const [tick, at, , rows] of frames) {
      for (const row of Array.isArray(rows) ? rows : []) {
        if (!Array.isArray(row)) continue;
        const [id, x, y, team, hp, , mask] = row;
        add(id, x, y, team, null, at);
        const site = sites.get(id);
        if (!site || site.team !== team) continue;
        if (hp > 0 && site.fallTick === null) site.liveTick = tick;
        if (hp !== 0) continue;
        if (site.liveTick !== null && site.fallTick === null) site.fallTick = tick;
        // Older or partial imports can also confirm a dead tower in team vision.
        if ((mask & 5) === 5) site.seenDeath.rad = Math.min(at, site.seenDeath.rad);
        if ((mask & 10) === 10) site.seenDeath.dire = Math.min(at, site.seenDeath.dire);
      }
    }
    const claims = new Map();
    for (const [tick, at, type, , target] of events) {
      if (type !== 'tower' && type !== 'tower_death') continue;
      if (!valid(at) || !valid(tick) || typeof target !== 'string') continue;
      const name = target.match(/^npc_dota_(goodguys|badguys)_tower[1-4](?:_(?:top|mid|bot))?$/);
      if (!name) continue;
      const team = name[1] === 'goodguys' ? 2 : 3;
      const known = [...sites.values()].filter(s => s.team === team && s.key === target);
      const candidates = known.length ? known : [...sites.values()].filter(s => s.team === team && !s.key);
      // If two towers share a name (the tier-4 pair) or the export has no
      // names, require a unique positive-to-zero transition close to the event.
      // The default export samples every 15 ticks plus visibility transitions.
      const matches =
        known.length === 1
          ? known
          : candidates.filter(
              s => s.fallTick !== null && s.liveTick < tick && s.fallTick >= tick && s.fallTick - tick <= 15
            );
      if (matches.length === 1) {
        const s = matches[0],
          a = claims.get(s.id) ?? [];
        a.push(at);
        claims.set(s.id, a);
      }
    }
    for (const [id, a] of claims) if (new Set(a).size === 1) sites.get(id).publicDeath = a[0];
    return [...sites.values()];
  }
  function tower(site, rows) {
    const {id, x, y, team, at, publicDeath, seenDeath} = site;
    if (cursor.time < at || cursor.time >= publicDeath) return '';
    const ours = selection.side === 'all' || teamside(team) === selection.side;
    // A matched announcement decides the shared boundary, even when sampled
    // entity health lags it. Otherwise only use health in full/own view.
    if (!Number.isFinite(publicDeath)) {
      if (ours && rows.get(id)?.[4] === 0) return '';
      if (!ours && cursor.time >= seenDeath[selection.side]) return '';
    }
    let [px, py] = camera.project(x, y);
    if (px < 0 || px > 100 || py < 0 || py > 100) return '';
    return (
      '<span class="tower" data-tower="' +
      id +
      '" title="' +
      (team === 2 ? '天辉塔' : '夜魇塔') +
      '" style="left:' +
      px +
      '%;top:' +
      py +
      '%;--tower:' +
      (team === 2 ? 'var(--rad)' : 'var(--dire)') +
      '"></span>'
    );
  }
  function prepare() {
    if (!ReplayProfile.enabled) return indexBuildings();
    return ReplayProfile.measure('player.buildings', record.frames.length + record.events.length, indexBuildings);
  }
  function indexBuildings() {
    towers = packTowers(record.data.towers, record.frames, record.events);
  }
  function draw(frame) {
    if (!ReplayProfile.enabled) return renderBuildings(frame);
    return ReplayProfile.measure('view.buildings', towers.length, renderBuildings, frame);
  }
  function renderBuildings(frame) {
    const towerRows = new Map((frame[3] ?? []).filter(Array.isArray).map(r => [r[0], r]));
    return towers.map(t => tower(t, towerRows)).join('');
  }
  return {
    get towers() {
      return towers;
    },
    prepare,
    draw,
    packTowers,
    tower
  };
}
