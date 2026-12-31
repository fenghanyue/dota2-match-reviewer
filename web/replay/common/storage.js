function reviewStorage() {
  function read(key, fallback = null) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      throw Error('本机存储空间不足，无法保存');
    }
  }
  // Keep the existing import keys. A user's own copy may have the same match
  // ID as the removed demo, whose local history used a separate namespace.
  const idOf = d => (Replay.source === 'data' && Array.isArray(d.frames) ? 'review.data.' : 'review.import.') + d.id + '.';
  const lastMode = d => (read(idOf(d) + 'mode') === 'report' ? 'report' : 'replay');
  function rememberMode(d, mode) {
    try {
      write(idOf(d) + 'mode', mode);
    } catch {} // Navigation also works when storage is full.
  }
  function forget(d) {
    for (const k of ['self', 'position', 'clips', 'mode']) localStorage.removeItem(idOf(d) + k);
    try {
      sessionStorage.removeItem('report:import:' + d.id);
    } catch {}
  }
  return {read, write, idOf, lastMode, rememberMode, forget};
}
