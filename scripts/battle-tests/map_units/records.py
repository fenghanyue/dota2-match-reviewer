"""Private observations, local contributions and deterministic column assembly."""
from collections import defaultdict
from copy import deepcopy
from dataclasses import dataclass, field

from .tables import SCHEMA, write


@dataclass
class Evidence:
    mid: str
    current: dict = None
    previous: dict = field(default_factory=dict)
    original: bool = False
    proof: dict = field(default_factory=dict)
    shots: dict = field(default_factory=dict)
    fact: object = None
    targets: set = field(default_factory=set)
    notes: dict = field(default_factory=dict)


class Result:
    def __init__(self):
        self.rows = defaultdict(list)
        self.parts = []

    def add(self, table, row):
        self.rows[table].append(row)

    def part(self, table, offset, values):
        self.parts.append((table, offset, values))


def observe(callback, evidence):
    output = Result()
    callback(deepcopy(evidence), output)
    return output


class Tables:
    def __init__(self):
        self.headers = dict(SCHEMA)
        self.rows = {name: [] for name in SCHEMA}
        self.active = {}

    def merge(self, result):
        for name, rows in result.rows.items():
            self.rows[name].extend(rows)
        for name, offset, values in result.parts:
            self.part(name, offset, values)

    def part(self, name, offset, values):
        row = self.active.setdefault(name, {})
        for column, value in enumerate(values, offset):
            if column in row:
                raise ValueError(f'Duplicate output column {name} {column}')
            row[column] = value

    def finish_match(self):
        for name, row in self.active.items():
            columns = range(len(self.headers[name]))
            if set(columns) != row.keys():
                raise ValueError(f'Incomplete output row {name}')
            self.rows[name].append([row[i] for i in columns])
        self.active.clear()

    def save(self, directory):
        if self.active:
            raise ValueError('Unclosed match row')
        directory.mkdir(parents=True, exist_ok=True)
        for name, columns in self.headers.items():
            write(directory, name, ' '.join(columns), self.rows[name])
