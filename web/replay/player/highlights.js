// A selected report event survives scrubbing. Enemy gear timestamps stay private when switching sides.
function createHighlights(record, match, selection) {
  const {fmt} = Replay;
  let highlights = [],
    playlist = [],
    anchor = null,
    filter = 'all',
    focus = -1,
    opponent = -1,
    windowAt = null;
  // The selected event is independent of the playhead. A nearby kill must
  // never silently replace it while scrubbing or switching sides.
  function restoreContext(state) {
    if (!ReplayProfile.enabled) return restoreSelection(state);
    return ReplayProfile.measure('player.highlights', record.events.length, restoreSelection, state);
  }
  function restoreSelection(state) {
    const hasHero = h => Number.isInteger(h) && h >= 0 && h < record.data.heroNames.length;
    selection.restore(state, hasHero);
    filter = state.filter || 'all';
    focus = hasHero(state.focus) ? state.focus : -1;
    opponent = hasHero(state.opponent) ? state.opponent : -1;
    windowAt = valid(state.windowAt) ? state.windowAt : null;
    highlights = review.filterEvents(record.data, {filter: 'all', focus: -1, windowAt: null});
    playlist = review.filterEvents(record.data, {filter, focus, opponent, windowAt});
    const match = e => (state.eventId ? e.eventId === state.eventId : valid(state.tick) && e[0] === state.tick);
    anchor = playlist.find(match) ?? null;
    if (!anchor && highlights.some(match)) {
      filter = 'all';
      focus = opponent = -1;
      windowAt = null;
      playlist = highlights;
      anchor = playlist.find(match);
    }
  }
  // The report has full information. Preserve its gear selection across
  // view changes without revealing enemy inventory timestamps in a side view.
  const allowedAnchor = e =>
    e && (!review.eventView(e)?.private || selection.side === 'all' || teamside(match.teamOf(e.target)) === selection.side);
  const visiblePlaylist = () =>
    review?.filterInfo(filter).private && selection.side !== 'all' ? playlist.filter(allowedAnchor) : playlist;
  function syncAnchor() {
    if (!ReplayProfile.enabled) return renderAnchor();
    return ReplayProfile.measure('view.anchor', playlist.length, renderAnchor);
  }
  function renderAnchor() {
    const list = visiblePlaylist(),
      index = list.indexOf(anchor);
    let text = '附近事件';
    if (index >= 0) {
      const death = focus >= 0 && anchor.target === focus;
      const title =
        review.eventView(anchor)?.replayTitle ??
        (death ? '重看阵亡' : review.filterInfo(filter).credit ? '重看击杀' : '重看这波');
      text = title + '<time>' + fmt(anchor[1]) + '</time>';
    }
    $('#jump').hidden = index < 0;
    $('#skip').hidden = index < 0;
    setMarkup('#jump', icon(index >= 0 ? 'history' : 'list') + text);
    setMarkup(
      '#skip',
      index < 0
        ? ''
        : '<button data-a="jump:-1" aria-label="上一条事件" ' +
            (index === 0 ? 'disabled' : '') +
            '>' +
            icon('back') +
            '</button><span class="num">' +
            (index + 1) +
            '/' +
            list.length +
            '</span><button data-a="jump:1" aria-label="下一条事件" ' +
            (index + 1 === list.length ? 'disabled' : '') +
            '>' +
            icon('next') +
            '</button>'
    );
  }
  function clear() {
    anchor = null;
    filter = 'all';
    focus = opponent = -1;
    windowAt = null;
    playlist = highlights;
  }
  function open(e) {
    const inList = playlist.find(item => item.eventId === e.eventId);
    if (!inList) {
      playlist = highlights;
      focus = opponent = -1;
      filter = 'all';
      windowAt = null;
    }
    anchor = inList || e;
    syncAnchor();
  }
  function replace(rows) {
    highlights = rows;
  }
  function advance(step) {
    const list = visiblePlaylist(),
      index = list.indexOf(anchor),
      target = list[index + step];
    if (index < 0 || !target) return null;
    anchor = target;
    // Rewatch keeps even a manually selected hero. Moving to a different
    // event follows the list's focus, or the participant in an open list.
    if (step !== 0) {
      const participant = review.filterInfo(filter).credit
        ? target.credit
        : target.target >= 0
          ? target.target
          : target.actor;
      selection.setHero(focus >= 0 ? focus : participant >= 0 ? participant : selection.who);
    }
    return target;
  }
  return {
    get anchor() {
      return anchor;
    },
    get highlights() {
      return highlights;
    },
    get playlist() {
      return playlist;
    },
    get filter() {
      return filter;
    },
    get focus() {
      return focus;
    },
    get opponent() {
      return opponent;
    },
    get windowAt() {
      return windowAt;
    },
    restoreContext,
    syncAnchor,
    allowedAnchor,
    visiblePlaylist,
    clear,
    open,
    replace,
    advance
  };
}
