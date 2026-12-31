'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Compile once per content digest within a run. Use existing caller-owned
// caches verbatim and never delete them when the temporary directory closes.
function withCache(out, invoke, inherited = process.env) {
  if (inherited.CLARITY_DEPS_DIR && inherited.REPLAY_TEST_CACHE) return invoke({
    CLARITY_DEPS_DIR: inherited.CLARITY_DEPS_DIR, REPLAY_TEST_CACHE: inherited.REPLAY_TEST_CACHE
  });
  const scratch = fs.mkdtempSync(path.join(out, 'build-'));
  try {
    return invoke({
      CLARITY_DEPS_DIR: inherited.CLARITY_DEPS_DIR || path.join(scratch, 'deps'),
      REPLAY_TEST_CACHE: inherited.REPLAY_TEST_CACHE || path.join(scratch, 'classes')
    });
  } finally {
    fs.rmSync(scratch, {recursive: true, force: true});
  }
}
module.exports = {withCache};
