package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;

/** Match-local evidence and event handlers for witch_doctor. */
final class HeroWitchDoctorEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCombatLog logbook;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;
  private final BattleHitEvents damageIn;
  private final BattleLaunchEvents flying;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroWitchDoctorEvents(registry);
  }

  private HeroWitchDoctorEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    logbook = registry.require(BattleCombatLog.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    flying = registry.require(BattleLaunchEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleCycle.class).reset.on("witch_doctor", 0, this::reset);
    registry.require(BattleCycle.class).afterChannels.on("witch_doctor", 10, this::afterChannels);
    registry
        .require(BattleCycle.class)
        .positionsRecorded
        .on("witch_doctor", 10, this::positionsRecorded);
    registry.require(BattleObjectEvents.class).endSerial.on("witch_doctor", 20, this::endSerial);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("witch_doctor", 160, this::beforeStates);
    registry
        .require(BattleCompletion.class)
        .openBeforeAreas
        .on("witch_doctor", 50, this::openBeforeAreas);
    registry
        .require(BattleCompletion.class)
        .lateStatuses
        .on("witch_doctor", 40, this::lateStatuses);
    registry.require(BattleCompletion.class).unitRows.on("witch_doctor", 60, this::unitRows);
    registry.require(BattleLogEvents.class).unitDamage.on("witch_doctor", this::unitDamage);
    registry.require(BattleLogEvents.class).captureRelay.on("witch_doctor", 0, this::captureRelay);
    registry.require(BattleEntityEvents.class).sound.on("witch_doctor", this::sound);
    registry.require(BattleModifierEvents.class).consume.on("witch_doctor", 430, this::consume);
    registry.require(BattleChannelEvents.class).ongoing.on("witch_doctor", this::ongoing);
    registry.require(BattleChannelEvents.class).channelStart.on("witch_doctor", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("witch_doctor", this::close);
    registry.require(BattleChannelEvents.class).mode.on("witch_doctor", this::mode);
    registry.require(BattleUnitEvents.class).identified.on("witch_doctor", this::identified);
    registry.require(BattleUnitEvents.class).spawn.on("witch_doctor", this::spawn);
    registry
        .require(BattleLogEvents.class)
        .contactsBegin
        .on("witch_doctor", 0, this::contactsBegin);
    registry.require(BattleLogEvents.class).contactsEnd.on("witch_doctor", 0, this::contactsEnd);
    registry.require(BattleHitEvents.class).additionalTarget.on("witch_doctor", 0, this::caskRelay);
    registry.require(BattleHitEvents.class).observed.on("witch_doctor", this::observed);
    registry.require(BattleLaunchEvents.class).origin.on("witch_doctor", this::canonicalDeathWard);
    registry.require(BattleLaunchEvents.class).anonymous.on("witch_doctor", -10, this::anonymous);
    registry.require(BattleLaunchEvents.class).afterUpdate.on("witch_doctor", 0, this::afterUpdate);
    registry.require(BattleLaunchEvents.class).launch.on("witch_doctor", this::launch);
    registry.require(BattleParticleEvents.class).pulse.on("witch_doctor", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("witch_doctor", this::advanceParticle);
  }

  private static final String MALEDICT_MOD = "modifier_maledict";
  private static final int MALEDICT_BURST_SOUND = 322147376, MALEDICT_BURST_HIT = 2048;

  private record Maledict(Modifier mod, int from) {}

  private final Map<Integer, Maledict> maledicts = new HashMap<>();
  private final Map<Integer, Integer> maledictSounds = new HashMap<>();

  private boolean exactMaledict(Modifier m, int victimSlot) throws IOException {
    if (!MALEDICT_MOD.equals(m.name())
        || m.isAura()
        || !rules.enabled("witch_doctor_maledict")
        || !"witch_doctor_maledict".equals(input.spell(input.entity(m.ability())))) return false;
    int actor = input.slot(m.caster());
    if (actor < 0 || !"witch_doctor".equals(game.heroName(actor))) return false;
    journal.note("maledictEvidence");
    if (victimSlot >= 0) {
      Object[] row =
          a(
              input.now,
              victimSlot,
              journal.key(m.name()),
              actor,
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key("witch_doctor_maledict"),
              -1,
              m.duration(),
              m.ability(),
              input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
      maledicts.put(m.serial(), new Maledict(m, input.now));
    }
    return true;
  }

  private boolean maledictPulse(Log l, int actor, int target, int victim) {
    if (target < 0
        || actor < 0
        || !"witch_doctor_maledict".equals(l.name())
        || !Objects.equals(maledictSounds.get(victim), l.tick())) return false;
    int owner = handle(game.hero(actor)), matched = 0;
    for (Maledict q : maledicts.values()) {
      Modifier m = q.mod;
      if (m.parent() != victim
          || m.caster() != owner
          || l.time() < q.from
          || (m.duration() > 0 && l.time() > q.from + m.duration() + 70)) continue;
      if (++matched > 1) return false;
    }
    return matched == 1;
  }

  private static final String DEATH_WARD = "witch_doctor_death_ward",
      WARD_UNIT = "npc_dota_" + DEATH_WARD,
      WARD_EFFECT = "modifier_" + DEATH_WARD,
      SWITCHEROO = "witch_doctor_voodoo_switcheroo",
      SWITCHEROO_FORM = "modifier_" + SWITCHEROO,
      SWITCHEROO_SPEED = WARD_EFFECT + "_switcheroo_attackspeed_reduction";
  private final Map<Integer, DeathWardCue> deathWardCues = new LinkedHashMap<>();
  private final Map<Integer, Modifier> wardForms = new LinkedHashMap<>();
  private final List<Object[]> deathWardRows = new ArrayList<>();

  private boolean isWitchDoctorHandle(int handle) {
    int j = input.slot(handle);
    return j >= 0 && "witch_doctor".equals(game.heroName(j));
  }

  private final class DeathWardCue {
    final Modifier effect;
    final Modifier form;
    final int start = input.now, actor, ward, startMask, ownerMask, nominal;
    final Cast cast;
    final Point origin;
    final List<Integer> track = new ArrayList<>();
    int lastX, lastY, lastMask;

    DeathWardCue(Modifier effect, Modifier form, Cast cast, Entity e, Point p) {
      this.effect = effect;
      this.form = form;
      this.cast = cast;
      actor = input.slot(effect.caster());
      ward = handle(e);
      origin = p;
      startMask = lastMask = input.mask(e);
      ownerMask = input.mask(input.entity(effect.caster()));
      lastX = x(p);
      lastY = y(p);
      nominal = form == null ? 0 : form.duration();
    }

    void sample(Entity e) throws IOException {
      Point p = position(e);
      int vis = input.mask(e);
      if (p == null || (lastX == x(p) && lastY == y(p) && lastMask == vis)) return;
      journal.point();
      lastX = x(p);
      lastY = y(p);
      lastMask = vis;
      track.add(input.now);
      track.add(lastX);
      track.add(lastY);
      track.add(lastMask);
    }

    void finish(int end) throws IOException {
      if (end <= start) return;
      while (track.size() >= 4 && track.get(track.size() - 4) >= end)
        track.subList(track.size() - 4, track.size()).clear();
      journal.add(
          deathWardRows,
          start,
          end,
          form == null ? 0 : 1,
          actor,
          ward,
          x(origin),
          y(origin),
          nominal,
          startMask,
          ownerMask,
          track);
    }
  }

  private void updateDeathWards(int tick) throws IOException {
    for (var it = wardForms.values().iterator(); it.hasNext(); ) {
      Modifier m = it.next();
      if (tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) it.remove();
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (SWITCHEROO_FORM.equals(m.name())
          && m.parent() == m.caster()
          && isWitchDoctorHandle(m.caster())
          && !tablesIn.endedMods.contains(m.serial())
          && rules.enabled(SWITCHEROO)
          && DEATH_WARD.equals(input.spell(input.entity(m.ability()))))
        wardForms.put(m.caster(), m);
    }
    // Self-applied ward stun is the observed cease-fire before the
    // dead shell despawns. Enemy crowd control is not this event.
    Set<Integer> disabled = null;
    for (Modifier m : tablesIn.pendingMods)
      if (m.name().equals("modifier_stunned") && m.parent() == m.caster()) {
        DeathWardCue cue = deathWardCues.get(m.parent());
        if (cue != null && cue.effect.ability() == m.ability()) {
          if (disabled == null) disabled = new HashSet<>();
          disabled.add(m.parent());
        }
      }
    for (var it = deathWardCues.values().iterator(); it.hasNext(); ) {
      DeathWardCue d = it.next();
      Channel ch = channelRows.openChannels.get(d.effect.ability());
      if (endedUnit(d.ward)
          || endedUnit(d.effect.caster())
          || tablesIn.endedMods.contains(d.effect.serial())
          || disabled != null && disabled.contains(d.ward)
          || d.form != null
              && (tablesIn.endedMods.contains(d.form.serial())
                  || wardForms.get(d.effect.caster()) != d.form)
          || d.form == null && d.cast != null && (ch == null || ch.cast() != d.cast)) {
        d.finish(input.now);
        it.remove();
      } else d.sample(input.entity(d.ward));
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (!WARD_EFFECT.equals(m.name())
          || !isWitchDoctorHandle(m.caster())
          || tablesIn.endedMods.contains(m.serial())
          || endedUnit(m.parent())) continue;
      Entity ward = input.entity(m.parent());
      if (!WARD_UNIT.equals(input.definition(ward))
          || handle(game.reference(ward, "m_hOwnerEntity")) != m.caster()) continue;
      Point p = position(ward);
      if (p == null) continue;
      Modifier form = wardForms.get(m.caster());
      String ability = input.spell(input.entity(m.ability()));
      Channel ch = channelRows.openChannels.get(m.ability());
      Cast cast = null;
      if (form != null && rules.enabled(SWITCHEROO)) {
        // The hero transform and summon carry the ordinary Death
        // Ward handle. The attack-speed modifier links this exact
        // ward to the separate Switcheroo ability and cast.
        Cast swap = castIndex.closest(SWITCHEROO, m.caster(), 0, 100);
        boolean sameWard = false;
        for (Modifier speed : tablesIn.pendingMods) {
          if (SWITCHEROO_SPEED.equals(speed.name())
              && speed.parent() == m.parent()
              && speed.caster() == m.caster()
              && swap != null
              && speed.ability() == swap.ability()
              && !tablesIn.endedMods.contains(speed.serial())) sameWard = true;
        }
        if (!sameWard
            || Math.abs(swap.tick() - tick) > 2
            || form.ability() != m.ability()
            || !DEATH_WARD.equals(ability)) form = null;
      }
      if (form == null) {
        if (!rules.enabled(DEATH_WARD) || !DEATH_WARD.equals(ability)) continue;
        if (ch != null
            && DEATH_WARD.equals(ch.cast().key())
            && ch.cast().source() == m.caster()
            && Math.abs(ch.cast().tick() - tick) <= 2) cast = ch.cast();
        else {
          Cast prior = castIndex.closest(DEATH_WARD, m.caster(), m.ability(), 100);
          if (prior == null || Math.abs(prior.tick() - tick) > 2) continue;
          // A same-tick start/stop may only expose the unit's own
          // modifier and subsequent self-stun, not an open channel.
        }
      }
      deathWardCues.putIfAbsent(m.parent(), new DeathWardCue(m, form, cast, ward, p));
    }
  }

  private static final String WD_DEATH_WARD = "witch_doctor_death_ward",
      WD_SWITCHEROO = "witch_doctor_voodoo_switcheroo";
  private static final String WD_WARD_UNIT = "npc_dota_witch_doctor_death_ward";

  private record WardFlight(Cast cast, int ward, int prior) {}

  private final Map<Integer, WardFlight> wardFlightOrigins = new HashMap<>();
  private final List<Flight> wardTrail = new ArrayList<>();

  private boolean canonicalDeathWard(Entity unit) {
    return WD_WARD_UNIT.equals(game.unitName(unit));
  }

  private boolean witchDoctor(int j) {
    return j >= 0 && j < game.count() && "witch_doctor".equals(game.heroName(j));
  }

  private void registerWardFlightOrigin(Entity ward, int tick) {
    if (!canonicalDeathWard(ward)) return;
    int j = input.ownerSlot(ward);
    if (!witchDoctor(j)) return;
    int owner = handle(game.hero(j));
    Cast observed = null;
    for (Cast c : castIndex.recent) {
      if (c.slot() != j
          || c.source() != owner
          || Math.abs(c.tick() - tick) > 1
          || !rules.enabled(c.key())
          || !WD_DEATH_WARD.equals(c.key()) && !WD_SWITCHEROO.equals(c.key())) continue;
      if (observed != null) return;
      observed = c;
    }
    if (observed != null)
      wardFlightOrigins.put(ward.getHandle(), new WardFlight(observed, ward.getHandle(), 0));
  }

  private WardFlight wardShot(Launch l) {
    if (!l.attack()) return null;
    WardFlight evidence = wardFlightOrigins.get(l.source());
    if (evidence != null) return evidence;
    // Existing exact summon binding is enough for an ordinary ward
    // even if its initial appearance did not align to the cast packet.
    Area summon = areaRows.active.get(l.source());
    if (summon == null
        || !WD_DEATH_WARD.equals(summon.cast.key())
        || !witchDoctor(summon.cast.slot())
        || !rules.enabled(WD_DEATH_WARD)
        || !canonicalDeathWard(input.entity(l.source()))) return null;
    return new WardFlight(summon.cast, l.source(), 0);
  }

  private boolean nativeWardBounce(Launch l) {
    return !l.attack()
        && l.origin() != null
        && !good(l.source())
        && l.resource().equals("witchdoctor_ward_attack")
        && rules.enabled(WD_DEATH_WARD);
  }

  private Flight wardPredecessor(Launch l) {
    if (!nativeWardBounce(l)) return null;
    Flight found = null;
    for (Flight old : wardTrail) {
      if (!old.launch.resource().equals(l.resource())
          || old.launch.target() == l.target()
          || old.ward == null
          || (old.ward.cast.flags() & 2) == 0) continue;
      Point target = position(input.entity(old.launch.target()));
      // Source-location packets carry a point rather than a caster
      // handle. Require agreement with the PRECEDING target, as well
      // as the timing/position of that independently recorded shot.
      // Never select an enemy by its proximity to the original ward.
      if (target == null
          || l.origin().distance(target) > 42
          || (old.emitted != null && Math.abs(input.now - (int) old.emitted[1]) > 170)
          || l.origin().distance(old.pos) > old.launch.speed() * .14f + 16) continue;
      if (found != null) return null;
      found = old;
    }
    return found;
  }

  // Confirm non-hero relays by the stun's parent, ability and caster.
  // A nearby lane creep or a disappearing projectile is not proof of a hit.
  private int caskRelay(Log l, int actor) {
    int result = 0;
    for (Modifier m : tablesIn.pendingMods) {
      if (!m.name().equals("modifier_stunned")
          || input.slot(m.caster()) != actor
          || input.slot(m.parent()) >= 0
          || !"witch_doctor_paralyzing_cask".equals(input.spell(input.entity(m.ability()))))
        continue;
      if (result != 0 && result != m.parent()) return 0;
      result = m.parent();
    }
    if (result != 0) return result;
    // A lethal bounce can add and remove the stun in one packet, so
    // there is no surviving ActiveModifiers row. Require the paired
    // stun log AND one live dart to the matching unit on that team.
    boolean stun = false;
    for (Log event : logbook.logs)
      if (event.tick() == l.tick()
          && event.time() == l.time()
          && "modifier_stunned".equals(event.name())
          && event.type().equals("modifier_add")
          && Objects.equals(event.actor(), l.actor())
          && Objects.equals(event.target(), l.target())) stun = true;
    if (!stun) return 0;
    for (Tracking tr : travel.tracking.values()) {
      Entity dest = input.entity(tr.launch.target());
      if (tr.actor != actor
          || tr.name != journal.key(l.name())
          || tr.target >= 0
          || dest == null
          || !BattleRules.targetMatches(
              l.target(), game.unitName(dest), integer(n(dest, "m_iTeamNum"), 0))) continue;
      if (result != 0 && result != tr.launch.target()) return 0;
      result = tr.launch.target();
    }
    return result;
  }

  private void reset() {
    maledicts.clear();
    maledictSounds.clear();
    deathWardCues.clear();
    wardForms.clear();
    wardFlightOrigins.clear();
    wardTrail.clear();
  }

  private void afterChannels() {
    maledictSounds.clear();
  }

  private void positionsRecorded(int t) throws IOException {
    for (int h : tablesIn.deleted) wardFlightOrigins.remove(h);
  }

  private void endSerial(int serial) {
    maledicts.remove(serial);
  }

  private void beforeStates(int tick) throws IOException {
    updateDeathWards(tick);
  }

  private void openBeforeAreas() throws IOException {
    for (Channel ch : channelRows.openChannels.values())
      if (DEATH_WARD.equals(ch.cast().key())
          && isWitchDoctorHandle(ch.cast().source())
          && input.now >= ch.start())
        journal.add(
            journal.channels,
            ch.start(),
            input.now + 1,
            ch.cast().id(),
            ch.normal(),
            ch.cast().ability(),
            0,
            0,
            -3);
  }

  private void lateStatuses(Map<String, Object> out) throws IOException {
    for (DeathWardCue ward : deathWardCues.values()) ward.finish(input.now + 1);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (!deathWardRows.isEmpty()) out.put("deathWards", deathWardRows);
  }

  private boolean unitDamage(String k, boolean realActor) {
    return k.equals("witch_doctor_paralyzing_cask");
  }

  private boolean captureRelay(String type, String k, boolean realActor, boolean realTarget) {
    return type.equals("modifier_add") && "modifier_stunned".equals(k) && !realTarget && realActor;
  }

  private void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    // This Source 2 event is emitted on the affected unit for the
    // actual extra pulse. Neither the half-second DoT nor a zero-damage
    // scheduled pulse emits it. Scope the observed hash to supported builds.
    if (m.getSoundeventHash() != MALEDICT_BURST_SOUND || !rules.enabled("witch_doctor_maledict"))
      return;
    int target = handle(input.index(m.getSourceEntityIndex()));
    if (input.slot(target) >= 0) maledictSounds.put(target, ctx.getTick());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return exactMaledict(m, j);
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (DEATH_WARD.equals(ch.cast().key())
        && isWitchDoctorHandle(ch.cast().source())
        && !awake(input.entity(ch.cast().source()))) channelsIn.channelEnd(id);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    channelRows.openChannels.put(
        id,
        new Channel(
            DEATH_WARD.equals(k) && isWitchDoctorHandle(c.source()) ? input.now : c.time(),
            c,
            normal,
            null,
            input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private void identified(String unit, Entity e, int handle, int tick) {
    registerWardFlightOrigin(e, tick);
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    Cast c = castIndex.closest(ability, owner.getHandle(), 0, 2000);
    if (c == null || BattleRules.samePacketSpawn(ability) && c.tick() != tick) return;
    int life = 0;
    Area z =
        areaRows.begin(
            c,
            handle,
            0,
            Math.max(c.time(), input.now),
            life,
            position(e),
            BattleRules.ENTITY | BattleRules.SUMMON);
    if (specific != null) z.bindingName = journal.key(specific);
    areaRows.active.put(handle, z);
  }

  private Map<Integer, List<Object[]>> pulses;

  private void contactsBegin() throws IOException {
    pulses = maledictSounds.isEmpty() ? null : new HashMap<>();
  }

  private void contactsEnd() throws IOException {
    if (pulses != null)
      for (List<Object[]> rows : pulses.values()) {
        // The hit attached to the pulse usually arrives before the
        // ordinary DoT when both share one packet. Exact timestamp
        // ties do not identify a damage amount: preserve both original
        // damage rows and emit just one cue with unknown amount.
        rows.sort(Comparator.comparingInt(r -> (int) r[0]));
        Object[] first = rows.get(0);
        if (rows.size() > 1 && first[0].equals(rows.get(1)[0])) {
          first = first.clone();
          first[9] = 0;
          journal.add(journal.hits, first);
        }
        first[12] = (int) first[12] | MALEDICT_BURST_HIT;
      }
    pulses = null;
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
    Point p = position(input.entity(victim));
    if (p != null) {
      int id = journal.key(l.name());
      journal.add(
          journal.hits,
          l.time(),
          id,
          actor,
          target,
          l.mask(),
          p.ix(),
          p.iy(),
          l.tick(),
          victim,
          l.amount(),
          l.category(),
          input.slot(l.owner()),
          l.flags(),
          -1);
      if (pulses != null && maledictPulse(l, actor, target, victim))
        pulses
            .computeIfAbsent(victim, x -> new ArrayList<>())
            .add(journal.hits.get(journal.hits.size() - 1));
      if (BattleRules.direct(l.name())) {
        Tracking candidate = null;
        for (Tracking tr : travel.tracking.values()) {
          if (tr.name != id
              || tr.actor != actor
              || tr.launch.target() != victim
              || tr.pos.distance(p) > Math.max(275, tr.launch.speed() * .18)) continue;
          if (candidate != null) {
            candidate = null;
            break;
          }
          candidate = tr;
        }
        if (candidate != null) {
          candidate.impact = l.time();
          journal.hits.get(journal.hits.size() - 1)[13] = candidate.castId;
        }
      }
    }
  }

  private String anonymous(Launch l) {
    return l.attack() && wardFlightOrigins.containsKey(l.source()) ? "witch_doctor" : null;
  }

  private void afterUpdate() throws IOException {
    wardTrail.removeIf(
        f ->
            input.now - f.from > 3000 || f.emitted != null && input.now - (int) f.emitted[1] > 170);
  }

  private void launch(
      Launch l, String k, Entity source, Entity dest, Point p, int actor, int target)
      throws IOException {
    if (dest == null || p == null || position(dest) == null) {
      journal.note("missingEndpoints");
      return;
    }
    actor = flying.actor(l, actor);
    if (actor == -2) return;
    Cast c = null;
    WardFlight ward = wardShot(l);
    Flight previousWard = wardPredecessor(l);
    if (previousWard != null)
      ward =
          new WardFlight(previousWard.ward.cast, previousWard.ward.ward, previousWard.launch.id());
    if (ward != null) {
      c = ward.cast;
      k = c.key();
      actor = c.slot();
    } else if (nativeWardBounce(l)) {
      // No unique predecessor. The recorded origin and recipient
      // still describe a real projectile; do not attach it to a
      // guessed caster, ward, or earlier cast.
      k = WD_DEATH_WARD;
    } else if (!l.attack()) {
      String bounce =
          l.origin() != null && l.source() == 0 && l.ability() == 0
              ? rules.talentFlight(l.resource(), l.speed(), castIndex.talents.values())
              : null;
      if (bounce != null) {
        // The talent identifies the effect, not a particular
        // active cast or the hero who owned the previous target.
        k = bounce;
      } else if (k != null) c = castIndex.closest(k, l.source(), l.ability(), 3500);
      else c = matchResource(l.resource(), l.source(), 6000);
      if (c != null) {
        k = c.key();
        if (!good(l.source()) || l.source() == c.source()) actor = c.slot();
      }
      if (k == null) k = rules.linear(l.resource());
      if (k == null) {
        journal.unknown("trackingNoSpell", l.resource(), game.unitName(source));
        return;
      }
    } else if (actor < 0) return;
    int vis = input.mask(source) & input.mask(dest);
    if (travel.tracking.size() > 4096 || travel.tracking.containsKey(l.id())) {
      journal.note("trackingReuse");
      return;
    }
    // A targeted projectile with the very same ability and actor is
    // stronger evidence than an order, including a missing log target.
    if (c != null
        && !good(c.target())
        && l.source() == c.source()
        && l.ability() == c.ability()
        && Math.abs(c.time() - input.now) <= 70
        && good(l.ability())) {
      Object[] row = journal.casts.get(c.id());
      if ((int) row[16] == 0) {
        Point aim = position(dest);
        row[3] = target;
        row[7] = l.target();
        row[16] = BattleRules.PROJECTILE;
        row[17] = x(aim);
        row[18] = y(aim);
        row[19] = Math.max(c.time(), input.now);
      } else if ((int) row[7] != l.target()) {
        row[3] = -1;
        row[7] = 0;
        row[16] = -1;
        row[17] = 0;
        row[18] = 0;
      }
    }
    Flight track = new Flight(l, p, actor, target, c == null ? -1 : c.id(), journal.key(k), vis);
    track.ward = ward;
    travel.tracking.put(l.id(), track);
    if (previousWard != null) {
      travel.tracking.remove(previousWard.launch.id(), previousWard);
      previousWard.nativeArrival(p, input.mask(input.entity(previousWard.launch.target())));
      wardTrail.remove(previousWard);
    }
    if (ward != null && wardTrail.size() < 256) wardTrail.add(track);
  }

  private final class Flight extends Tracking {
    WardFlight ward;

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroWitchDoctorEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "witch_doctor", journal, m, p, j, k, cast, id, vis, at);
      path.at(at, p, vis, false);
    }

    void truncate() throws IOException {
      finish(input.now + 1, 5);
    }

    @Override
    boolean advance() throws IOException {
      Entity dest = input.entity(launch.target());
      Point end = position(dest);
      Boolean dodge = launchData.dodges.get(launch.target());
      boolean dodged = dodge != null && launch.dodgeable() && (!dodge || launch.attack());
      int reason = 0;
      if (impact > from) reason = 4;
      else if (dodged) reason = 2;
      else if (end == null
          || tablesIn.deleted.contains(launch.target())
          || input.now - from > 15000) reason = 3;
      else {
        double length = pos.distance(end), step = (input.now - last) * launch.speed() / 1000d;
        if (step >= length) {
          pos = end;
          reason = 1;
        } else if (length > 0)
          pos =
              new Point(
                  (float) (pos.x() + (end.x() - pos.x()) * step / length),
                  (float) (pos.y() + (end.y() - pos.y()) * step / length));
        path.at(input.now, pos, input.mask(dest), false);
        last = input.now;
      }
      if (reason == 0) return false;
      if (input.now > from) finish(reason == 4 ? impact : input.now, reason);
      return true;
    }

    void publish(int end, int reason) throws IOException {
      if (ward != null)
        emitted =
            a(
                from,
                end,
                name,
                actor,
                target,
                1,
                castId,
                launch.source(),
                launch.target(),
                launch.id(),
                origin.ix(),
                origin.iy(),
                launch.speed(),
                path.data,
                visibility,
                reason,
                launch.ability(),
                ward.ward,
                ward.prior);
      else
        emitted =
            a(
                from,
                end,
                name,
                actor,
                target,
                launch.attack() ? 0 : 1,
                castId,
                launch.source(),
                launch.target(),
                launch.id(),
                origin.ix(),
                origin.iy(),
                launch.speed(),
                path.data,
                visibility,
                reason,
                launch.ability());
      journal.add(journal.flights, emitted);
    }

    void nativeArrival(Point destination, int destinationMask) throws IOException {
      if (input.now < from) return;
      // Point-blank legs can be emitted and complete within one
      // packet. Keep the real hop without creating a visible frame.
      path.at(input.now, destination, destinationMask, false);
      if (emitted == null) finish(input.now, 1);
      else {
        emitted[1] = input.now;
        emitted[15] = 1;
      }
    }
  }

  private Cast matchResource(String res, int source, int window) {
    String known = rules.linear(res);
    Cast result = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window || (good(source) && source != c.source())) continue;
      if (!c.key().equals(known) && !BattleRules.matches(res, c.key())) continue;
      if (result != null && (result.source() != c.source() || result.time() == c.time()))
        return null;
      if (result == null) result = c;
    }
    return result;
  }

  private void pulse(Particle p, String skill) throws IOException {
    if (p.origin == null || good(p.binding)) return;
    if (p.rx <= 0) return;
    Cast cast = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > 3000
          || !c.key().equals(skill)
          || good(p.caster) && p.caster != c.source()
          || good(p.owner) && p.owner != c.source()) continue;
      if (!confirmedPoint(c, p.origin)) continue;
      if (cast != null) {
        journal.note("ambiguousFlash");
        return;
      }
      cast = c;
    }
    if (cast == null || !markers.flashes.add(cast.id())) return;
    p.used = true;
    // Rubick's temporary stacks can expire between launch and impact.
    int at = Math.max(cast.time(), input.now), base = traits.radius(cast);
    float measured = rules.candidate(skill, p.name, p.rx, p.ry, p.rz), expected = base;
    float size = rules.size(skill, p.name, base, p.rx, p.ry, p.rz);
    int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL;
    if (size > 0) proof |= BattleRules.SIZE;
    journal.add(
        journal.regions,
        at,
        at,
        cast.id(),
        0,
        p.origin.x(),
        p.origin.y(),
        size,
        0,
        0,
        proof,
        at,
        List.of(),
        List.of(),
        0,
        at,
        0,
        0,
        0,
        at,
        -1,
        measured,
        expected,
        input.now,
        input.now,
        cast.clickError(p.origin));
  }

  private void particleStart(int id, Particle p) throws IOException {
    String instant = rules.flash(p.name);
    if (instant != null) {
      particlesIn.pulse(instant, p, instant);
      return;
    }
    // Some auras attach to an entity without a separate CP0. Their
    // positions must not count as independent center measurements.
    boolean attached = p.origin == null && BattleRules.attached(p.name);
    if (attached) {
      Area parent = areaRows.active.get(p.owner);
      if (parent == null
          || !rules.enabled(parent.cast.key())
          || !rules.particle(p.name, parent.cast.key())) return;
      p.origin = parent.center;
    }
    if (p.origin == null) return;
    Area chosen = null;
    for (Area z : areaRows.active.values()) {
      Cast c = z.cast;
      if (attached && z.parent != p.owner) continue;
      if (!rules.particle(p.name, c.key())) continue;
      if (p.caster != c.source() && p.owner != z.parent && p.binding != z.parent) {
        // A few stationary effects carry no owner handle. Require
        // an unambiguous, co-located, newly created thinker of the
        // same ability. Never relax a conflicting explicit owner.
        if (good(p.caster)
            || good(p.binding)
            || good(p.owner)
            || Math.abs(input.now - z.from) > 100
            || (z.evidence & BattleRules.ENTITY) == 0) continue;
      }
      if (z.center != null ? !z.center.near(p.origin) : !confirmedPoint(c, p.origin)) continue;
      if (chosen != null) {
        journal.note("ambiguousParticle");
        return;
      }
      chosen = z;
    }
    if (chosen == null) {
      // No thinker. Only a CP0 matching one of the actual actor's
      // candidate points can supply a center. Never trust CP1 alone.
      if (p.rx <= 0 || !good(p.caster)) return;
      Cast candidate = null;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (input.now - c.time() > 3000
            || c.source() != p.caster
            || !rules.particle(p.name, c.key())
            || !confirmedPoint(c, p.origin)) continue;
        int r = rules.size(c.key(), p.name, traits.radius(c), p.rx, p.ry, p.rz);
        if (r == 0) continue;
        if (candidate != null) {
          journal.note("ambiguousPoint");
          return;
        }
        candidate = c;
      }
      if (candidate != null) {
        // A late particle can miss the activation window while the
        // real thinker already occupies this point. Never draw both.
        for (Area z : areaRows.active.values())
          if (z.cast == candidate && z.center != null && z.center.near(p.origin)) {
            journal.note("duplicatePoint");
            return;
          }
        chosen =
            areaRows.begin(candidate, 0, 0, candidate.time(), 0, p.origin, BattleRules.PARTICLE);
        chosen.observed = Math.max(candidate.time(), input.now);
        areaRows.particleAreas.put(id, chosen);
      }
    }
    if (chosen == null) return;
    Area z = chosen;
    if (!attached
        && z.residual < 0
        && z.center != null
        && z.center.near(p.origin)
        && (z.evidence & BattleRules.ENTITY) != 0
        && ((z.evidence & BattleRules.PARTICLE) == 0 || (z.evidence & BattleRules.LAUNCH) != 0))
      z.residual = Math.round(z.center.distance(p.origin) * 1000);
    if (z.center == null) {
      z.center = p.origin;
      z.observed = Math.max(input.now, z.from);
    }
    z.evidence |= BattleRules.PARTICLE;
    int expected = traits.radius(z.cast);
    int r = rules.size(z.cast.key(), p.name, expected, p.rx, p.ry, p.rz);
    float measured = rules.candidate(z.cast.key(), p.name, p.rx, p.ry, p.rz);
    if (expected > 0 && measured > 0 && (z.measured == 0 || r > 0 && z.radius == 0)) {
      z.measured = measured;
      z.expected = expected;
    }
    if (r > 0) {
      if (r != z.cast.radius()) z.evidence |= BattleRules.SPECIAL;
      p.used = true;
      if (z.radius == 0) z.radiusAt = Math.max(z.from, input.now);
      z.radius = r;
      z.evidence |= BattleRules.SIZE;
      if (rules.enabled(z.cast.key())
          && BattleRules.impact(z.cast.key())
          && input.now - z.from > 100
          && !p.name.endsWith("_pre")) z.evidence |= BattleRules.TERMINAL;
    }
  }

  private boolean advanceParticle(int id, Particle p, int tick) throws IOException {
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
  }

  private boolean confirmedPoint(Cast c, Point p) {
    if (p == null) return false;
    for (Order o : commands.orders)
      if (o.type() == 5
          && o.source() == c.source()
          && o.key().equals(c.key())
          && o.tick() <= c.tick()
          && c.tick() - o.tick() <= ORDER_TICKS
          && p.near(o.point())) return true;
    return false;
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
