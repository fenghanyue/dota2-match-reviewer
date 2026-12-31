// Refresh score and time, map layers, then only the visible hero panel.
function createRenderer(record, match, cursor, selection, timeline, bookmarks, map, card, roster) {
  function runRender() {
    const row = record.frames[cursor.index][2] ?? [],
      [rad, dire] = match.score(cursor.time);
    timeline.renderTime();
    setText('#rs', rad ?? '—');
    setText('#ds', dire ?? '—');
    bookmarks.syncBookmark();
    map.renderMap();
    $('#roster').hidden = selection.detail;
    $('#card').hidden = !selection.detail;
    if (selection.detail) card.renderCard(row[selection.who]);
    else roster.renderRoster(row);
  }
  function render() {
    if (!ReplayProfile.enabled) return runRender();
    const token = ReplayProfile.enter('view.page');
    try {
      return runRender();
    } finally {
      ReplayProfile.leave(token);
    }
  }
  return {render};
}
