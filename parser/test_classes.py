"""Share exactly matching compiled classes. Always rerun assertions."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

sys.dont_write_bytecode = True
from sources import sources


def compile_tests(work, deps):
    cache = Path(os.getenv('REPLAY_TEST_CACHE') or work).resolve()
    cache.mkdir(mode=0o700, parents=True, exist_ok=True)
    inputs = sources(work, tests=True)
    digest = hashlib.sha256(subprocess.check_output(['javac', '-version'], stderr=subprocess.STDOUT))
    for path in [*inputs, *sorted(deps.glob('*.jar')), Path(__file__)]:
        digest.update(path.name.encode('utf8') + b'\0')
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    target = cache / digest.hexdigest()
    if not target.is_dir():
        with tempfile.TemporaryDirectory(dir=cache) as temp:
            classes = Path(temp) / 'classes'
            argfile = Path(temp) / 'test.args'
            argfile.write_text(''.join(json.dumps(str(p), ensure_ascii=False) + '\n'
                                       for p in inputs), encoding='utf8')
            subprocess.run(['javac', '-proc:none', '--release', '17', '-encoding', 'UTF-8',
                            '-classpath', str(deps / '*'), '-d', classes, '@' + str(argfile)], check=True)
            try:
                classes.rename(target)
            except OSError:
                if not target.is_dir():
                    raise
    return target


if __name__ == '__main__':
    print(compile_tests(Path(sys.argv[1]), Path(sys.argv[2])))
