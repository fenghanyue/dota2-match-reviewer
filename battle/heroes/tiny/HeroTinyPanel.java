package io.github.fenghanyue.dotareplay;






final class HeroTinyPanel implements HeroPanel {

  static final HeroTinyPanel INSTANCE = new HeroTinyPanel();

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
    if (!("tiny_grow".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
