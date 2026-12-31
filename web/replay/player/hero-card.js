// Keep each panel scroll position while stepping through the same hero.
function createCard(record, selection, cursor, observations, life, iconsView, panel) {
  const {img, esc, name, cooldownSlots, neutralIcons} = Replay;
  function details(row) {
    const h = record.data.heroNames[selection.who];
    const {shown, missing, own, hist, cooldowns, signal, agh} = observations.observedHero(selection.who, row);
    const dead = life.respawnLabel(selection.who, row);
    let body = `<div class="herohead"><div class="group identity">
   <span class="facebox">${img('hero', h)}${iconsView.lamp(signal)}</span>
   <strong>${esc(name(h))}</strong>${shown ? '<span class="lvl num">Lv.' + integer(shown[6]) + '</span>' : ''}</div>
   <button class="group" id="all" data-a="global">${icon('board')}全局局势</button></div>`;
    if (missing || !shown) body += '<p class="lastKnown">' + hist + (dead ? ' · ' + dead : '') + '</p>';
    else body += iconsView.meters(shown[2], shown[3], shown[4], shown[5], dead);
    if (!shown) return body;
    const equip = (items, offset) =>
      Array.isArray(items)
        ? items.map((k, i) => (k && cooldowns.has(i + offset) ? [k, null, cooldowns.get(i + offset)] : k))
        : null;
    const items = Array.isArray(shown[8]) ? shown[8] : null;
    const skills = panel.projectSkills(selection.who, shown[9], record.frames[cursor.index][0], cursor.time, own);
    body +=
      '<div class="slotrow skills">' +
      (missing
        ? '<small>此视角下看不到实时技能和状态</small>'
        : '<small>技能</small>' + (iconsView.icons(cooldownSlots(skills), 'spell', own) || '<small>暂无</small>')) +
      '</div>';
    body +=
      '<div class="slotrow gear"><small>装备</small>' +
      iconsView.icons(equip(items?.slice(0, 6), 0), 'item', own) +
      '</div>';
    // Even when visible, an enemy's backpack and cooldowns remain private.
    const bag = own && items && items.length > 6 ? equip(items.slice(6, 9), 6) : null;
    body += '<div class="slotrow other">';
    if (bag) body += '<div class="backpack-gear"><div class="lbl">背包</div>' + iconsView.icons(bag, 'item') + '</div>';
    body += neutralIcons(shown[19], true, [cooldowns.get(16), cooldowns.get(17)]) + agh + '</div>';
    if (!missing) body += panel.statusIcons(selection.who) || '<div class="effects"></div>';
    return body;
  }
  function runRenderCard(row) {
    // Restore the scroll position while stepping through this hero's replay.
    // When following another hero, always start at their main inventory.
    const card = $('#card'),
      same = card.hero === selection.who && card.view === selection.side;
    const paths = ['#card .effects', '#card .gear', '#card .skills', '#card .other'];
    const offsets = same ? paths.map(path => $(path)?.scrollLeft) : [];
    setMarkup('#card', details(row));
    card.hero = selection.who;
    card.view = selection.side;
    if (!same) card.scrollTop = 0;
    offsets.forEach((x, i) => {
      if (x && $(paths[i])) $(paths[i]).scrollLeft = x;
    });
  }
  function renderCard(row) {
    if (!ReplayProfile.enabled) return runRenderCard(row);
    const token = ReplayProfile.enter('view.card');
    try {
      return runRenderCard(row);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  return {details, renderCard};
}
