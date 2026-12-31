const owns = (obj, k) => obj && Object.prototype.hasOwnProperty.call(obj, k);
const safe = x =>
  String(x ?? '')
    .toLowerCase()
    .replace(/^npc_dota_hero_/, '')
    .replace(/^cdota_unit_hero_/, '')
    .replace(/[^a-z0-9_]/g, '');
const token = (m, x) => {
  let k = safe(x);
  return m === 'item' ? k.replace(/^item_/, '') : k;
};
function assetLibrary({aliases: alias, heroes, items, spells}) {
  let catalogPending, catalog;
  const kinds = {hero: 'heroes', item: 'items', spell: 'abilities'};
  const aliasKind = {hero: 'hero', item: 'item', spell: 'ability'};
  function loadCatalog() {
    return (catalogPending ??= fetch('assets/catalog.json', {cache: 'no-cache'})
      .then(r => {
        if (!r.ok) throw Error('catalog');
        return r.json();
      })
      .then(value => {
        if (value && typeof value === 'object' && value.heroes && value.items && value.abilities) catalog = value;
      })
      .catch(() => {
        /* Older bundles and offline browsing can use packaged legacy paths. */
      }));
  }
  function canonical(m, x) {
    const k = token(m, x);
    if (!k) return '';
    let map = catalog?.aliases?.[aliasKind[m]];
    let known = owns(map, k) ? map[k] : undefined;
    if (typeof known === 'string' && /^[a-z0-9_]{1,96}$/.test(known)) return known;
    return m === 'hero' && owns(alias, k) ? alias[k] : k;
  }
  const key = x => canonical('hero', x);
  const meta = (m, k) => (owns(catalog?.[kinds[m]], k) ? catalog[kinds[m]][k] : null);
  const defaultNames = {hero: heroes, item: items, spell: spells};
  function label(m, x) {
    const k = canonical(m, x);
    const n = meta(m, k)?.name;
    return (
      (typeof n === 'string' && n.trim() ? n.trim() : null) ??
      (owns(defaultNames[m], k) ? defaultNames[m][k] : null) ??
      (k ? k.replaceAll('_', ' ') : m === 'hero' ? '未知英雄' : m === 'item' ? '装备未知' : '技能未知')
    );
  }
  const name = x => label('hero', x),
    item = x => label('item', x),
    spell = x => label('spell', x);
  function asset(m, x) {
    if (!owns(kinds, m)) return null;
    const k = canonical(m, x);
    if (!k || !/^[a-z0-9_]{1,96}$/.test(k)) return null;
    if (!catalog) return 'assets/' + m + '-' + k + '.png';
    const path = meta(m, k)?.icon;
    return typeof path === 'string' && /^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|webp|jpe?g|svg)$/.test(path)
      ? path
      : null;
  }
  return {loadCatalog, key, meta, label, name, item, spell, asset, canonical};
}
