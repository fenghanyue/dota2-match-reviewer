"""Check the accounting for a child which exits before its own child."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from batch import adopt_browser_processes, finish_browser_processes, replay

command = [sys.executable, '-c', """
import os, time
if os.fork():
    os._exit(0)
begin = time.process_time_ns()
while time.process_time_ns() - begin < 35_000_000:
    pass
os._exit(0)
"""]
adopt_browser_processes()
with TemporaryDirectory() as temp:
    for index in range(2):
        folder = replay(command, str(index), Path(temp))
        data = json.loads((folder / 'time.json').read_bytes())
        assert data['code'] == 0 and data['adopted'] == 1
        assert data['userSeconds'] + data['systemSeconds'] >= .035
        assert finish_browser_processes() == 0
print('PASS both orphaned grandchildren accounted for independently')
