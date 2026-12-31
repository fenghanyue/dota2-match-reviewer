function replayRoutes() {
  const routeParams = new URLSearchParams(location.search);
  // Desktop previews can serve a fixture under /data. Android has only the
  // user's library, even if WebView restores an old link to the removed demo.
  const pathSource = routeParams.get('source') === 'import' ? 'import' : globalThis.DotaAndroid ? 'library' : 'data';
  const matchId = routeParams.get('matchId');
  const validMatchId = id => typeof id === 'string' && /^[1-9][0-9]{0,18}$/.test(id);
  const importedQuery = id =>
    'source=import' + (id === null || id === undefined ? '' : '&matchId=' + encodeURIComponent(id));
  const reportUrl = id => (validMatchId(id) ? 'index.html?' + importedQuery(id) : 'library.html');
  const libraryReplayUrl = (id, t) => 'replay.html?t=' + encodeURIComponent(t) + '&' + importedQuery(id);
  const url = t => 'replay.html?t=' + encodeURIComponent(t) + (pathSource === 'import' ? '&' + importedQuery(matchId) : '');
  return {
    pathSource,
    source: pathSource,
    matchId,
    validMatchId,
    reportUrl,
    libraryReplayUrl,
    url,
    backUrl: pathSource === 'import' ? 'index.html?' + importedQuery(matchId) : 'index.html'
  };
}
