async function startLibrary() {
  const filters = librarySearch(),
    screen = libraryScreen(filters),
    {refresh, render} = screen;
  const {action} = libraryActions(filters, screen);
  filters.restore();
  drawLibraryPage();
  $('search').value = filters.query;
  $('search').addEventListener('input', e => {
    filters.search(e.target.value);
    render();
    topOfList();
  });
  $('search').addEventListener('keydown', e => {
    if (e.key === 'Enter') e.target.blur();
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a)
      try {
        action(a);
      } catch (err) {
        toast(err.message || '操作失败，请重试');
      }
  });
  Review.onBack(() => filters.back(action));
  window.addEventListener('pagehide', filters.remember);
  window.addEventListener('pageshow', e => {
    if (e.persisted) refresh();
  });
  await R.loadCatalog();
  refresh();
  $('lib').scrollTop = filters.initialScroll;
}

function launchLibrary() {
  startLibrary().catch(() => {
    $('records').textContent = '录像库读取失败，请重新打开。';
  });
}
