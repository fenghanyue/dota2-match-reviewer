function menu(m) {
  const k = m.id;
  let html = `<p class="footnote">${m.category} · ${result(m)} · ${fmt(m.duration)} · ${bytes(m.bytes)}</p>`;
  html += row('report', '赛后战报', '总览、计分板、图表、明细与事件', 'report:' + k);
  if (m.last)
    html += row(
      'history',
      '继续复盘',
      fmt(m.last.t) + ' · ' + (m.last.detail ? hero(m, m.last.h) : '全局局势'),
      'resume:' + k
    );
  html += row('start', '从头复盘', '00:00', 'start:' + k);
  html += row('target', '我玩的英雄', m.mine >= 0 ? hero(m, m.mine) : '手动标记这场比赛', 'identify:' + k);
  if (D?.canImportOriginalReplay?.() && D.startLibraryReparse) {
    html += row('folder', '用本地文件重新解析', '保留进度和收藏', 'reparse:' + k + ':local');
    if (D.downloadReplay) html += row('download', '重新下载并解析', '', 'reparse:' + k + ':download');
  }
  if (D?.deleteLibraryReplay) html += row('trash', '删除录像', '', 'delete:' + k, 'dire');
  show('比赛 #' + m.id, html);
}
function removeReplay(m, k) {
  return show(
    '删除比赛 #' + m.id,
    '<p class="footnote">同时删除这场比赛的复盘进度和收藏片段。手机里的原始录像会保留。</p>' +
      '<div class="grid2">' +
      btn('取消', 'close') +
      btn('确认删除', 'confirm:' + k, 'trash', 'dire') +
      '</div>'
  );
}
function confirmRemove(m, k, refresh) {
  if (!D.deleteLibraryReplay(k)) {
    toast('删除失败，录像仍保留');
    return;
  }
  Review.forget(m);
  closeSheet();
  refresh();
  toast('已删除');
  return;
}
