// Independent corruptions exercise the same checks as the stored receipt.
'use strict';
const assert = require('node:assert/strict');
const {check, archived} = require('./verify.cjs');
const report = archived();
check(report);
let count = 0;
function reject(phase, stream, at, change) {
  const record = report[phase][stream];
  const replaced = record.rows[at];
  const altered = structuredClone(replaced);
  change(altered);
  assert.notDeepEqual(replaced, altered);
  record.rows[at] = altered;
  try {
    assert.throws(() => check(report), assert.AssertionError, phase + '/' + stream + '/' + at);
    count++;
  } finally {
    record.rows[at] = replaced;
  }
}
const hidden = (row) => row.ms === 901948 && row.side === 'dire' && row.scale === 1;
for (const phase of ['old', 'current']) {
  const {page, frame} = report[phase];
  const i = page.rows.findIndex(hidden),
    j = frame.rows.findIndex(hidden);
  reject(phase, 'page', i, (r) => {
    r.error = null;
  });
  reject(phase, 'page', i, (r) => {
    r.error.message = 'Unrelated error';
  });
  reject(phase, 'frame', j, (r) => {
    r.error = 'Error: unrelated';
  });
  reject(phase, 'frame', j, (r) => {
    r.sha256 = '0'.repeat(64);
  });
}
const {page, frame} = report.repaired;
const i = page.rows.findLastIndex(hidden),
  j = frame.rows.findLastIndex(hidden);
function target(r) {
  return r.dom.find(([actor]) => actor === 8);
}
for (const edit of [
  (r) => {
    target(r)[1] += ' mapStateDetail-alchemist-stun';
  },
  (r) => {
    target(r)[2] = '不稳定化合物 · 眩晕';
  },
  (r) => {
    target(r)[3] = '✦0.5';
  },
  (r) => {
    target(r)[4] = 'assets/catalog/spell-alchemist_unstable_concoction_throw.webp';
  },
  (r) => {
    r.dom.push(target(r));
  },
  (r) => {
    r.dom = r.dom.filter(([slot]) => slot !== 8);
  },
  (r) => {
    r.clock++;
  },
  (r) => {
    r.zoom++;
  },
  (r) => {
    r.actor = 8;
  },
  (r) => {
    new Map(r.marks).get(8)[0].skill = 'alchemist_unstable_concoction_throw';
  }
])
  reject('repaired', 'page', i, edit);
for (const ms of [899866, 899867, 902366, 902367]) {
  const at = page.rows.findIndex((r) => r.side === 'dire' && r.ms === ms);
  reject('repaired', 'page', at, (r) => {
    r.dom.push(target(page.rows[i]));
  });
}
reject(
  'repaired',
  'page',
  page.rows.findIndex((r) => r.side === 'rad'),
  (r) => {
    r.dom.push(target(page.rows[i]));
  }
);
reject(
  'repaired',
  'page',
  page.rows.findIndex((r) => r.side === 'all'),
  (r) => {
    target(r)[4] = null;
  }
);
reject('reference', 'page', i, (r) => {
  r.dom.pop();
});
reject('reference', 'frame', j, (r) => {
  r.sha256 = 'f'.repeat(64);
});
reject('repaired', 'frame', j, (r) => {
  r.source[0].serial++;
});
reject('repaired', 'frame', j, (r) => {
  r.source[0].known = true;
});
reject('reference', 'frame', j, (r) => {
  r.source[0].visible = false;
});
reject('old', 'frame', 0, (r) => {
  r.sha256 = 'a'.repeat(64);
});
for (const edit of [
  (r) => {
    r.pins.reverse();
  },
  (r) => {
    r.pins[0][1] = '0'.repeat(64);
  },
  (r) => {
    r.pins[0][0] = r.pins[1][0];
  },
  (r) => {
    r.body = '1'.repeat(64);
  },
  (r) => {
    r.row++;
  }
]) {
  const at = report.old.pins.findIndex((x) => x.row === 3);
  const record = report.old.pins[at];
  const copy = structuredClone(record);
  edit(copy);
  report.old.pins[at] = copy;
  assert.throws(() => check(report), assert.AssertionError);
  report.old.pins[at] = record;
  count++;
}
console.log('Rejected', count, 'independent corruptions');
