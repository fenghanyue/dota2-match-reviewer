package io.github.fenghanyue.dotareplay;






final class HeroOgreMagiPanel implements HeroPanel {

  static final HeroOgreMagiPanel INSTANCE = new HeroOgreMagiPanel();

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
    if (!("ogre_magi_multicast".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
