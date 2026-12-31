function libraryActions(filters, screen) {
  const {remember, options} = filters,
    {refresh, render} = screen;
  function play(m, p) {
    remember();
    Review.play(m, {...p, from: 'library'});
  }
  function action(a) {
    const {matches, bookmarks} = screen.records || {matches: [], bookmarks: []};
    const [cmd, k, arg] = a.split(':'),
      m = matches.find(d => d.id === k);
    switch (cmd) {
      case 'settings':
        return settings();
      case 'save':
        return renameAccount(refresh);
      case 'add':
        return add();
      case 'retry':
        return refresh();
      case 'local':
      case 'json':
      case 'download':
        return openImport(cmd, remember);
      case 'sort':
        return options();
      case 'filter':
      case 'order':
      case 'tab':
      case 'reset':
      case 'clear':
        filters.select(cmd, k);
        break;
      case 'menu':
        return menu(m);
      case 'identify':
        return identify(m);
      case 'mark':
        Review.mark(m, Number(arg));
        closeSheet();
        refresh();
        return;
      case 'open':
        return action((Review.lastMode(m) === 'report' ? 'report:' : 'resume:') + k);
      case 'report':
        remember();
        location.href = R.reportUrl(m.id);
        return;
      case 'start':
        return play(m, {t: 0});
      case 'resume':
        return play(m, m.last || {t: 0});
      case 'clip':
        return play(bookmarks[k].m, bookmarks[k].c);
      case 'clipmenu':
        return openClip(bookmarks, k);
      case 'remove':
        Review.toggleClip(bookmarks[k].m, bookmarks[k].c);
        closeSheet();
        refresh();
        toast('已取消收藏');
        return;
      case 'reparse':
        closeSheet();
        remember();
        if (!D.startLibraryReparse(k, arg)) toast('无法重新解析，请刷新录像库');
        return;
      case 'delete':
        return removeReplay(m, k);
      case 'confirm':
        return confirmRemove(m, k, refresh);
      default:
        return;
    }
    closeSheet();
    render();
    topOfList();
  }
  return {action};
}
