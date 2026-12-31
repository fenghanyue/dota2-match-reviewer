package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class ItemTrustyShovelParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("item_trusty_shovel", level) == expected[level + 1]
            : "item_trusty_shovel channel level " + level;
    }
  }
}
