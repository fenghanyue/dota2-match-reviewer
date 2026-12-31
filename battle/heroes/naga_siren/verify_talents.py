"""The locked hero page needs an additional hidden ability for unique_naga_siren_eelskin_evasion."""
from pathlib import Path
from unittest.mock import patch


def verify(build, spec):
    key = "special_bonus_unique_naga_siren_eelskin_evasion"
    hidden = "21c505fc1a441e11991c432c1d7c749e09e46521466bdd7fe60dbc87a72d36bb"
    assert spec["hidden"] == [[1008, hidden]]
    row = {"name": key, "name_loc": "+{s:bonus_hidden_field}% 每个娜迦提供鳗鱼皮闪避", "special_values": []}
    # Indexed in the source's right-first order.
    choices = [{"name": "special_bonus_" + k, "name_loc": name, "special_values": []}
               for k, name in spec["choices"]]
    choices[2] = row
    raw = {"name": "npc_dota_hero_naga_siren", "abilities": [],
           "talents": [choices[i] for i in (1, 0, 3, 2, 5, 4, 7, 6)]}

    def fetch(path, url, sha, field, identifier):
        if field == "heroes":
            return raw
        assert field == "abilities" and identifier == 1008
        assert sha == hidden and path.name == "skill-1008.json"
        return {"special_values": [{"name": "hidden_field", "bonuses": [{"name": key, "value": 3}]}]}

    read = build["from_feed"]
    with patch.dict(read.__globals__, read=fetch):
        result = read("naga_siren", spec, Path("."))
        assert result == spec["choices"]
        assert result[2] == ["unique_naga_siren_eelskin_evasion", "+3% 每个娜迦提供鳗鱼皮闪避"]
        try:
            read("naga_siren", {**spec, "hidden": []}, Path("."))
        except ValueError as exc:
            assert key in str(exc)
        else:
            raise AssertionError("Accepted the tree without the hidden ability")
