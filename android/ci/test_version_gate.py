import unittest
from version_gate import Version, decision, parse

def v(name,code):
    return Version(name,code,tuple(map(int,name.split("."))))

class ReleaseGateTest(unittest.TestCase):
    def test_same_tag_is_build_only(self):
        base=v("0.1.0",1)
        self.assertFalse(decision(base,[base])[0])

    def test_update_requires_both_version_fields(self):
        base=v("0.1.0",1)
        self.assertTrue(decision(v("0.2.0",2),[base])[0])
        for candidate in [v("0.2.0",1),v("0.1.0",2),v("0.0.10",5)]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                decision(candidate,[base])

    def test_semver_and_max_code(self):
        releases=[v("0.1.0",1),v("0.10.0",4),v("0.9.1",5)]
        with self.assertRaises(ValueError):
            decision(v("0.11.0",5),releases)
        self.assertTrue(decision(v("0.11.0",6),releases)[0])

    def test_missing_baseline_fails_closed(self):
        with self.assertRaises(ValueError):
            decision(v("0.1.0",1),[])

    def test_manifest(self):
        valid='<manifest xmlns:android="http://schemas.android.com/apk/res/android" android:versionName="1.2.3" android:versionCode="42"/>'
        self.assertEqual(parse(valid),v("1.2.3",42))
        for bad in [valid.replace("1.2.3","1.02.3"),valid.replace("1.2.3","1.2"),valid.replace("42","0")]:
            with self.subTest(bad=bad),self.assertRaises(ValueError):
                parse(bad)

if __name__ == "__main__":
    unittest.main()

