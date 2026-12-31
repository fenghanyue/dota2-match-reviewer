package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/**
 * Raw packet combat records are observed in Clarity order, before any log rounding or filtering.
 */
final class BattleLogEvents {
  final BattleSubscriptions<CombatHandler> combat;
  final BattleSignal<DeathFlagHandler> deathFlag;
  final BattleRoute<AdditionHandler> addition;
  final BattleRoute<RecordStatusHandler> recordStatus;
  final BattleRoute<SpecialHitHandler> specialHit;
  final BattleRoute<StoreAttackHandler> storeAttack;
  final BattleRoute<UnitDamageHandler> unitDamage;
  final BattleRoute<HealingHandler> healing;
  final BattleRoute<CaptureStatusHandler> captureStatus;
  final BattleSignal<CaptureRelayHandler> captureRelay;
  final BattleSignal<ContactsBeginHandler> contactsBegin;
  final BattleSignal<ContactsEndHandler> contactsEnd;
  final BattleRoute<BeforeContactHandler> beforeContact;

  BattleLogEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    combat = new BattleSubscriptions<>(profile, "combat");
    deathFlag = new BattleSignal<>(profile, "deathFlag");
    addition = new BattleRoute<>(registry, "addition");
    recordStatus = new BattleRoute<>(registry, "recordStatus");
    specialHit = new BattleRoute<>(registry, "specialHit");
    storeAttack = new BattleRoute<>(registry, "storeAttack");
    unitDamage = new BattleRoute<>(registry, "unitDamage");
    healing = new BattleRoute<>(registry, "healing");
    captureStatus = new BattleRoute<>(registry, "captureStatus");
    captureRelay = new BattleSignal<>(profile, "captureRelay");
    contactsBegin = new BattleSignal<>(profile, "contactsBegin");
    contactsEnd = new BattleSignal<>(profile, "contactsEnd");
    beforeContact = new BattleRoute<>(registry, "beforeContact");
  }

  interface CombatHandler {
    void receive(
        int t,
        CombatLogEntry e,
        String type,
        String actor,
        String target,
        String k,
        boolean realActor,
        boolean realTarget);
  }

  void combat(
      int t,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    var entries = this.combat.listeners(type);
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t, e, type, actor, target, k, realActor, realTarget);
      }
    }
  }

  interface DeathFlagHandler {
    boolean receive(Log l, int j, Point p) throws IOException;
  }

  boolean deathFlag(Log l, int j, Point p) throws IOException {
    var entries = this.deathFlag.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(l, j, p)) return true;
      }
    }
    return false;
  }

  interface AdditionHandler {
    void receive(Log l) throws IOException;
  }

  void addition(String sourceKey, Log l) throws IOException {
    var listener = this.addition.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(l);
      }
  }

  interface RecordStatusHandler {
    boolean receive(String type, String k, boolean realTarget);
  }

  boolean recordStatus(String sourceKey, String type, String k, boolean realTarget) {
    var listener = this.recordStatus.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(type, k, realTarget);
      }
    return false;
  }

  interface SpecialHitHandler {
    boolean receive(
        CombatLogEntry e,
        String type,
        String actor,
        String target,
        String k,
        boolean realActor,
        boolean realTarget);
  }

  boolean specialHit(
      String sourceKey,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    var listener = this.specialHit.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(e, type, actor, target, k, realActor, realTarget);
      }
    return false;
  }

  interface StoreAttackHandler {
    void receive(Log log);
  }

  void storeAttack(String sourceKey, Log log) {
    var listener = this.storeAttack.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(log);
      }
  }

  interface UnitDamageHandler {
    boolean receive(String k, boolean realActor);
  }

  boolean unitDamage(String sourceKey, String k, boolean realActor) {
    var listener = this.unitDamage.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k, realActor);
      }
    return false;
  }

  interface HealingHandler {
    boolean receive(String k, boolean realTarget);
  }

  boolean healing(String sourceKey, String k, boolean realTarget) {
    var listener = this.healing.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k, realTarget);
      }
    return false;
  }

  interface CaptureStatusHandler {
    boolean receive(
        String actor, String target, String k, String type, boolean realActor, boolean realTarget);
  }

  boolean captureStatus(
      String sourceKey,
      String actor,
      String target,
      String k,
      String type,
      boolean realActor,
      boolean realTarget) {
    var listener = this.captureStatus.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(actor, target, k, type, realActor, realTarget);
      }
    return false;
  }

  interface CaptureRelayHandler {
    boolean receive(String type, String k, boolean realActor, boolean realTarget);
  }

  boolean captureRelay(String type, String k, boolean realActor, boolean realTarget) {
    var entries = this.captureRelay.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(type, k, realActor, realTarget)) return true;
      }
    }
    return false;
  }

  interface ContactsBeginHandler {
    void receive() throws IOException;
  }

  void contactsBegin() throws IOException {
    var entries = this.contactsBegin.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface ContactsEndHandler {
    void receive() throws IOException;
  }

  void contactsEnd() throws IOException {
    var entries = this.contactsEnd.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface BeforeContactHandler {
    void receive(Log l);
  }

  void beforeContact(String sourceKey, Log l) {
    var listener = this.beforeContact.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(l);
      }
  }
}
