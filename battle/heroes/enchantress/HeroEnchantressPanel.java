package io.github.fenghanyue.dotareplay;

final class HeroEnchantressPanel implements HeroPanel {

  static final HeroEnchantressPanel INSTANCE = new HeroEnchantressPanel();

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
    if (!("enchantress_untouchable".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }

  @Override
  public boolean selectUltimate(String key, int index, boolean occupied) {
    return (!occupied || index == 5)
        && "enchantress".equals(BattleCatalog.owner(key))
        && BattleCatalog.ultimate(key);
  }

  @Override
  public String upgrade(boolean present, Number choice) {
    return present ? "active" : "none";
  }
}
