package io.github.fenghanyue.dotareplay;

final class HeroRubickReplayTest {
  public static void main(String[] args) throws Exception {
    assert BattleProviders.definition("rubick").stacks(53, null) == 106;
    assert BattleProviders.definition("rubick")
            .stacks(53, java.util.Set.of("special_bonus_unique_rubick_5"))
        == 106;
    assert BattleProviders.definition("rubick")
            .stacks(53, java.util.Set.of("special_bonus_unique_rubick_curiosity_factor"))
        == 159;
  }
}
