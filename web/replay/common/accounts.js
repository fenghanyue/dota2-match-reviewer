function reviewAccounts({read, write, idOf}) {
  // Never convert a 17-digit SteamID to a JS Number. The two decimal chunks
  // below let older Android WebViews work without BigInt support.
  function account(value) {
    if (typeof value !== 'string') return null;
    const id = value.trim();
    let n;
    if (/^[1-9]\d{0,9}$/.test(id)) n = Number(id);
    else if (/^76561\d{12}$/.test(id)) n = (Number(id.slice(0, 8)) - 76561197) * 1e9 + Number(id.slice(8)) - 960265728;
    return n > 0 && n < 4294967295 ? String(n) : null;
  }
  const settingsKey = 'review.accounts';
  const accounts = () => read(settingsKey, []);
  function setAccounts(values) {
    const list = [...new Set(values.map(s => s.trim()).filter(Boolean))];
    if (list.some(s => !account(s))) throw Error('请输入有效的 17 位 Steam ID 或数字好友 ID');
    write(settingsKey, list);
  }
  const keyAt = (d, h) => (slot(d, h) ? Replay.key(d.heroNames[h]) : '');
  function resolve(d, h, key) {
    if (!key || keyAt(d, h) === key) return slot(d, h) ? h : -1;
    const names = d.heroNames.map(Replay.key);
    return names.indexOf(key) === names.lastIndexOf(key) ? names.indexOf(key) : -1;
  }
  function mark(d, h) {
    const k = idOf(d) + 'self';
    if (!slot(d, h)) localStorage.removeItem(k);
    else write(k, {h, key: keyAt(d, h)});
  }
  function me(d) {
    const manual = read(idOf(d) + 'self');
    if (manual) return resolve(d, manual.h, manual.key);
    const mine = new Set(accounts().map(account).filter(Boolean));
    if (!mine.size || !Array.isArray(d.steamIds)) return -1;
    const hits = [];
    d.steamIds.forEach((s, i) => {
      if (slot(d, i) && mine.has(account(s))) hits.push(i);
    });
    return hits.length === 1 ? hits[0] : -1;
  }
  return {account, accounts, setAccounts, keyAt, resolve, me, mark};
}
