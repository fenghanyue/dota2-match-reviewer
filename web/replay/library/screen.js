function libraryScreen(filters) {
  let records;
  function render() {
    return timeLibrary('render', drawRecords, records, filters.snapshot());
  }
  function refresh() {
    records = timeLibrary('read', readLibrary);
    if (!records.matches.length && !records.error) filters.clear();
    $('banner').innerHTML = banner(records.matches);
    render();
  }
  return {
    refresh,
    render,
    get records() {
      return records;
    }
  };
}
