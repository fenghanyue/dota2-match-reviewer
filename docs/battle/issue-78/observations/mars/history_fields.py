"""Mars. Isolate the association field added after 5608b4c1."""
import hashlib
import json

# Total, Mars slot, spear, rebuke, arena, SHA-256 of ordered linked hits.
EXPECTED = {
    "9165559999": (312, 8, 40, 33, 18, "83cd832f766a6e00b0d30879e64c26e56e80358837bd0fbd2900110962b1dcc8"),
    "9166189874": (431, 5, 37, 25, 47, "3ce392bb3283c2f0aab0a9b06565d5f3596ced08079d4196832c45adf95d1d6c"),
    "9166799960": (563, 7, 55, 56, 37, "c1e41ec1cba792623ac05342dc4433bb6b3f8ea97fced62a626e907d0e42af9e"),
    "9168079887": (443, 6, 26, 23, 68, "259cf42ceb6ba14620cdf97ef7f6577498c2fc954a070b1efff90732e855cae5"),
    "9166189909": (358, 0, 40, 45, 38, "fd932d6f58f23cbfe0b13ff94d26c7d4b14439b9356dd1e6c7595026cade0bb5"),
    "9168349947": (73, 7, 24, 19, 30, "00d45d8e2c39924c0f7f75f86bea3c509a7f214010b78f16b1d29408568b22a2"),
}
TARGETS = {(mid, "hits") for mid in EXPECTED}


def check(match, field, original, revised, data):
    assert field == "hits"
    count, slot, spear, rebuke, arena, fingerprint = EXPECTED[match]
    assert len(original) == len(revised) == count
    assert data["roster"][slot] == "mars"
    linked = []
    for old, hit in zip(original, revised):
        assert len(old) == len(hit) == 14
        assert old[13] == -1 and old[:13] == hit[:13]
        if hit[13] == -1:
            continue
        assert 0 <= hit[13] < len(data["casts"])
        cast = data["casts"][hit[13]]
        assert cast[0] <= hit[0] and cast[1] == hit[1] and cast[2] == hit[2] == slot
        linked.append(hit)
    assert len(linked) == spear + rebuke + arena
    assert sum(r[1] == "mars_spear" for r in linked) == spear
    assert sum(r[1] == "mars_gods_rebuke" for r in linked) == rebuke
    assert sum(r[1] == "mars_arena_of_blood" for r in linked) == arena
    assert hashlib.sha256(json.dumps(linked, separators=(",", ":")).encode()).hexdigest() == fingerprint
    if match == "9165559999":
        assert data["roster"][3] == "morphling"
        copied = [r for r in revised if r[1] == "mars_spear" and r[2] == 3]
        assert [r[0] for r in copied] == [1442233, 1442733, 1669667, 1682867, 1682967]
        assert all(r[11] == 3 and r[13] == -1 for r in copied)
    return f"hits[13]={len(linked)}"
