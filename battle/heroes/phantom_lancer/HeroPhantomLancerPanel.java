package io.github.fenghanyue.dotareplay;






final class HeroPhantomLancerPanel implements HeroPanel {

  static final HeroPhantomLancerPanel INSTANCE = new HeroPhantomLancerPanel();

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
    if (!("phantom_lancer_juxtapose".equals(key))) return null;
    if (level == null || level.intValue() < 0) return null;
    if (level.intValue() == 0) return "unlearned";
    return "ready";
  }
}
