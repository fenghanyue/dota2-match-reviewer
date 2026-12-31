function startReport() {
  let active;
  const fallback = () => Review.back('library.html');
  Review.onBack(() => (active ? active.home() : fallback()));
  document.addEventListener('click', event => {
    if (active) return active.click(event);
    const action = event.target.closest('button[data-a]')?.dataset.a;
    if (action === 'retry') location.reload();
    if (action === 'home') fallback();
  });
  readReport()
    .then(record => {
      if (record) active = timeReport('initialize', mountReport, record);
    })
    .catch(error => {
      page.innerHTML = `<div class="empty" role="alert">${esc(error.message || '战报加载失败')}
    ${btn('重新加载', 'retry', 'history', 'primary')}${btn('返回录像库', 'home', 'back')}</div>`;
    });
}
