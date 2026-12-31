"""Summarize Witch Doctor battle-layer evidence from a directory of real exports."""
from pathlib import Path
import runpy

if __name__ == '__main__':
    runpy.run_path(str(Path(__file__).resolve().parents[1] / 'battle/heroes/witch_doctor/audit/corpus.py'), run_name='__main__')
