import runpy
import unittest
from pathlib import Path


verify = Path(__file__).resolve().parents[2] / 'scripts' / 'verify-assets.py'
check_runtime_assets = runpy.run_path(str(verify))['check_runtime_assets']


class PackagedAssetsTest(unittest.TestCase):
    def test_viewer_and_artwork(self):
        check_runtime_assets([
            'classes.dex', 'assets/library.html', 'assets/library.css', 'assets/library.js',
            'assets/landscape.webp', 'assets/assets/catalog.json', 'assets/assets/map.jpg',
            'assets/assets/minimap/axe.png',
        ], {'map.jpg', 'minimap/axe.png'})

    def test_replay_data_is_not_an_app_asset(self):
        for name in ('raw/match.dem.bz2', 'data/replay.json', 'data/summary.json',
                     'data/sample-card.json', 'data/other.js', 'private.dem.zst',
                     'assets/replay.json', 'assets/raw/match.dem'):
            with self.subTest(name=name), self.assertRaises(ValueError):
                check_runtime_assets(['assets/' + name], set())
