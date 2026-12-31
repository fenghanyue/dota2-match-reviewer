package io.github.fenghanyue.dotareplay;

final class HeroBeastmasterDefinitionTest {
  public static void main(String[] args) {
    // A status link in 9165679765 and 9166429977 names the talent as its ability.
    assert "beastmaster".equals(BattleCatalog.owner("special_bonus_unique_beastmaster_6"));
    assert BattleCatalog.owner("special_bonus_armor_4") == null;
  }
}
