"""Compare the same three cohorts and emit every original variant condition."""
from copy import deepcopy
from .tables import BASE, read, index


def form_changes(work, effects):
    # A cast can contribute to multiple rows. Keep each condition separate,
    # including definitions that still lack a sample for a changed mechanic.
    def forms(folder):
        rows = read(folder / 'forms.tsv')
        data = {(r['内部名'], r['变体或条件']): r for r in rows}
        if len(rows) != len(data):
            raise ValueError(f'Duplicate condition in {folder}')
        return data

    baseline, current, extra = map(forms, (BASE, work / 'main', work / 'units'))
    fields = '实例 目标句柄 区域 弹道 施放专项数 施放专项符合'.split()
    rows = []
    for key in sorted(baseline.keys() | current.keys() | extra.keys()):
        old, main, new = (data.get(key, {}) for data in (baseline, current, extra))
        if old and old['来源'] == '版本定义' and not main:
            raise ValueError(f'Missing definition {key}')
        if int(new.get('实例', 0)) and not int(main.get('实例', 0)):
            reason = '补到样本' if main else '新组合'
        elif any(old.get(col) != main.get(col) for col in (*fields, '结论')):
            reason = '同局变化'
        elif key[0] in effects:
            reason = '本轮机制'
        else:
            continue
        rows.append([*key, reason, (main or new or old)['来源'],
                     *[data.get(col, 0) for data in (old, main, new) for col in fields],
                     main.get('举例', ''), new.get('举例', ''), main.get('结论', '—'), new.get('结论', '—')])
    header = '内部名 变体或条件 类别 来源 ' + ' '.join(prefix + field for prefix in ('原', '现', '追加')
                                                    for field in fields)
    return header + ' 现举例 追加举例 现结论 追加结论', rows


def compare(work, sources, tables):
    keys = sources.effects
    inventory = index(read(BASE / 'inventory.tsv'), '内部名')
    latest = index(read(work / 'main/inventory.tsv'), '内部名')
    changed = [[k, r['类型'], inventory.get(k, {}).get('结论', ''), r['结论'], r['理由或待查']]
               for k, r in sorted(latest.items()) if k in keys or inventory.get(k, {}).get('结论') != r['结论']]
    if inventory.keys() - latest.keys():
        raise ValueError('Missing definitions')
    effects = []
    columns = '全部实例 专项目标 专项符合 区域数 召唤物 总段 未归属段 位移实例 终局截断 独立开关与触发'
    for cohort, folder in [('v0.7.0', BASE), ('main', work / 'main'), ('units', work / 'units')]:
        fields = index(read(folder / 'fields.tsv'), '内部名')
        if cohort != 'v0.7.0':
            ids = set(index(read(folder / 'matches.tsv')))
            for callback in sources.handlers('aggregate'):
                callback(cohort, set(ids), deepcopy(fields), deepcopy(tables.rows))
        for name in sorted(keys):
            effects.append([name, inventory[name]['名称'], cohort, *(fields[name][c] for c in columns.split())])
    tables.rows['effects'] = effects
    tables.rows['changes'] = changed
    schema, tables.rows['forms'] = form_changes(work, keys)
    tables.headers['forms'] = schema.split()
    return latest
