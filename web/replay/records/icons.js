const fmt = t => {
  if (!Number.isFinite(t)) return '—';
  let n = Math.abs(Math.floor(t));
  return (t < 0 ? '−' : '') + String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
};
const esc = x =>
  String(x ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
function emptyArt(m, cls = '', unknown = false) {
  const alt = unknown ? '状态未知' : m === 'item' ? '空装备栏' : '空技能栏';
  return (
    '<span class="replay-art ' +
    (unknown ? 'unknown-art' : 'empty-art') +
    (cls ? ' ' + esc(cls) : '') +
    '" role="img" aria-label="' +
    alt +
    '" title="' +
    alt +
    '">' +
    (unknown ? '<span class="art-caption" aria-hidden="true">?</span>' : '') +
    '</span>'
  );
}
function iconRenderer({key, meta, label, asset, canonical}, emptySpellArt) {
  // Only map markers use the small transparent icons. Keep the regular
  // portrait as an offline fallback for legacy bundles and missing images.
  function minimapIcon(hero) {
    const id = key(hero),
      portrait = asset('hero', hero);
    if (!portrait || !meta('hero', id)) return img('hero', hero);
    return (
      '<img class="mapIcon" alt="" src="assets/minimap/' +
      id +
      '.png" data-portrait="' +
      esc(portrait) +
      '" ' +
      'onerror="this.onerror=null;this.className=&quot;mapPortrait&quot;;this.src=this.dataset.portrait">'
    );
  }
  function img(m, x, cls = '', alt = '') {
    if (!token(m, x)) return emptyArt(m, cls, m === 'hero');
    const n = alt || label(m, x),
      path = asset(m, x);
    const id = !path && m === 'spell' ? canonical(m, x) : null;
    const custom = id && owns(emptySpellArt, id) ? emptySpellArt[id] : null;
    const short = Array.from(n)
      .slice(0, /^[\x00-\x7f]+$/.test(n) ? 9 : 5)
      .join('');
    const caption = '<span class="art-caption" aria-hidden="true">' + esc(short) + '</span>';
    return (
      '<span class="replay-art' +
      (path ? '' : ' missing-art') +
      (custom ? ' ' + custom.className : '') +
      (cls ? ' ' + esc(cls) : '') +
      '" role="img" aria-label="' +
      esc(n) +
      '" title="' +
      esc(n) +
      '">' +
      (path
        ? '<img src="' + esc(path) + '" alt="" onerror="this.parentElement.classList.add(&quot;missing-art&quot;)">'
        : '') +
      (custom?.glyph ?? '') +
      caption +
      '</span>'
    );
  }
  return {img, minimapIcon};
}
