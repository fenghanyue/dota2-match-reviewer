// Named, local pictograms for effects without a verified Valve texture.
// The effect's real name/source remains in the button label in replay.js.
// Rune silhouettes use a diamond frame, and each known rune gets its own
// interior symbol; don't assign an unidentified rune one of those symbols.
function statusArt({status, statusPrefixes, paths}, {asset}, {img}) {
  const prefixes = Object.entries(statusPrefixes);
  function statusTexture(kind, source) {
    const m = source?.startsWith('item_') ? 'item' : 'spell';
    if (source && asset(m, source)) return [m, source];
    const rune = owns(status, kind) ? status[kind].texture : null;
    return rune && asset('spell', rune) ? ['spell', rune] : null;
  }
  function statusArtwork(kind, source, benefit) {
    const tex = statusTexture(kind, source);
    if (tex) return img(...tex);
    let entry = owns(status, kind) ? status[kind] : null;
    if (!entry)
      for (const [prefix, mark] of prefixes)
        if (kind?.startsWith(prefix)) {
          entry = mark;
          break;
        }
    const shape = entry?.symbol ?? (benefit === true ? 'positive' : benefit === false ? 'negative' : 'unknown');
    return (
      '<svg class="status-symbol" data-symbol="' +
      shape +
      '" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      (entry?.path ?? paths[shape]) +
      '"/></svg>'
    );
  }
  return {statusTexture, statusArtwork};
}
