function librarySearch() {
  let query = '',
    tab = 0,
    sort = 0,
    clipSort = 0,
    filter = 0,
    initialScroll = 0;
  function remember() {
    try {
      sessionStorage.setItem('review.library', JSON.stringify({query, tab, sort, clipSort, filter, y: $('lib').scrollTop}));
    } catch {}
  }
  function restore() {
    try {
      const s = JSON.parse(sessionStorage.getItem('review.library'));
      if (!s) return;
      query = String(s.query || '');
      tab = s.tab === 1 ? 1 : 0;
      sort = sorts[s.sort] ? s.sort : 0;
      clipSort = s.clipSort === 1 ? 1 : 0;
      filter = filters[s.filter] ? s.filter : 0;
      initialScroll = Number(s.y) || 0;
    } catch {}
  }
  function options() {
    show('排序方式', Review.seg(tab ? clipSorts : sorts, tab ? clipSort : sort, 'order'));
  }
  function clear() {
    query = '';
    tab = 0;
    filter = 0;
    initialScroll = 0;
    $('search').value = '';
    $('lib').scrollTop = 0;
  }
  function select(cmd, k) {
    switch (cmd) {
      case 'filter':
        filter = Number(k);
        break;
      case 'order':
        if (tab) clipSort = Number(k);
        else sort = Number(k);
        break;
      case 'tab':
        tab = Number(k);
        break;
      case 'reset':
        filter = 0; // continue with clearing the search
      case 'clear':
        query = '';
        $('search').value = '';
        break;
    }
  }
  function search(value) {
    query = value;
  }
  function back(action) {
    if (query || filter) {
      action('reset');
      return true;
    }
    if (tab) {
      action('tab:0');
      return true;
    }
    return false;
  }
  const snapshot = () => ({query, tab, sort, clipSort, filter});
  return {
    remember,
    restore,
    options,
    clear,
    select,
    back,
    snapshot,
    search,
    get query() {
      return query;
    },
    get initialScroll() {
      return initialScroll;
    }
  };
}
