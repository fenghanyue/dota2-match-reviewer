package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class ItemBloodslingerParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 300, 300, 300, 300, 300, 300, 300, 300, 300, 300};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("item_bloodslinger", level) == expected[level + 1]
            : "item_bloodslinger radius level " + level;
    }
  }
}
