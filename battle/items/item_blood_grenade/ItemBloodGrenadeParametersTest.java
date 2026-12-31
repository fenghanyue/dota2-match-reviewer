package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class ItemBloodGrenadeParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 300, 300, 300, 300, 300, 300, 300, 300, 300, 300};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("item_blood_grenade", level) == expected[level + 1]
            : "item_blood_grenade radius level " + level;
    }
  }
}
