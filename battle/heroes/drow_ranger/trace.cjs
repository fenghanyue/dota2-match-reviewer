'use strict';
const {sources}=require('../../../scripts/battle-tests/trace.cjs');
module.exports=sources(
  require('./trace-actions.cjs'),
  require('./trace-areas.cjs'),
  require('./trace-badges.cjs'),
  require('./trace-casts.cjs'),
  require('./trace-channels.cjs'),
  require('./trace-flights.cjs'),
  require('./trace-hits.cjs'),
  require('./trace-innates.cjs')
);
