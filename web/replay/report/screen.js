function reportScreen(data, scoreBar, overview, profiles, chart, feed, breakdown, clips) {
  const state = {tab: 0, board: 0, metric: 0, sort: false};
  function paint(tab = state.tab, scroll = 0, saved = null) {
    state.tab = tab;
    const head = tab === 3 ? feed.eventHeader() : '';
    let body;
    if (tab === 0) body = overview(clips.rows);
    if (tab === 1) body = profiles.board(state);
    if (tab === 2) body = chart.content();
    if (tab === 3) body = feed.eventContents();
    if (tab === 4) body = '<div id="breakdown">' + breakdown.render() + '</div>';
    page.innerHTML = `<header class="reportHead"><div class="top">${ico('back', 'home', '返回录像库')}
      <nav class="modes" aria-label="比赛 #${esc(data.id)}">
        <button data-mode="replay" data-a="replay">录像</button>
        <button data-mode="report" aria-current="page">战报</button>
      </nav>${ico('more', 'manage', '比赛选项')}</div>
      ${scoreBar(tab)}</header>
    <nav class="tabs" aria-label="战报">${[0, 1, 2, 4, 3].map(i => `<button data-a="tab:${i}" aria-current="${tab === i ? 'page' : 'false'}" class="${tab === i ? 'on' : ''}">${tabs[i]}</button>`).join('')}</nav>
    ${head}<div class="reportBody scroll">${body}</div>`;
    if (tab === 2) chart.bind(saved);
    if (tab === 1 && state.board === 4) profiles.bindSkills($('.reportBody'), saved?.skillPosition);
    $('.reportBody').scrollTop = scroll;
  }
  function render(tab, scroll, saved) {
    return timeReport('page', paint, tab, scroll, saved);
  }
  function restore(saved) {
    if (validIndex(saved.tab, tabs.length)) state.tab = saved.tab;
    if (validIndex(saved.board, ReportPlayers.metrics.length)) state.board = saved.board;
    if (validIndex(saved.metric, ReportPlayers.metrics[state.board].length)) state.metric = saved.metric;
    state.sort = saved.sort === true;
  }
  const snapshot = () => ({...state});
  function openBoard(n) {
    state.board = n;
    state.metric = 0;
    render(1);
  }
  function chooseMetric(n) {
    state.metric = n;
    render(1);
  }
  function sortStats() {
    state.sort = !state.sort;
    render(1);
  }
  return {
    render,
    restore,
    snapshot,
    get tab() {
      return state.tab;
    },
    openBoard,
    chooseMetric,
    sortStats
  };
}
