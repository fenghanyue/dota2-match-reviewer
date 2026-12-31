package io.github.fenghanyue.dotareplay;

final class HeroDrowRangerPanel implements HeroPanel {

  static final HeroDrowRangerPanel INSTANCE = new HeroDrowRangerPanel();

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
    if (!("drow_ranger_marksmanship".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "drow_ranger".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }

  @Override
  public String upgrade(boolean present, Number choice) {
    return present ? "active" : "none";
  }
}
