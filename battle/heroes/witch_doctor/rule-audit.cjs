'use strict';
const assert = require('node:assert/strict');

function link(row, names, add) {
  if (row[6] === row[7] && names[row[2]] === 'modifier_voodoo_restoration_aura') add(names[row[8]], 21);
}

function selfTest({summarize}) {
  const source = 'witch_doctor_voodoo_restoration';
  const names = ['modifier_voodoo_restoration_aura', source, 'modifier_unrelated'];
  const valid = [0,0,0,0,0,0,2,2,1];
  const changedTarget = valid.slice(), unrelated = valid.slice();
  changedTarget[7] = 3;
  unrelated[2] = 2;
  const result = summarize({names, links:[valid, changedTarget, unrelated]});
  assert.equal(result.get(source)[21], 1);
  assert.equal(summarize({names, links:[changedTarget, unrelated]}).size, 0);
}
module.exports = {link, selfTest};
