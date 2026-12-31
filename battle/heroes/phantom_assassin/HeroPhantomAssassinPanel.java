package io.github.fenghanyue.dotareplay;






final class HeroPhantomAssassinPanel implements HeroPanel {

  static final HeroPhantomAssassinPanel INSTANCE = new HeroPhantomAssassinPanel();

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
    if (!("phantom_assassin_coup_de_grace".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
