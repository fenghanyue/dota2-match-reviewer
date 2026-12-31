// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_echo_sabre"));
  assert.equal(labels.itemChoice("item_echo_sabre"), true);
  assert.equal(labels.equipmentPriority("echo_sabre"), 2);
  assert.equal(labels.purchaseNote("echo_sabre"), "");
  assert.equal(catalog.item("item_echo_sabre"), "回音战刃");
  assert.equal(catalog.asset("item", "echo_sabre"), "assets/catalog/item-echo_sabre.webp");
  assert.equal(legacy.item("echo_sabre"), "echo sabre");
  assert.equal(legacy.asset("item", "item_echo_sabre"), "assets/item-echo_sabre.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
