package io.github.fenghanyue.dotareplay;






final class HeroMeepoPanel implements HeroPanel {

  static final HeroMeepoPanel INSTANCE = new HeroMeepoPanel();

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
    if (!("meepo_divided_we_stand".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
