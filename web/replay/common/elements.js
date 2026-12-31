function reviewElements() {
  const paths = {
    back: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    down: 'M6 9l6 6 6-6',
    plus: 'M12 5v14M5 12h14',
    close: 'M6 6l12 12M18 6L6 18',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
    play: 'M6 3.8v16.4L20 12z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    bookmark: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
    download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    folder: 'M3 7V5q0-1 1-1h6l2 3h8q1 0 1 2v9q0 2-2 2H5q-2 0-2-2zM3 10h18',
    doc: 'M6 3h8l5 5v13H5V3zM14 3v6h5M9 13h6m-6 4h4',
    check: 'M5 12l5 5L20 6',
    swap: 'M7 20V4L3 8m14-4v16l4-4',
    lib: 'M3 5h18v15H3zM3 10h18M8 2v6m8-6v6',
    report: 'M3 3h18v18H3zM3 10h18M10 10v11',
    board: 'M3 5h18M3 12h18M3 19h18M8 5v14',
    curve: 'M3 4v16h18M6 15l5-6 4 3 5-7',
    event: 'M12 2l-8 12h7l-1 8 10-13h-8l1-7z',
    screen: 'M3 4h18v14H3zM8 21h8M10 8l5 3-5 3z',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 16v-5M12 7.5v.2',
    cross: 'M3 3l4 1 11 11-3 3L4 7zM13 20l7-7M17 17l4 4M15 8l3-4 3-1-1 4-4 4M3 21l6-6M5 13l6 6',
    tower: 'M5 3h3v3h3V3h3v3h3V3h3v6l-3 3 2 9H5l2-9-2-3V3M7 12h10M12 21v-5',
    prevframe: 'M19 5L8 12l11 7zM5 5v14',
    nextframe: 'M5 5l11 7-11 7zM19 5v14',
    rewind: 'M3 10a9 9 0 1 1 1 7M3 4v6h6',
    forward: 'M21 10a9 9 0 1 0-1 7M21 4v6h-6',
    zoom: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5M7 10.5h7M10.5 7v7',
    zoomout: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5M7 10.5h7',
    filter: 'M3 6h18M6 12h12M9 18h6',
    list: 'M4 6h.2M4 12h.2M4 18h.2M9 6h12M9 12h12M9 18h12',
    trash: 'M3 6h18M10 10v7M14 10v7M6 6l1 15h10l1-15M9 6V3h6v3',
    shield: 'M12 2l8 4v5q0 7-8 11-8-4-8-11V6zM12 7v9M8 11h8',
    eye: 'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    target: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M2 12h5m10 0h5m-10-10v5m0 10v5M12 12h.1',
    start: 'M6 5v14M10 5l10 7-10 7z'
  };
  function I(k, fill = false) {
    return `<svg class="ic" viewBox="0 0 24 24" fill="${fill || ['play', 'pause'].includes(k) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${k === 'more' ? 3.6 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/>${k === 'rewind' || k === 'forward' ? '<text x="12" y="16.5" text-anchor="middle" font-size="12" font-family="Arial" font-weight="bold" stroke="none" fill="currentColor">5</text>' : ''}</svg>`;
  }
  const logo =
    '<svg class="logo" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 2L15 1 22 2 30 1 31 13 30 19 31 30 16 31 10 30 1 31 2 20 1 8ZM4 7L8 4 28 24 24 28 18 22 14 19ZM18 6L27 5 26 14ZM5 18L15 27 5 26Z"/></svg>';
  const teamIcon = n =>
    `<svg class="crest" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="${n ? 'M2 3l6 5-2 5 5-5 2-7 2 7 5 5-2-5 6-5-1 10-5 4 1 6-6-4-6 4 1-6-5-4zm7 11 4 3 4-3-4-4Z' : 'M13 1l4 6-4 6-4-6zM2 4l6 5 5 9 5-9 6-5-3 11-8 10-8-10zM3 15l5 7-6-3zm20 0 1 4-6 3z'}" fill-rule="evenodd"/></svg>`;
  const ico = (k, a, label, extra = '') =>
    `<button class="ico ${extra}" data-a="${a}" title="${label}" aria-label="${label}">${I(k, extra === 'bmark')}</button>`;
  const btn = (text, a, k = '', cls = '') => `<button class="btn ${cls}" data-a="${a}">${k ? I(k) : ''}${text}</button>`;
  const row = (k, t, s, a, cls = '') =>
    `<button class="srow ${cls}" data-a="${a}"><span class="ico">${I(k)}</span><span class="fill">${t}${s ? '<small>' + s + '</small>' : ''}</span><span>${I('next')}</span></button>`;
  const kv = (k, v) => `<div class="kv"><small>${k}</small><strong class="num">${v}</strong></div>`;
  const seg = (list, active, cmd) =>
    `<div class="seg">${list.map((v, i) => `<button class="${active === i ? 'on' : ''}" data-a="${cmd}:${i}">${v}</button>`).join('')}</div>`;

  paths.settings =
    'M10 3h4l.7 2.6 2 .9 2.5-1.2 2 3.5-2 1.8v2.8l2 1.8-2 3.5-2.5-1.2-2 .9L14 21h-4l-.7-2.6-2-.9-2.5 1.2-2-3.5 2-1.8v-2.8l-2-1.8 2-3.5 2.5 1.2 2-.9zM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0';
  return {I, logo, teamIcon, ico, btn, row, kv, seg};
}
