"""Generate the small offline lookups and a versioned index of map behaviours.

python3 scripts/build-battle-catalog.py /path/to/valve-cache [--check]
The cache follows build-talents.py. The item list and per-item digests are
pinned separately. Only the generator uses the network.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PATCH = '7.42'
CAT = json.loads((HERE / f'catalog-{PATCH}.json').read_text())
SKILLS = json.loads((HERE / f'skills-coverage-{PATCH}.json').read_text())
ITEMS = json.loads((HERE / f'items-coverage-{PATCH}.json').read_text())
LOCK = HERE / f'battle-items-{PATCH}.json'
ITEM_URL = 'https://www.dota2.com/datafeed/itemdata?item_id={}&language=schinese'
RADII = set('radius area_of_effect aoe area_radius aoe_radius effect_radius impact_radius trap_radius '
            'explosion_radius damage_radius strike_radius blast_radius field_radius cloud_radius stun_radius'.split())
CONTROL = re.compile(r'眩晕|缠绕|沉默|妖术|禁锢|催眠|恐惧|嘲讽|缴械|击飞|压制')
NOISE = {'invoker_quas', 'invoker_wex', 'invoker_exort', 'invoker_invoke'}
DYNAMIC = re.compile(r'width|length|angle|radius|duration|channel|projectile|wave|distance|targets|range|delay|aoe|area_of_effect|speed|bounce|count', re.I)


def compact(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def read(path, url, digest):
    if not path.exists():
        with urlopen(url, timeout=40) as r:
            raw = r.read()
    else:
        raw = path.read_bytes()
    actual = hashlib.sha256(raw).hexdigest()
    if digest is not None and actual != digest:
        raise ValueError(f'{path} changed since {PATCH}')
    if not path.exists():
        path.write_bytes(raw)
    return json.loads(raw)['result']['data'], actual


def definitions(cache, update=False):
    cache.mkdir(parents=True, exist_ok=True)
    heroes, abilities, items = {}, {}, {}
    for hero, (num, digest) in sorted(SKILLS['heroDetailsSha256'].items()):
        page, _ = read(cache / f'{num}.json', SKILLS['detailSource'].format(id=num), digest)
        record, = page['heroes']
        assert record['name'] == 'npc_dota_hero_' + hero
        heroes[hero] = [a['name'] for a in record['abilities']]
        for a in record['abilities']:
            abilities[a['name']] = a
    listing, _ = read(cache / 'itemlist.json', CAT['provenance']['metadata']['itemlist']['source'],
                      ITEMS['valveItemListSha256'])
    assert len(listing['itemabilities']) == ITEMS['officialCount']
    pins = {} if update else json.loads(LOCK.read_text())
    (cache / 'items').mkdir(exist_ok=True)
    for row in listing['itemabilities']:
        key, num = row['name'], row['id']
        page, digest = read(cache / 'items' / f'{num}.json', ITEM_URL.format(num), None if update else pins[key])
        item, = page['items']
        assert item['name'] == key and item['id'] == num
        pins[key] = digest
        items[key] = item
    if update:
        LOCK.write_text(json.dumps(pins, sort_keys=True, indent=1) + '\n')
    return heroes, abilities, items


def variants(a):
    result = []
    for flag, key in [('scepter', '神杖'), ('shard', '魔晶')]:
        if a['ability_has_' + flag] or a['ability_is_granted_by_' + flag] or a[flag + '_loc']:
            result.append(key)
    for field in a['special_values']:
        if DYNAMIC.search(field['name']):
            for bonus in field['bonuses']:
                result.append(bonus['name'] + '/' + field['name'])
            if field['required_facet']:
                result.append(field['required_facet'] + '/' + field['name'])
            for upgrade in ['shard', 'scepter']:
                if field['values_' + upgrade]:
                    result.append(upgrade + '/' + field['name'])
    return sorted(set(result))


# Reviewed against the pinned 7.42 descriptions. These change another
# parameter without emitting a separate map event. Always yield to an
# observed activation, hit, status or flight in the recording.
STAT_PASSIVES = {
    'centaur_horsepower': '力量换算移速',
    'dark_seer_aggrandize': '智力换算攻速及升级属性',
    'dark_willow_pixie_dust': '不可选取期间的生命魔法恢复',
    'dragon_knight_dragon_blood': '生命恢复与护甲随形态变化',
    'furion_spirit_of_the_forest': '周围树木修正基础攻击力',
    'huskar_berserkers_blood': '按已损生命修正攻速、魔抗与恢复',
    'huskar_blood_magic': '生命消耗替代魔法消耗',
    'keeper_of_the_light_bright_speed': '智力换算移速',
    'largo_encore': '延长已有增益的持续时间',
    'leshrac_defilement': '智力修正技能范围',
    'life_stealer_ghoul_frenzy': '攻击速度加成',
    'magnataur_solid_core': '减速抗性',
    'morphling_ebb_and_flow': '力量修正施法距离与范围',
    'ogre_magi_dumb_luck': '力量换算魔法值与魔法恢复',
    'phantom_assassin_immaterial': '闪避率修正',
    'razor_unstable_current': '移动速度加成',
    'rubick_arcane_supremacy': '施法距离与技能增强',
    'sven_wrath_of_god': '力量换算攻击力',
    'tinker_eureka': '智力换算物品冷却缩减',
    'tiny_insurmountable': '力量换算抗性',
    'ursa_maul': '当前生命换算攻击力',
    'void_spirit_intrinsic_edge': '属性换算攻击力',
}
# Parameter names are an allow-list. An additional active parameter in
# any future revision removes the classification automatically.
STAT_FIELDS = set("""
armor attack_lifesteal attack_range attack_speed base_attack_damage base_attack_range
base_attack_range_melee bat_reduce bonus_agility bonus_all_stats bonus_armor bonus_attack_range
bonus_attack_range_melee bonus_attack_speed bonus_cast_range bonus_cooldown bonus_damage
bonus_evasion bonus_gpm bonus_health bonus_health_regen bonus_hp_regen bonus_intellect
bonus_lifesteal bonus_magic_resistance bonus_magical_armor bonus_mana bonus_mana_regen
bonus_movement_speed bonus_night_vision bonus_potency bonus_regen bonus_speed bonus_spell_amp
bonus_spell_lifesteal bonus_strength bonus_xpm cast_range_bonus cast_speed cast_speed_pct
cooldown_reduction creep_lifesteal_reduction_pct debuff_amp evasion heal_amp health_bonus
health_regen health_restoration hp_regen_amp hp_regen_reduce incoming_damage intelligence_pct
item_potency knockback_resist lifesteal magic_damage magic_res magic_resist mana_reduction_pct
mana_regen mana_regen_multiplier manacost_reduction max_health max_health_regen max_mana
max_mana_pct melee_attack_range movement_speed movement_speed_percent_bonus
movement_speed_percent_bonus_melee movespeed movespeed_pct movment primary_stat
primary_stat_universal slow_resistance spell_amp spell_lifesteal status_resistance
tooltip_resist vision_reduce aoe_bonus
""".split())


def traits(a):
    flags = []
    fields = {f['name'] for f in a['special_values'] if f['values_float'] and not f['name'].startswith('Ability')}
    if any(a['channel_times']):
        flags.append('引导')
    if any('charge' in f for f in fields):
        flags.append('充能参数')
    if any('aura' in f for f in fields):
        flags.append('光环参数')
    for flag, key in [('scepter', '神杖'), ('shard', '魔晶')]:
        if a['ability_is_granted_by_' + flag]:
            flags.append(key + '授予')
    if a['name'] in STAT_PASSIVES and int(a['behavior']) & 2:
        flags.append('属性换算·' + STAT_PASSIVES[a['name']])
    if (a['name'].startswith('item_') and int(a['behavior']) == 2 and fields and fields <= STAT_FIELDS
            and (not a['desc_loc'].strip() or a['name'] == 'item_boots')):
        flags.append('纯属性')
    return flags


def build(heroes, abilities, items):
    ult = sorted(k for k, a in abilities.items() if a['type'] == 1)
    special_recommended = {'dazzle_poison_touch', 'dazzle_shallow_grave',
                           'dazzle_shadow_wave', 'dazzle_through_the_realm'}
    default = sorted(k for k, a in abilities.items() if k not in NOISE and
                     (k in special_recommended or a['type'] == 1 or CONTROL.search(a['desc_loc'])))
    variants_by_name = {}
    radii, channels, bonuses = {}, {}, {}
    # Confirmed non-standard fields have a corresponding particle/thinker
    # rule. Placement distance, target acquisition and vision are distinct.
    special = {'lina_light_strike_array': 'light_strike_array_aoe',
               'dark_willow_bramble_maze': 'latch_range',
               'item_dust': 'radius', 'windrunner_gale_force': 'radius',
               'lone_druid_entangle': 'active_radius', 'lich_ice_spire': 'aura_radius',
               'monkey_king_wukongs_command': 'second_radius',
               'tinker_deploy_turrets': 'drop_aoe_radius'}
    for k, a in sorted({**abilities, **items}.items()):
        assert re.fullmatch(r'[a-z0-9_]+', k), k
        behaviour = int(a['behavior'])
        variants_by_name[k] = [a['behavior'], a['max_level'], a['ability_is_innate'], variants(a), traits(a)]
        if any(a['channel_times']):
            channels[k] = [round(s * 1000) for s in a['channel_times']]
        # Require a *separate* observed effect and matching particle radius.
        # Do not interpret sight range or cast range as an area of effect.
        if not (behaviour & 32) and k not in special:
            continue
        allowed = {special[k]} if k in special else RADII
        fields = [f for f in a['special_values'] if f['name'] in allowed and any(f['values_float'])]
        if len(fields) == 1:
            f = fields[0]
            radii[k] = [round(n) for n in f['values_float']]
            variants_by_name[k].append([f['name'], radii[k]])
            for b in f['bonuses']:
                if b['operation'] == 0 and re.fullmatch('special_bonus_[a-z0-9_]+', b['name']):
                    bonuses.setdefault(k, []).append((b['name'], round(b['value'])))
    js = ['// Generated by scripts/build-battle-catalog.py, Valve ' + PATCH + '.',
          'const BattleCatalog = {', ' heroes: {']
    js.extend('  ' + k + ':' + compact(v) + ',' for k, v in heroes.items())
    js.extend([' },', ' ultimates: new Set(' + compact(ult) + '),',
               ' recommended: new Set(' + compact(default) + '),',
               ' items: ' + compact(sorted(items)) + ',', '};', ''])
    java = ['package io.github.fenghanyue.dotareplay;', '',
            '// Generated by scripts/build-battle-catalog.py, Valve ' + PATCH + '.',
            'final class BattleCatalog {']
    java.extend(['    static String innateOwner(String key) {',
                 '        if (key == null) return null;', '        return switch (key) {'])
    for hero, keys in heroes.items():
        for key in keys:
            if abilities[key]['ability_is_innate']:
                java.append('            case "' + key + '" -> "' + hero + '";')
    java.extend(['            default -> null;', '        };', '    }'])
    for table, name in [(radii, 'radius'), (channels, 'channel')]:
        java.extend(['    static int ' + name + '(String key, int level) {',
                     '        if (key == null || level < 1) return 0;', '        return switch (key) {'])
        for k, values in table.items():
            if len(set(values)) == 1:
                code = str(values[0])
            else:
                code = 'level <= %d ? new int[]{%s}[level-1] : 0' % (len(values), ','.join(map(str, values)))
            java.append('            case "' + k + '" -> ' + code + ';')
        java.extend(['            default -> 0;', '        };', '    }'])
    java.extend(['    static int radiusBonus(String key, java.util.Set<String> learned) {',
                 '        if (learned == null) return 0;', '        return switch (key) {'])
    for k, effects in bonuses.items():
        code = ' + '.join('(learned.contains("' + name + '") ? ' + str(value) + ' : 0)'
                          for name, value in effects)
        java.append('            case "' + k + '" -> ' + code + ';')
    java.extend(['            default -> 0;', '        };', '    }', '}', ''])
    return {'web/battle-catalog.js': '\n'.join(js), 'parser/BattleCatalog.java': '\n'.join(java),
            'scripts/battle-behavior-' + PATCH + '.json': '{\n' +
            ',\n'.join(compact(k) + ':' + compact(v) for k, v in variants_by_name.items()) + '\n}\n'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--pin-items', action='store_true', help='Only for a reviewed new patch')
    args = parser.parse_args()
    data = definitions(args.cache, args.pin_items)
    for name, contents in build(*data).items():
        if args.check:
            if (ROOT / name).read_text() != contents:
                raise SystemExit('Generated file changed: ' + name)
        else:
            (ROOT / name).write_text(contents)
    print('Verified %d heroes, %d hero abilities, %d items' % tuple(map(len, data)))
