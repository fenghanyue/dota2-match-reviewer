package io.github.fenghanyue.dotareplay;

final class HeroBristlebackPanel implements HeroPanel {

  static final HeroBristlebackPanel INSTANCE = new HeroBristlebackPanel();

  @Override
  public String readiness(
      String key,
      Number level,
      Number cd,
      boolean indefinite,
      Number charges,
      Number restore,
      Number mana,
      Number cost) {
    if (!("bristleback_warpath".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "bristleback".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }

  @Override
  public String upgrade(boolean present, Number choice) {
    return present ? "active" : "none";
  }
}
