import copy
import unittest

from history import fixtures, report


class GyrocopterHistoryTest(unittest.TestCase):
    def setUp(self):
        self.skills = {"gyrocopter_call_down"}
        self.actor = "gyrocopter"
        self.left = {
            "names": ["gyrocopter_call_down", self.actor, "other"],
            "casts": [[100, 0, -1] + [0] * 20 + [1, 2], [101, 0] + [0] * 18],
            "hits": [[103, 0] + [0] * 12, [104, 2] + [0] * 12],
        }
        self.right = copy.deepcopy(self.left)
        self.right["names"] = ["other", "gyrocopter_call_down", self.actor]
        for row in self.right["casts"] + self.right["hits"]:
            row[1] = (row[1] + 1) % 3
        self.right["casts"][0][23] = 2

    def test_registered_samples(self):
        self.assertEqual(len(fixtures()), 7)

    def test_symbols(self):
        result = report(self.left, self.right, "casts", self.skills)
        self.assertFalse(result["originalComparison"])
        self.assertTrue(result["actorNamesResolved"])
        self.assertEqual(result["gyrocopter"], 2)
        self.assertTrue(report(self.left, self.right, "hits", self.skills)["originalComparison"])

    def test_cast_identity(self):
        for column in [0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 14, 19, 20, 21, 22, 23, 24]:
            with self.subTest(column=column):
                altered = copy.deepcopy(self.right)
                altered["casts"][0][column] = 0 if column in (1, 23) else 77
                with self.assertRaises(AssertionError):
                    report(self.left, altered, "casts", self.skills)

    def test_order_and_count(self):
        for action in ("reverse", "drop", "double"):
            with self.subTest(action=action):
                altered = copy.deepcopy(self.right)
                rows = altered["casts"]
                if action == "reverse":
                    rows.reverse()
                elif action == "drop":
                    rows.pop()
                else:
                    rows.append(rows[0])
                with self.assertRaises(AssertionError):
                    report(self.left, altered, "casts", self.skills)

    def test_unrelated_cells_are_counted(self):
        self.right["hits"].append(self.right["hits"][-1])
        result = report(self.left, self.right, "hits", self.skills)
        self.assertFalse(result["originalComparison"])
        self.assertFalse(result["actorNamesResolved"])
        self.assertEqual(result["onlyHistorical"], {})
        self.assertEqual(result["only13d3fb0"], {"other": 1})

    def test_invalid_name_and_wrong_hit(self):
        for column in (1, 3, 4, 5, 6, 7, 8, 9, 12, 13):
            altered = copy.deepcopy(self.right)
            altered["hits"][0][column] = -1 if column == 1 else 99
            with self.assertRaises(AssertionError):
                report(self.left, altered, "hits", self.skills)


if __name__ == "__main__":
    unittest.main()
