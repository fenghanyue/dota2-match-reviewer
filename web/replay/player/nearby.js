// Recheck the event against the current time and side before every jump.
function createNearby(record, match, selection, cursor, world, markers) {
  const {key, name, item, spell, img, fmt, esc} = Replay;
  let nearbyRows = [],
    feed = [];
  function prepare() {
    if (!ReplayProfile.enabled) return indexFeed();
    return ReplayProfile.measure('player.nearby', record.events.length, indexFeed);
  }
  function indexFeed() {
    feed = record.events.filter(
      e =>
        e[1] >= 0 &&
        (e[2] === 'death' || e[2] === 'tower_death' || e[2] === 'tower' || e[2] === 'ability' || e[2] === 'item') &&
        (match.slots.has(key(e[3])) || match.slots.has(key(e[4])) || e[2].startsWith('tower'))
    );
  }
  function clear() {
    nearbyRows = [];
  }
  function publicEvent(e) {
    const view = review.eventView(e);
    return view && !view.private;
  }
  function visibleNearby(e) {
    if (Math.abs(e[1] - cursor.time) > 12) return false;
    if (world.model?.enhanced && selection.side !== 'all' && (e[2] === 'ability' || e[2] === 'item')) {
      const j = match.heroIndex(e[3]);
      if (j < 0 || !world.model.known(j, Math.round(e[1] * 1000), selection.side)) return false;
    }
    const side = selection.side === 'rad' ? 1 : 2;
    return selection.side === 'all' || publicEvent(e) || !!(e[10] & (side << 2) && e[10] & side);
  }
  function eventTitle(e) {
    if (e.objective)
      return (
        (e.actor >= 0 ? name(record.data.heroNames[e.actor]) + ' ' : e.team === 2 ? '天辉' : e.team === 3 ? '夜魇' : '') +
        e.caption
      );
    const title = review.eventView(e)?.nearbyTitle;
    if (title) return title(e, record.data.heroNames, match.heroIndex);
    const j = e.credit >= 0 ? e.credit : match.heroIndex(e[3]),
      actor = j >= 0 ? name(record.data.heroNames[j]) : name(e[3]);
    return actor + ' · ' + (e[2] === 'item' ? item(e[5]) : spell(e[5]));
  }
  function nearby(stop) {
    if (!ReplayProfile.enabled) return renderNearby(stop);
    return ReplayProfile.measure('view.nearby', markers.highlights.length + feed.length, renderNearby, stop);
  }
  function renderNearby(stop) {
    stop();
    // Combine public deaths, objectives and buybacks with only
    // casts confirmed visible to the currently selected side.
    nearbyRows = markers.highlights
      .filter(visibleNearby)
      .concat(feed.filter(e => (e[2] === 'ability' || e[2] === 'item') && visibleNearby(e)))
      .sort((a, b) => a[1] - b[1]);
    const rows = nearbyRows
      .map((e, i) => {
        const h = match.heroIndex(e[3]),
          kind = e[2] === 'item' ? 'item' : e[2] === 'ability' ? 'spell' : null;
        const art = review.eventView(e)?.nearbyArt?.() ?? (kind ? img(kind, e[5], 'evIcon') : img('hero', e[4], 'evIcon'));
        const active = e.objective
          ? e.actor === selection.who
          : (e.credit >= 0 ? e.credit : h) === selection.who || match.heroIndex(e[4]) === selection.who;
        return (
          '<button class="nearEvt group ' +
          (active ? 'involved' : '') +
          '" data-a="event:' +
          i +
          '"><time>' +
          fmt(e[1]) +
          '</time>' +
          art +
          '<span class="fill">' +
          esc(eventTitle(e)) +
          '</span>' +
          icon('next') +
          '</button>'
        );
      })
      .join('');
    review.show(
      '附近事件 · ' + fmt(cursor.time),
      '<div class="between"><small>前后 12 秒 · ' +
        sideName[selection.side] +
        '视角</small><button class="gold" data-a="goEvents">全场事件</button></div>' +
        '<div class="nearList">' +
        (rows || '<p class="empty">这段时间没有可见事件</p>') +
        '</div>'
    );
    const middle = nearbyRows.findIndex(e => e[1] >= cursor.time);
    if (nearbyRows.length > 7) {
      const selected = middle < 0 ? nearbyRows.length - 1 : middle;
      const row = $('#sheet [data-a="event:' + selected + '"]');
      const list = $('#sheet .nearList');
      if (row && list) list.scrollTop = Math.max(0, row.offsetTop - list.clientHeight / 2);
    }
  }
  function pick(i) {
    const e = nearbyRows[i];
    if (!e || !visibleNearby(e)) return;
    if (publicEvent(e)) markers.open(e);
    return e;
  }
  return {
    get feed() {
      return feed;
    },
    get nearbyRows() {
      return nearbyRows;
    },
    prepare,
    clear,
    visibleNearby,
    eventTitle,
    nearby,
    pick
  };
}
