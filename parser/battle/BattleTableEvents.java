package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Raw table messages before replacement, after replacement and on deletion. */
final class BattleTableEvents {
  final BattleRoute<RawHandler> raw;
  final BattleRoute<EarlyHandler> early;
  final BattleRoute<RefreshHandler> refresh;
  final BattleRoute<ForgetHandler> forget;
  final BattleRoute<BirthHandler> birth;
  final BattleRoute<EndedHandler> ended;
  final BattleRoute<MotionClosedHandler> motionClosed;
  final BattleRoute<WithoutAbilityHandler> withoutAbility;
  final BattleRoute<LiveHandler> live;
  final BattleRoute<MotionOriginHandler> motionOrigin;
  final BattleRoute<EndAtHandler> endAt;

  BattleTableEvents(BattleRegistry registry) {
    raw = new BattleRoute<>(registry, "raw");
    early = new BattleRoute<>(registry, "early");
    refresh = new BattleRoute<>(registry, "refresh");
    forget = new BattleRoute<>(registry, "forget");
    birth = new BattleRoute<>(registry, "birth");
    ended = new BattleRoute<>(registry, "ended");
    motionClosed = new BattleRoute<>(registry, "motionClosed");
    withoutAbility = new BattleRoute<>(registry, "withoutAbility");
    live = new BattleRoute<>(registry, "live");
    motionOrigin = new BattleRoute<>(registry, "motionOrigin");
    endAt = new BattleRoute<>(registry, "endAt");
  }

  interface RawHandler {
    void receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  void raw(String sourceKey, String k, CDOTAModifierBuffTableEntry entry) {
    var listener = this.raw.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(k, entry);
      }
  }

  interface EarlyHandler {
    boolean receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  boolean early(String sourceKey, String k, CDOTAModifierBuffTableEntry entry) {
    var listener = this.early.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k, entry);
      }
    return false;
  }

  interface RefreshHandler {
    boolean receive(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old);
  }

  boolean refresh(
      String sourceKey, int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    var listener = this.refresh.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(id, k, entry, old);
      }
    return false;
  }

  interface ForgetHandler {
    void receive(Modifier old);
  }

  void forget(String sourceKey, Modifier old) {
    var listener = this.forget.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(old);
      }
  }

  interface BirthHandler {
    void receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  void birth(String sourceKey, String k, CDOTAModifierBuffTableEntry entry) {
    var listener = this.birth.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(k, entry);
      }
  }

  interface EndedHandler {
    void receive(Modifier old);
  }

  void ended(String sourceKey, Modifier old) {
    var listener = this.ended.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(old);
      }
  }

  interface MotionClosedHandler {
    void receive(Modifier old, Motion motion);
  }

  void motionClosed(String sourceKey, Modifier old, Motion motion) {
    var listener = this.motionClosed.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(old, motion);
      }
  }

  interface WithoutAbilityHandler {
    boolean receive(String k);
  }

  boolean withoutAbility(String sourceKey, String k) {
    var listener = this.withoutAbility.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k);
      }
    return false;
  }

  interface LiveHandler {
    void receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  void live(String sourceKey, String k, CDOTAModifierBuffTableEntry entry) {
    var listener = this.live.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(k, entry);
      }
  }

  interface MotionOriginHandler {
    void receive(Modifier mod);
  }

  void motionOrigin(String sourceKey, Modifier mod) {
    var listener = this.motionOrigin.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(mod);
      }
  }

  interface EndAtHandler {
    int receive(Object[] link, Modifier exact, int tick);
  }

  int endAt(String sourceKey, Object[] link, Modifier exact, int tick) {
    var listener = this.endAt.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(link, exact, tick);
      }
    return (int) link[0];
  }
}
