function drawRecords({matches, bookmarks, error, total}, {query, tab, sort, clipSort, filter}) {
  const empty = !matches.length,
    q = query.trim().toLowerCase().replace(/^#/, '');
  $('controls').hidden = $('addEntry').hidden = $('storage').hidden = empty;
  $('banner').hidden = empty || !!(q || filter || tab);
  if (empty) {
    $('records').innerHTML = error
      ? '<p class="empty" role="alert">' + error + btn('重新读取', 'retry', 'history', 'wide') + '</p>'
      : guide();
    return;
  }
  const {rows, saved} = listRows(matches, bookmarks, filter, q, sort, clipSort);
  $('clear').hidden = !query;
  const searchLabel = tab ? '搜索片段、比赛 ID、英雄或战队' : '搜索比赛 ID、英雄或战队';
  $('search').placeholder = searchLabel;
  $('search').setAttribute?.('aria-label', searchLabel);
  $('tabs').innerHTML =
    [
      ['比赛录像', rows.length],
      ['收藏片段', saved.length]
    ]
      .map(
        ([label, count], i) =>
          `<button data-a="tab:${i}" aria-pressed="${tab === i}">${label}<small>${count}</small></button>`
      )
      .join('') +
    `<button class="group sort" data-a="sort" aria-label="排序方式，当前${tab ? clipSorts[clipSort] : sorts[sort]}">${I('swap')}${tab ? clipSorts[clipSort] : sorts[sort]}</button>`;
  $('categories').innerHTML = filters
    .map((label, i) => `<button data-a="filter:${i}" aria-pressed="${filter === i}">${label}</button>`)
    .join('');
  let html = tab ? saved.map(o => clip(o, o.i)).join('') : rows.map(record).join('');
  if (!html) {
    const body =
      filter === 1 && !q && !tab && !matches.some(m => m.mine >= 0)
        ? '还没有识别到你的比赛。可设置 Steam ID，或在比赛菜单中选择「我玩的英雄」。' +
          btn('设置 Steam ID', 'settings', 'settings', 'wide')
        : q || filter
          ? '没有找到匹配的' + (tab ? '片段' : '录像') + btn('清除筛选', 'reset', '', 'wide')
          : '复盘时点收藏图标，保存当前时刻和观看视角。';
    html = '<p class="empty">' + body + '</p>';
  }
  $('records').innerHTML = html;
  $('storage').textContent = '本地录像 ' + matches.length + ' 场 · 占用 ' + bytes(total);
}
