function readLibrary() {
  let matches = [],
    bookmarks = [],
    error = '',
    total = 0;
  try {
    if (D?.replayLibrary) {
      const lib = JSON.parse(D.replayLibrary());
      if (lib.error || !Array.isArray(lib.matches)) throw Error('library');
      total = lib.totalBytes;
      matches = lib.matches.filter(m => R.validMatchId(m.id) && Array.isArray(m.heroNames)).map(describe);
      if (lib.matches.length && !matches.length) error = '录像信息不完整，请重新读取。';
    }
  } catch {
    error = '读取录像库失败，请重试。';
  }
  bookmarks = matches.flatMap(m => Review.clips(m).map(c => ({m, c}))).sort((a, b) => b.c.updatedAt - a.c.updatedAt);
  return {matches, bookmarks, error, total};
}
