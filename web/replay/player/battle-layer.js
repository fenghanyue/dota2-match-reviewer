// The optional scene index and canvas can be absent in legacy players and panel-only tests.
function battleLayer(cursor, selection) {
  const {fmt} = Replay;
  let battle = null,
    mapUI = null;
  const prettyTime = t =>
    (t < 0 ? '−' : '') +
    fmt(Math.abs(t)) +
    '.' +
    String(Math.floor(Math.abs(t) * 1000 + 1e-6) % 1000)
      .padStart(3, '0')
      .slice(0, battle?.enhanced ? 3 : 1);
  function connect(data, statuses, highlights, towers, invocations, renderMap) {
    if (typeof BattleIndex !== 'undefined') {
      battle = BattleIndex.create(data, statuses, highlights, towers, invocations?.byCast);
      if (typeof BattleView !== 'undefined')
        mapUI = BattleView.mount(battle, data, review, renderMap, () => [cursor.time, selection.side]);
    }
  }
  function setModel(model) {
    battle = model;
  }
  function setMap(map) {
    mapUI = map;
  }
  return {
    get model() {
      return battle;
    },
    get map() {
      return mapUI;
    },
    connect,
    prettyTime,
    setModel,
    setMap
  };
}
