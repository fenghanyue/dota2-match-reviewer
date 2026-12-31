// Package independently edited sources into offline classic scripts.
// The generated files contain no dynamic evaluation or network imports.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const {escapeLabels, compactScript} = require('./bundle-labels.cjs');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').trimEnd();
const folders = ['heroes', 'items', 'units', 'events'];

// Ambiguous routes would silently depend on activation order. Validate
// the actual registration data before writing any specialist bundle.
// A bound badge style is looked up under its emitter, so distinct emitters
// may use the same name. Sources may likewise declare the same facts or
// recognise the same modifier with different item/skill IDs.
function distinctRoutes(type) {
  const claims = new Map();
  const routes = {
    view: ['anonymous', 'details', 'globals'],
    status: ['aliases', 'fields'],
    review: [
      'kinds',
      'flags',
      'raw',
      'objectives',
      'respawns',
      'publicRows',
      'legacyItems',
      'beforeItems',
      'actorPrefixes',
      'actorTags'
    ],
    hud: ['permanent']
  }[type];
  function claim(field, key, file) {
    if (!claims.has(field)) claims.set(field, new Map());
    const table = claims.get(field);
    if (table.has(key))
      throw Error('Duplicate ' + type + ' ' + field + ' ' + key + ' in ' + table.get(key) + ' and ' + file);
    table.set(key, file);
  }
  return (meta, file) => {
    for (const field of routes) {
      const values = meta[field] ?? [];
      if (!Array.isArray(values)) throw Error('Expected ' + type + ' list ' + field + ' in ' + file);
      for (const key of values) claim(field, key, file);
    }
    if (type === 'view') for (const key of Object.keys(meta.portraits ?? {})) claim('portraits', key, file);
    if (type === 'review')
      for (const filter of meta.filters ?? []) {
        claim('filters', filter.id, file);
        if (filter.defaultHint) claim('defaultHint', true, file);
      }
    if (type === 'hud') {
      if (meta.upgrade) claim('upgrade', meta.upgrade, file);
      if (meta.legacyProfile) claim('legacyProfile', true, file);
      if (meta.container) claim('container', true, file);
    }
  };
}

function specialistSources(type, heroes) {
  const inputs = [],
    seen = new Set(),
    validate = distinctRoutes(type);
  for (const family of folders) {
    const dir = path.join(root, 'battle', family);
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).sort()) {
      const file = 'battle/' + family + '/' + id + '/' + type + '.js';
      if (!fs.existsSync(path.join(root, file))) continue;
      if (!/^[a-z0-9_]+$/.test(id) || seen.has(id)) throw Error('Ambiguous specialist ' + file);
      const code = read(file);
      let calls = 0;
      vm.runInNewContext(
        code,
        {
          register(key, metadata, make) {
            if (id !== key || !metadata || typeof make !== 'function') throw Error('Invalid registration in ' + file);
            validate(metadata, file);
            calls++;
          }
        },
        {filename: file}
      );
      if (calls !== 1) throw Error('Expected one registration in ' + file);
      inputs.push('// ' + file, code, '');
      if (family === 'heroes') heroes.push(id);
      seen.add(id);
    }
  }
  return inputs;
}

// Join only static labels, artwork and lookup tables. Source-owned ordinals
// preserve existing list order even when the registration order changes.
function displayData() {
  const fields = [
    'aliases',
    'heroes',
    'items',
    'spells',
    'search',
    'effects',
    'status',
    'statusPrefixes',
    'paths',
    'emptySpellArt',
    'placeholders',
    'itemPrefixes',
    'unitLabels',
    'recapDebuffs'
  ];
  const values = Object.create(null),
    knownItems = [],
    inventory = Object.create(null);
  for (const field of fields) values[field] = Object.create(null);
  for (const family of folders) {
    const dir = path.join(root, 'battle', family);
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).sort()) {
      if (family === 'items' && fs.existsSync(path.join(dir, id, 'manifest.json'))) knownItems.push(id.slice(5));
      const file = 'battle/' + family + '/' + id + '/metadata.json';
      if (!fs.existsSync(path.join(root, file))) continue;
      const source = JSON.parse(read(file));
      if (Object.hasOwn(source, 'inventory')) {
        const entry = source.inventory;
        if (
          family !== 'items' ||
          !/^item_[a-z0-9_]+$/.test(id) ||
          !entry ||
          typeof entry !== 'object' ||
          Array.isArray(entry) ||
          Object.keys(entry).some(k => !['priority', 'note', 'choice', 'counter'].includes(k)) ||
          (entry.priority != null && !Number.isFinite(entry.priority)) ||
          (entry.note != null && typeof entry.note !== 'string') ||
          (entry.choice != null && typeof entry.choice !== 'boolean') ||
          (entry.counter != null && !Number.isInteger(entry.counter))
        )
          throw Error('Invalid item metadata ' + file);
        inventory[id.slice(5)] = entry;
        delete source.inventory;
      }
      for (const [field, table] of Object.entries(source)) {
        if (!values[field] || !table || Array.isArray(table) || typeof table !== 'object')
          throw Error('Unknown display table ' + file + ' ' + field);
        for (const [key, value] of Object.entries(table)) {
          if (!/^[a-z0-9_]+$/i.test(key) || key === '__proto__' || Object.hasOwn(values[field], key))
            throw Error('Invalid or duplicate ' + field + ' key ' + key + ' in ' + file);
          values[field][key] = value;
        }
      }
    }
  }
  const ordered = (a, b) => (a[1].order ?? Infinity) - (b[1].order ?? Infinity);
  const effects = Object.entries(values.effects)
    .sort(ordered)
    .map(([key, row]) => {
      if (
        (row.label != null && typeof row.label !== 'string') ||
        (row.source != null && typeof row.source !== 'string') ||
        (row.beneficial != null && typeof row.beneficial !== 'boolean') ||
        (row.stack != null && typeof row.stack !== 'boolean')
      )
        throw Error('Invalid effect metadata ' + key);
      const entry = [row.label ?? null, row.source ?? null];
      if (Object.hasOwn(row, 'beneficial') || row.stack != null) entry.push(row.beneficial ?? null);
      if (row.stack != null) entry.push(row.stack);
      return [key, entry];
    });
  values.effects = Object.fromEntries(effects);
  values.unitLabels = Object.entries(values.unitLabels).sort(ordered);
  // Catalog entries always use their own settings. An older key absent
  // from the catalog can still use the previous importer's prefix defaults.
  const prefixes = Object.keys(values.itemPrefixes);
  for (const key of knownItems) if (prefixes.some(prefix => key.startsWith(prefix))) inventory[key] ??= {};
  values.inventory = inventory;
  values.purchaseCounters = Object.keys(inventory)
    .filter(k => inventory[k].counter != null)
    .sort((a, b) => inventory[a].counter - inventory[b].counter);
  return ' const displayData=' + JSON.stringify(values) + ';';
}

function compose(file, globalName, dir, type, exports, extra = []) {
  const target = path.join(root, 'web', file);
  const heroes = [],
    sources = type ? specialistSources(type, heroes) : [];
  const code = [
    '// Generated by node scripts/bundle-battle-view.cjs from ' +
      dir +
      (type ? ' and battle/*/<id>/' + type + '.js' : '') +
      '.',
    (globalName ? 'const ' + globalName + '=' : '') + '(()=>{',
    " 'use strict';"
  ];
  code.push(...extra);
  if (type)
    code.push(
      ' const registrations=(()=>{',
      '  const modules=new Map();',
      '  const register=(id,metadata,make)=>modules.set(id,{metadata,make});',
      ...sources,
      '  return modules;',
      ' })();',
      " if(typeof ReplayProfile!=='undefined')ReplayProfile.register(registrations.keys()," + JSON.stringify(heroes) + ');'
    );
  for (const name of fs
    .readdirSync(path.join(root, dir))
    .filter(n => n.endsWith('.js'))
    .sort()) {
    const input = dir + '/' + name;
    code.push('', '// ' + input, read(input));
  }
  code.push('', ...exports, '})();', '');
  const pack = type === 'view' || type === 'status' ? compactScript : escapeLabels;
  const output = pack(code.join('\n'), file);
  new vm.Script(output, {filename: file});
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(target) || output !== fs.readFileSync(target, 'utf8'))
      throw Error('Run node scripts/bundle-battle-view.cjs');
  } else {
    const tmp = target + '.' + process.pid;
    fs.writeFileSync(tmp, output);
    fs.renameSync(tmp, target);
  }
  if (type) console.log(file + ': ' + sources.length / 3 + ' ' + type + ' specialists');
}
compose('battle-draw.js', 'BattleDraw', 'web/battle-view', 'view', [
  ' const catalog=viewCatalog(registrations);',
  ' const dispatch=active=>viewDispatch(registrations,active,catalog);',
  ' return {catalog,dispatch,markerStyles,createBadgeView,mountLayerControls,mountPins,mountCanvas};'
]);
compose('battle-status.js', 'ReplayPanels', 'web/replay', 'status', [
  ' const catalog=statusCatalog(registrations);',
  ' return {lastChangeAt,lastChangeIndex,createPortraitLayout,compileStatuses,projectFacts,refreshedAuras:catalog.auras,renderStatuses};'
]);
compose('player-controls.js', 'ReplayController', 'web/replay/player', null, [' return Object.freeze({createPlayer});']);
compose('common.js', 'Review', 'web/replay/common', 'review', [' return makeReview(registrations);']);
compose(
  'data.js',
  'Replay',
  'web/replay/records',
  'hud',
  [' return createReplay(displayData,registrations);'],
  [displayData()]
);
compose('report-player.js', 'ReportPlayers', 'web/replay/profiles', null, [' return {create,build,metrics};']);
compose('library.js', null, 'web/replay/library', null, [' launchLibrary();']);
compose('equipment.js', 'EquipmentTimeline', 'web/replay/equipment', null, [' return {create,clock,collect,arrange};']);
compose('breakdown.js', 'Breakdown', 'web/replay/breakdown', null, [' return {create};']);
compose('report.js', null, 'web/replay/report', null, [' startReport();']);
