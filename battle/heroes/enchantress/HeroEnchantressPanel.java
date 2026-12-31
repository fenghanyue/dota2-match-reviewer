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
}
