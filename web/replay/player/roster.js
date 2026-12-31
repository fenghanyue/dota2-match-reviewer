// The ten summary cards consume only permitted observations and public timers.
function createRoster(record, match, selection, observations, life, iconsView, panel) {
  const {fmt, img, emptyArt, name, esc} = Replay;
  function vitals({shown, missing, at}) {
    if (missing || !shown) return '<span class="unknownbar">' + (shown ? fmt(at) : '未知') + '</span>';
    const bar = (v, max) =>
      '<span><i style="width:' + (valid(v) && max > 0 ? clamp((v / max) * 100, 0, 100) : 0) + '%"></i></span>';
    return '<span class="vitals">' + bar(shown[2], shown[3]) + bar(shown[4], shown[5]) + '</span>';
  }
  function rosterUnit(j, row, dead = life.respawnLabel(j, row, true)) {
    const h = record.data.heroNames[j],
      state = observations.observedHero(j, row);
    const {shown, missing, hist, cooldowns, signal, agh} = state;
    const level = integer(shown?.[6]);
    const items = Array.isArray(shown?.[8]) ? shown[8] : null;
    const kit = Array.from({length: 6}, (_, i) => {
      const k = items?.[i],
        cd = k && cooldowns.get(i);
      const art = k ? img('item', k) : items ? '' : emptyArt('item', '', true);
      return `<span class="piece${cd ? ' cooling' : ''}">${art}${cd ? '<em>' + Math.ceil(cd) + '</em>' : ''}</span>`;
    }).join('');
    const label = [name(h), level + ' 级', missing ? hist : '', dead ? life.respawnLabel(j, row) : '']
      .filter(Boolean)
      .join(' · ');
    return `<button class="unit${missing ? ' lastSeen' : ''}" data-pick="${j}" aria-label="${esc(label)}">
   <span class="heroBrief"><span class="portrait${panel.hero(j)?.portraitClass ?? ''}${dead ? ' dead' : ''}">${img('hero', h)}${dead ? '<em>' + dead + '</em>' : ''}<b>${level}</b>${iconsView.lamp(signal)}</span>
   ${vitals(state)}${agh}</span><span class="kit">${kit}</span></button>`;
  }
  function runRenderRoster(rows) {
    // The playhead advances faster than the sampled frames. Public respawn
    // timers can change between samples, but the rest of the board cannot.
    const board = $('#roster'),
      dead = record.data.heroNames.map((_, j) => life.respawnLabel(j, rows[j], true));
    const timers = dead.join(',');
    if (board.rows === rows && board.view === selection.side && board.timers === timers) return;
    board.rows = rows;
    board.view = selection.side;
    board.timers = timers;
    const teams = [[], []];
    record.data.heroNames.forEach((_, j) => teams[match.teamOf(j) === 2 ? 0 : 1].push(rosterUnit(j, rows[j], dead[j])));
    setMarkup(
      '#roster',
      teams
        .map((team, i) => `<section class="camp side${i}" aria-label="${i ? '夜魇' : '天辉'}">${team.join('')}</section>`)
        .join('')
    );
  }
  function renderRoster(rows) {
    if (!ReplayProfile.enabled) return runRenderRoster(rows);
    const token = ReplayProfile.enter('view.roster');
    try {
      return runRenderRoster(rows);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function invalidate() {
    $('#roster').rows = null;
  }
  return {rosterUnit, renderRoster, invalidate};
}
