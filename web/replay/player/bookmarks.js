// Read, name, and toggle clips at the current playhead and perspective.
function createBookmarks(record, selection, cursor, world) {
  const {esc, name, img, fmt} = Replay;
  let clips = [];
  function load() {
    clips = review.clips(record.data);
  }
  const bookmarked = () =>
    clips.some(c => review.sameClip(c, {h: selection.who, v: selection.side, t: cursor.time, detail: selection.detail}));
  function syncBookmark() {
    const saved = bookmarked();
    const b = $('#bookmark');
    b.classList.toggle('gold', saved);
    b.setAttribute?.('aria-pressed', saved);
    b.setAttribute?.('aria-label', saved ? '取消收藏' : '收藏当前片段');
    setMarkup('#bookmark', icon('bookmark', saved));
  }
  function bookmark(stop) {
    stop();
    if (bookmarked()) {
      toggleClip('');
      return;
    }
    const hero = esc(name(record.data.heroNames[selection.who]));
    const title = selection.detail ? hero : '全局局势';
    review.show(
      '收藏当前片段',
      '<div class="sheetplayer">' +
        (selection.detail ? img('hero', record.data.heroNames[selection.who], 'face') : '') +
        '<div><strong>' +
        title +
        '</strong><small>' +
        sideName[selection.side] +
        '视角 · ' +
        world.prettyTime(cursor.time) +
        '</small></div></div>' +
        '<input class="field" id="clipName" maxlength="25" value="' +
        title +
        ' · ' +
        fmt(cursor.time) +
        '" aria-label="片段标题">' +
        review.btn('保存到录像库', 'saveClip', 'bookmark', 'primary wide')
    );
  }
  function toggleClip(title) {
    try {
      const saved = review.toggleClip(record.data, {
        t: cursor.time,
        h: selection.who,
        v: selection.side,
        detail: selection.detail,
        title:
          title || (selection.detail ? name(record.data.heroNames[selection.who]) : '全局局势') + ' · ' + fmt(cursor.time)
      });
      clips = review.clips(record.data);
      syncBookmark();
      review.closeSheet();
      review.toast(saved ? '已收藏，可在录像库查看' : '已取消收藏');
    } catch (err) {
      review.toast(err.message || '收藏保存失败');
    }
  }
  return {
    get clips() {
      return clips;
    },
    load,
    syncBookmark,
    bookmark,
    toggleClip,
    bookmarked
  };
}
