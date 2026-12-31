package io.github.fenghanyue.dotareplay;

final class HeroElderTitanCleaveTest {
  public static void main(String[] args) {
    // 9166599963 has two hit rows keyed by the talent itself after 1,026,467 ms.
    // The key carries no "unique" prefix, so matching only that prefix loses the source.
    String key = "special_bonus_cleave_40";
    assert "elder_titan".equals(BattleCatalog.owner(key));
    assert BattleRules.of(key) == HeroElderTitanDefinition.INSTANCE;
    assert BattleCatalog.owner("special_bonus_cleave_41") == null;
  }
}
