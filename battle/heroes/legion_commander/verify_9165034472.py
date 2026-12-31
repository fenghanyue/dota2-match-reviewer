"""Match 9165034472. Verify legion_commander against the captured observations."""


def verify(replay):
    events = replay["events"]
    assert replay["heroNames"][6] == "legion_commander"
    assert sum(r[2] == 6 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    assert replay["permanentBuffs"][6] == [["duel_damage", 290]]
    assert any(e[2] == "modifier_stack_event" and e[4:7] == [
        "legion_commander", "modifier_legion_commander_duel_damage_boost", 290] for e in events)
    assert any(e[0] == 7074 and e[2:6] == ["modifier_add", "legion_commander", "windrunner",
        "modifier_legion_commander_intimidate_slow"] and e[9] == "legion_commander_overwhelming_odds" for e in events)
    assert any(e[0] == 7084 and e[2] == "modifier_remove" and e[5] == "modifier_legion_commander_intimidate_slow" for e in events)


def invalid(replay):
    rows = replay["permanentBuffs"].copy()
    rows[6] = [["duel_damage", 289]]
    return {**replay, "permanentBuffs": rows}
