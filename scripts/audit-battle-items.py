"""Check historical removals separately from observations in actual matches.

python3 scripts/audit-battle-items.py /path/to/valve-cache /path/to/report
The report directory must already contain measure-battle.cjs's tables.
"""
import argparse
import csv
import hashlib
import json
import re
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
PATCH = '7.42'
CHANGES = {
    'removed item': '移除',
    'item removed from the game': '移除',
    'removed': '移除',
    'item cycled out': '轮换移出',
}


def rows(path):
    with path.open(encoding='utf-8') as f:
        return list(csv.DictReader(f, delimiter='\t'))


def read(path, expected, url):
    if path.exists():
        raw = path.read_bytes()
    else:
        with urlopen(url, timeout=45) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != expected:
        raise ValueError(f'{path} differs from the pinned snapshot for {PATCH}')
    if not path.exists():
        path.write_bytes(raw)
    return json.loads(raw)


def changes(cache):
    cache.mkdir(parents=True, exist_ok=True)
    # Pin the chronological list as well as each response. New releases
    # must not retroactively change a replay's version or availability.
    latest, removed = {}, {}
    for pin in rows(HERE / 'fixtures' / 'battle' / f'patches-{PATCH}.tsv'):
        version = pin['补丁']
        if not re.fullmatch(r'7\.[0-9]{2}[a-z]?', version):
            raise ValueError(version)
        url = f'https://www.dota2.com/datafeed/patchnotes?version={version}&language=english'
        patch = read(cache / f'{version}.json', pin['SHA256'], url)
        if not patch.get('success') or patch.get('patch_number') != version:
            raise ValueError(f'Unexpected patch response for {version}')
        for group in ['items', 'neutral_items']:
            for item in patch.get(group, []):
                code = item['ability_id']
                if code <= 0:
                    continue
                latest[code] = version
                notes = [item.get('title', '')] + [n.get('note', '') for n in item.get('ability_notes', [])]
                # Require a whole standalone statement about the item.
                # "Removed cooldown" or the loss of a passive is different.
                for note in notes:
                    if note.lower() in CHANGES:
                        removed[code] = version, CHANGES[note.lower()], group
    return latest, removed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('report', type=Path)
    args = parser.parse_args()
    latest, removed = changes(args.cache / 'patchnotes')
    catalog = json.loads((HERE / f'catalog-{PATCH}.json').read_text(encoding='utf-8'))
    listing = catalog['provenance']['metadata']['itemlist']
    items = read(args.cache / 'itemlist.json', listing['sha256'], listing['source'])['result']['data']['itemabilities']
    inventory = {row['内部名']: row for row in rows(args.report / 'inventory.tsv') if row['类型'] == '物品'}
    fields = {row['内部名']: row for row in rows(args.report / 'fields.tsv')}
    if {it['name'] for it in items} != set(inventory) or len(items) != len(inventory):
        raise ValueError('Different item catalogs')
    with (args.report / 'item-history.tsv').open('w', encoding='utf-8', newline='') as f:
        out = csv.writer(f, delimiter='\t', lineterminator='\n')
        out.writerow(['定义号', '内部名', '名称', '末次移出补丁', '原栏目', '变更', '最近条目补丁',
                      '中立级别', '实录局数', '持有局数', '实录结论', '复查依据', '官方说明'])
        for it in sorted(items, key=lambda x: x['id']):
            code, name = it['id'], it['name']
            if code not in removed:
                continue
            version, event, group = removed[code]
            row = inventory[name]
            tier = it['neutral_item_tier'] + 1
            held = int(fields[name]['持有局数'])
            if tier or held or int(row['局数']):
                note = '当前中立池或实录有记录'
            elif latest[code] != version:
                note = '移出后另有更新'
            else:
                note = '末次条目为移出'
            out.writerow([code, name, row['名称'], version, group, event, latest[code], tier or '',
                          row['局数'], held, row['结论'], note, f'https://www.dota2.com/patches/{version}?l=schinese'])


if __name__ == '__main__':
    main()
