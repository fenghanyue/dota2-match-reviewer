function reviewSheets({ico}) {
  const $ = id => document.getElementById(id);
  let msgTimer, overlayFocus, handler;
  function toast(s) {
    const tip = $('tip');
    tip.textContent = s;
    tip.className = 'shown';
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => (tip.className = ''), 2400);
  }
  function show(title, html) {
    const layer = $('mask'),
      sheet = $('sheet');
    if (layer.hidden) overlayFocus = document.activeElement;
    $('page').inert = true;
    layer.hidden = false;
    sheet.innerHTML =
      `<div class="between sheethead"><h2 id="sheetTitle">${title}</h2>${ico('close', 'close', '关闭')}</div>` + html;
    sheet.scrollTop = 0;
    sheet.querySelector('button')?.focus({preventScroll: true});
  }
  function closeSheet() {
    if ($('mask').hidden) return;
    $('mask').hidden = true;
    $('sheet').innerHTML = '';
    $('page').inert = false;
    if (overlayFocus?.isConnected) overlayFocus.focus({preventScroll: true});
    overlayFocus = null;
  }
  function onBack(fn) {
    handler = fn;
  }
  function back(url) {
    location.replace(url);
  }
  globalThis.reviewBack = () => {
    if (!$('mask').hidden) {
      closeSheet();
      return true;
    }
    if (handler) return handler() !== false;
    return false;
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      if (e.target === $('mask') || e.target.closest?.('[data-a="close"]')) closeSheet();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && globalThis.reviewBack()) e.preventDefault();
    });
  }
  return {show, closeSheet, toast, onBack, back};
}
