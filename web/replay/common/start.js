const slot = (d, h) => Number.isInteger(h) && h >= 0 && h < d.heroNames.length;
const finite = Number.isFinite;
function makeReview(registrations) {
  const elements = reviewElements(),
    sheets = reviewSheets(elements);
  const storage = reviewStorage(),
    accounts = reviewAccounts(storage);
  const catalog = reviewCatalog(registrations, elements);
  const position = reviewPosition(storage, accounts, catalog.filterOptions);
  const clips = reviewClips(storage, position, accounts);
  const navigation = reviewNavigation(position);
  const feed = reviewFeed(catalog);
  return {
    ...elements,
    ...sheets,
    ...navigation,
    ...clips,
    account: accounts.account,
    accounts: accounts.accounts,
    setAccounts: accounts.setAccounts,
    me: accounts.me,
    mark: accounts.mark,
    lastMode: storage.lastMode,
    rememberMode: storage.rememberMode,
    forget: storage.forget,
    save: position.save,
    progress: position.progress,
    viewLabel: position.viewLabel,
    events: feed.events,
    filterEvents: feed.filterEvents,
    filters: catalog.filters,
    filterInfo: catalog.filterInfo,
    eventView: catalog.eventView,
    isDeath: catalog.isDeath,
    actorLabel: catalog.actorLabel,
    eventReport: catalog.eventReport
  };
}
