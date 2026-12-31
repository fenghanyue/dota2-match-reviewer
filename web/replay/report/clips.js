function reportClips(data) {
  let rows = Review.clips(data);
  function refresh() {
    rows = Review.clips(data);
  }
  return {
    refresh,
    get rows() {
      return rows;
    }
  };
}
