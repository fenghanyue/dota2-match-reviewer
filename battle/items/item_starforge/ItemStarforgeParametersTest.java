package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class ItemStarforgeParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("item_starforge", level) == expected[level + 1]
            : "item_starforge radius level " + level;
    }
    {
      int[] expected = {0, 0, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("item_starforge", level) == expected[level + 1]
            : "item_starforge channel level " + level;
    }
  }
}
