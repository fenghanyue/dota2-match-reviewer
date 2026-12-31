// The same published status list feeds the battle index and the current hero card.
function statusPanel(record, match, selection, cursor, world) {
  let panelState,
    statuses = [],
    invocations = null;
  function prepare() {
    panelState = ReplayPanels.compileStatuses(record.data, record.frames, record.events, match.slots);
    statuses = panelState.statuses;
    invocations = panelState.invocations;
  }
  function statusIcons(j) {
    return ReplayPanels.renderStatuses(
      j,
      selection.side,
      cursor.time,
      teamside(match.teamOf(j)),
      world.model,
      statuses,
      invocations,
      panelState,
      world.prettyTime
    );
  }
  function invokedSkills(j, rows, tick, time, own) {
    return panelState?.hero(j)?.invokedSkills?.(invocations, j, rows, tick, time, own) ?? rows;
  }
  function hero(index) {
    return panelState?.hero(index);
  }
  function info(index, meta) {
    return hero(index)?.sheet?.(meta, world.prettyTime);
  }
  return {
    get state() {
      return panelState;
    },
    get statuses() {
      return statuses;
    },
    get invocations() {
      return invocations;
    },
    prepare,
    statusIcons,
    invokedSkills,
    hero,
    info
  };
}
