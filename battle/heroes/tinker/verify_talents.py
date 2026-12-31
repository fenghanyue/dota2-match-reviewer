"""The locked hero page needs an additional hidden ability for unique_tinker_deploy_turrets_knockback."""
from pathlib import Path
from unittest.mock import patch


def verify(build, spec):
    key = "special_bonus_unique_tinker_deploy_turrets_knockback"
    hidden = "0905450436a5f3240e72b33e1c5b0f71ee576635543f2cc92d3d25a06e9c76b5"
    assert spec["hidden"] == [[4646, hidden]]
    row = {"name": key, "name_loc": "+{s:bonus_hidden_field} 部署炮塔击退修补匠", "special_values": []}
    # Indexed in the source's right-first order.
    choices = [{"name": "special_bonus_" + k, "name_loc": name, "special_values": []}
               for k, name in spec["choices"]]
    choices[3] = row
    raw = {"name": "npc_dota_hero_tinker", "abilities": [],
           "talents": [choices[i] for i in (1, 0, 3, 2, 5, 4, 7, 6)]}

    def fetch(path, url, sha, field, identifier):
        if field == "heroes":
            return raw
        assert field == "abilities" and identifier == 4646
        assert sha == hidden and path.name == "skill-4646.json"
        return {"special_values": [{"name": "hidden_field", "bonuses": [{"name": key, "value": 100}]}]}

    read = build["from_feed"]
    with patch.dict(read.__globals__, read=fetch):
        result = read("tinker", spec, Path("."))
        assert result == spec["choices"]
        assert result[3] == ["unique_tinker_deploy_turrets_knockback", "+100 部署炮塔击退修补匠"]
        try:
            read("tinker", {**spec, "hidden": []}, Path("."))
        except ValueError as exc:
            assert key in str(exc)
        else:
            raise AssertionError("Accepted the tree without the hidden ability")
