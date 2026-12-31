// The same published status list feeds the battle index and the current hero card.
function statusPanel(record, match, selection, cursor, world) {
  let panelState,
    statuses = [];
  function prepare() {
    panelState = ReplayPanels.compileStatuses(record.data, record.frames, record.events, match.slots);
    statuses = panelState.statuses;
  }
  function statusIcons(j) {
    return ReplayPanels.renderStatuses(
      j,
      selection.side,
      cursor.time,
      teamside(match.teamOf(j)),
      world.model,
      statuses,
      panelState,
      world.prettyTime
    );
  }
  function projectSkills(j, rows, tick, time, own) {
    return panelState?.projectSkills(j, rows, tick, time, own) ?? rows;
  }
  function hero(index) {
    return panelState?.hero(index);
  }
  function info(index, meta) {
    return hero(index)?.sheet?.(meta, world.prettyTime);
  }
  return {
    get statuses() {
      return statuses;
    },
    get supplement() {
      return panelState?.supplement;
    },
    legacy(key) {
      return panelState?.legacy(key);
    },
    prepare,
    statusIcons,
    projectSkills,
    hero,
    info
  };
}
