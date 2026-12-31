package io.github.fenghanyue.dotareplay;






final class HeroRikiPanel implements HeroPanel {

  static final HeroRikiPanel INSTANCE = new HeroRikiPanel();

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
    if (!("riki_backstab".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
