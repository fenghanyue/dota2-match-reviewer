function clip({m, c}, i) {
  return `<article class="panel group clip">
   <button class="group fill" data-a="clip:${i}">${c.detail ? face(m, c.h, 'thumb') : '<span class="thumb boardThumb">' + I('board') + '</span>'}
    <span class="fill"><b>${esc(c.title)}</b><small>${Review.viewLabel(c.v)} · ${c.detail ? hero(m, c.h) : '全局局势'}</small><small>#${m.id}</small></span>
    <span class="group gold num">${I('play')}${fmt(c.t)}</span></button>
   ${ico('more', 'clipmenu:' + i, '片段操作')}</article>`;
}
function openClip(bookmarks, k) {
  return show(
    '收藏片段',
    row(
      'play',
      '回看 ' + fmt(bookmarks[k].c.t),
      Review.viewLabel(bookmarks[k].c.v) + ' · ' + esc(bookmarks[k].c.title),
      'clip:' + k
    ) +
      row('report', '赛后战报', '比赛 #' + bookmarks[k].m.id, 'report:' + bookmarks[k].m.id) +
      row('trash', '取消收藏', '', 'remove:' + k, 'dire')
  );
}
