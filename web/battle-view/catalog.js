// Metadata lookup stays cheap even for the complete item chooser. Reading a
// translated label or a tint never instantiates a specialist.
function viewCatalog(registrations) {
  const {esc, img, name, spell, item} = Replay;
  const meta = key => registrations.get(BattleIndex.owner(key))?.metadata;
  const lookup = (key, field) => meta(key)?.[field]?.[key];
  const title = k => lookup(k, 'names') ?? (k.startsWith('item_') ? item(k) : spell(k));
  const color = k => lookup(k, 'colors') ?? (k.startsWith('item_') ? '#ffcf79' : '#99e9e6');
  const art = k => img(k.startsWith('item_') ? 'item' : 'spell', lookup(k, 'icons') ?? k);
  const switchName = k => lookup(k, 'switchNames') ?? title(k);
  const switchText = (k, on) => lookup(k, 'toggleText')?.[on ? 1 : 0] ?? (on ? '开' : '关');
  const tau = 2 * Math.PI,
    clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  return Object.freeze({
    esc,
    img,
    name,
    spell,
    item,
    title,
    color,
    art,
    switchName,
    switchText,
    lookup,
    clamp,
    tau,
    Replay
  });
}
