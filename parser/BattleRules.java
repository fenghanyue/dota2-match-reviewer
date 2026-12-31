package io.github.fenghanyue.dotareplay;

import java.util.*;

/**
 * Version-specific exceptions augment individual fields, never infer a successful cast, visibility
 * or damage. -Dreplay.disableRules=k1,k2 (or *) provides a desktop differential test without
 * changing the input DEM.
 */
final class BattleRules {
  static final int RING = 1, BARRIER = 2, BAND = 3, CONE = 4;
  static final int SECONDARY = 256,
      VECTOR = 512,
      TERMINAL = 1024,
      INSTANT = 2048,
      CLIPPED = 4096,
      GLACIER = 8192,
      LAUNCH = 16384,
      CLONE_BUFF = 32768,
      RAY = 65536,
      THREAD = 131072;
  static final int LOG_TARGET = 1, UNIT_ORDER = 2, PROJECTILE = 4, LOG_POINT = 8;
  static final int ENTITY = 1,
      PARTICLE = 2,
      SIZE = 4,
      SPECIAL = 8,
      SUMMON = 16,
      FOLLOW = 32,
      WARNING = 64,
      WAVE = 128;
  private final boolean known;
  private final Set<String> disabled;

  private final ReplayProfile profile;

  record Width(int near, int far) {}

  BattleRules(String build) {
    this(build, ReplayProfile.OFF);
  }

  BattleRules(String build, ReplayProfile profile) {
    this.profile = profile;
    known = ReplayInput.hasSupportedMap(build);
    disabled =
        new HashSet<>(Arrays.asList(System.getProperty("replay.disableRules", "").split(",")));
  }

  boolean known() {
    return known;
  }

  boolean enabled(String key) {
    return known && !disabled.contains("*") && !disabled.contains(key);
  }

  private String supported(String key) {
    return key != null && enabled(key) ? key : null;
  }

  static BattleDefinition of(String key) {
    return BattleProviders.definition(BattleCatalog.owner(key));
  }

  static String connectionSource(String modifier) {
    return BattleProviders.connection(modifier);
  }

  static boolean connectionTarget(String key, String modifier) {
    return of(key).connectionFilter(key, modifier);
  }

  static String channelModifier(String key) {
    return of(key).channelModifier(key);
  }

  static boolean pullMotion(String key, String modifier) {
    return of(key).pull(key, modifier);
  }

  static boolean matches(String resource, String key) {
    return of(key).matches(resource, key);
  }

  String flash(String resource) {
    return supported(BattleProviders.pulse(resource));
  }

  static int radiusPoint(String resource) {
    return BattleProviders.radiusPoint(resource);
  }

  static boolean attached(String resource) {
    return BattleProviders.attached(resource);
  }

  boolean particle(String resource, String key) {
    var owner = of(key);
    try (var scope = profile.owner(owner.owner(), "particle", 1)) {
      return owner.particle(this, resource, key);
    }
  }

  boolean auxiliary(String key, String modifier) {
    return enabled(key) && of(key).auxiliary(key, modifier);
  }

  static boolean impact(String key) {
    return of(key).impact(key);
  }

  static boolean blink(String key) {
    return of(key).blink(key);
  }

  static boolean push(String key) {
    return of(key).push(key);
  }

  boolean axis(String name, double length) {
    var owner = BattleProviders.resourceOwner(name);
    return owner != null && BattleProviders.definition(owner).axis(this, name, length);
  }

  boolean attack(String key, String particle, int speed) {
    return of(key).attack(this, key, particle, speed);
  }

  boolean binding(String name, int owner, int binding) {
    var provider = BattleProviders.resourceOwner(name);
    return provider != null
        && BattleProviders.definition(provider).binding(this, name, owner, binding);
  }

  String talentFlight(String resource, int speed, Collection<Set<String>> talents) {
    var owner = BattleProviders.talent(resource);
    return owner == null
        ? null
        : BattleProviders.definition(owner).talentFlight(this, resource, speed, talents);
  }

  String linear(String resource) {
    return supported(BattleProviders.line(resource));
  }

  static boolean sameCast(String skill, String modifier) {
    return of(skill).sameCast(skill, modifier);
  }

  static boolean mapObject(String ability, String unit, String modifier) {
    return of(ability).mapObject(ability, unit, modifier);
  }

  float candidate(String key, String particle, float x, float y, float z) {
    // A resource can identify a different source than the cast (copied or
    // reflected raw effects). Let the owner of the resource read it first.
    String origin = BattleProviders.measurement(particle);
    if (origin != null && enabled(key)) {
      float result = BattleProviders.definition(origin).measurement(particle, x, y, z);
      if (!Float.isNaN(result)) return result;
    }
    return of(key).candidate(this, key, particle, x, y, z);
  }

  int size(String key, String particle, int expected, float x, float y, float z) {
    var owner = of(key);
    try (var scope = profile.owner(owner.owner(), "size", 1)) {
      return owner.size(this, key, particle, expected, x, y, z);
    }
  }

  Width width(String key, float distance) {
    return enabled(key) ? of(key).width(key, distance) : null;
  }

  static int itemBonus(String name) {
    String owner = BattleProviders.bonusSource(name);
    return owner == null ? 0 : BattleProviders.definition(owner).bonus(name);
  }

  static boolean ward(String unit) {
    return BattleProviders.ward(unit);
  }

  boolean placedWard(String item, String unit) {
    return enabled(item) && of(item).placedWard(item, unit);
  }

  String summon(String unit, String specific) {
    String typed = supported(BattleProviders.summon(specific));
    return typed != null ? typed : supported(BattleProviders.summon(unit));
  }

  String toggleSource(String modifier) {
    return supported(BattleProviders.toggle(modifier));
  }

  boolean selfBuff(String key, String modifier) {
    return enabled(key) && of(key).selfBuff(key, modifier);
  }

  boolean statusChannel(String key) {
    return enabled(key) && of(key).statusChannel(key);
  }

  static boolean direct(String key) {
    return of(key).direct(key);
  }

  static boolean motion(String modifier) {
    return BattleProviders.motion(modifier);
  }

  static boolean control(String modifier) {
    return BattleProviders.control(modifier);
  }

  static int delay(String key) {
    return of(key).delay(key);
  }

  static boolean sameUnit(String log, String entity) {
    if (log == null || entity == null) return false;
    if (entity.equals(log)) return true;
    var owner = BattleProviders.equivalent(entity);
    return owner != null && BattleProviders.definition(owner).sameUnit(entity, log);
  }

  static boolean targetMatches(String log, String actual, int team) {
    return log != null
        && actual != null
        && (sameUnit(log, actual) || ReplayLaneUnits.laneTarget(log, actual, team));
  }

  static boolean samePacketSpawn(String key) {
    return of(key).samePacket(key);
  }

  static boolean initialGroup(String key) {
    return of(key).initialGroup(key);
  }

  int shape(String key) {
    return enabled(key) ? of(key).shape(key) : 0;
  }
}
