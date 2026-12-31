package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class ItemTpscrollParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("item_tpscroll", level) == expected[level + 1]
            : "item_tpscroll channel level " + level;
    }
  }
}
