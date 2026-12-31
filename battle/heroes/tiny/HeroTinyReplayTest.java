package io.github.fenghanyue.dotareplay;

final class HeroTinyReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    String avalanche = "tiny_avalanche";
    int[] radius = {325, 340, 355, 370};
    float[] scale = {234.00002f, 244.8f, 255.6f, 266.40002f};
    for (int i = 0; i < radius.length; i++) {
      float x = scale[i];
      String name = avalanche + "_lvl" + (4 - i);
      assert rules.size(avalanche, name, radius[i], x, x, x) == radius[i];
      assert rules.size(avalanche, name, radius[(i + 1) % 4], x, x, x) == 0;
      assert rules.size(avalanche, name, radius[i], x, 0, 0) == 0;
      assert rules.size(avalanche, avalanche + "_other", radius[i], x, x, x) == 0;
    }
    {
      String passive = "tiny_grow";
      assert BattleCatalog.passiveUltimates().contains(passive);
      assert "unlearned".equals(ReplayAbilities.ultimateState(passive, 0, 0, false, 0, 0, 0, 0));
      assert "ready".equals(ReplayAbilities.ultimateState(passive, 1, 8, true, 0, 10, 0, 100));
    }
  }
}
