// Single owner for selected hero, active perspective and board/detail mode.
function createSelection() {
  let who = 0,
    view = 'all',
    detail = false;
  function restore(state, hasHero) {
    who = hasHero(state.h) ? state.h : 0;
    view = ['all', 'rad', 'dire'].includes(state.v) ? state.v : 'all';
    detail = state.detail === true;
  }
  function setHero(index) {
    who = index;
  }
  function setView(value) {
    view = value;
  }
  function setDetail(value) {
    detail = value;
  }
  return {
    get who() {
      return who;
    },
    get side() {
      return view;
    },
    get detail() {
      return detail;
    },
    restore,
    setHero,
    setView,
    setDetail
  };
}
