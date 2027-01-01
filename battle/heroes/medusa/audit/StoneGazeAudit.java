package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/** Independent test observer. Read both ends of a server serial, including
 * enemy effects and clone handles outside the selected-hero aura feed. */
@UsesEntities
@UsesStringTable("ModifierNames")
public final class StoneGazeAudit {
  private static final String SELF = "modifier_medusa_stone_gaze";
  private record Effect(int serial, int target, int caster, int button, int duration, String kind) {}
  private record Sample(Effect effect, boolean added) {}

  @Insert private StringTables tables;
  @Insert private Entities entities;
  private final Map<Integer, Effect> slots = new HashMap<>();
  private final Set<Integer> dead = new HashSet<>();
  private final List<Sample> samples = new ArrayList<>();
  private Entity rules, players;
  private int first = -1, pauseBase;
  private boolean done;

  @OnEntityCreated
  public void created(Entity e) {
    if (name(e).endsWith("GamerulesProxy")) rules = e;
    if ("CDOTA_PlayerResource".equals(name(e))) players = e;
  }

  @OnStringTableClear
  public void reset() {
    slots.clear();
    dead.clear();
    samples.clear();
  }

  @OnStringTableEntry("ActiveModifiers")
  public void update(StringTable table, int index, String label,
      skadistats.clarity.protobuf.ByteString raw) throws IOException {
    if (done) return;
    var entry = raw == null || raw.isEmpty() ? null : CDOTAModifierBuffTableEntry.parseFrom(raw);
    boolean active = entry != null
        && entry.getEntryType() == DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE;
    Effect old = slots.get(index);
    if (old != null) {
      if (active && entry.getSerialNum() == old.serial && entry.getParent() == old.target) return;
      samples.add(new Sample(slots.remove(index), false));
    }
    if (!active) return;
    StringTable names = tables.forName("ModifierNames");
    int id = entry.getModifierClass();
    if (names == null || id < 0 || !names.hasIndex(id)) return;
    String kind = names.getNameByIndex(id);
    if (!SELF.equals(kind) && !(SELF + "_stone").equals(kind)) return;
    Effect effect = new Effect(entry.getSerialNum(), entry.getParent(), entry.getCaster(),
        entry.getAbility(), (int) Math.round(1000.0 * entry.getDuration()), kind);
    slots.put(index, effect);
    samples.add(new Sample(effect, true));
  }

  private int selected(int handle) {
    for (int j = 0; j < 10; j++) {
      String field = "m_vecPlayerTeamData." + SHORT[j] + ".m_hSelectedHero";
      if (integer(n(players, field), -1) == handle) return j;
    }
    return -1;
  }

  private String entityClass(int handle) {
    Entity e = handle > 0 && handle < 16777215 ? entities.getByHandle(handle) : null;
    return e == null ? "-" : name(e);
  }

  @OnTickEnd
  public void tick(Context context, boolean synthetic) {
    try {
      if (done || players == null || real(n(rules, "m_pGameRules.m_flGameStartTime"), 0) <= 0) return;
      int paused = integer(n(rules, "m_pGameRules.m_nTotalPausedTicks"), 0);
      if (first < 0) {
        first = context.getTick();
        pauseBase = paused;
      }
      done = real(n(rules, "m_pGameRules.m_flGameEndTime"), 0) > 0;
      if (samples.isEmpty() && slots.isEmpty()) return;
      int ms = (int) Math.round((context.getTick() - first - paused + pauseBase)
          * (double) context.getMillisPerTick());
      for (Effect e : slots.values()) {
        if (dead.contains(e.serial)) continue;
        var hp = n(entities.getByHandle(e.target), "m_iHealth");
        if (hp != null && hp.intValue() > 0) continue;
        dead.add(e.serial);
        System.out.println(context.getTick() + " hp " + ms + " " + e.serial + " " + e.target
            + " " + (hp == null ? "gone" : hp.intValue()));
      }
      for (Sample sample : samples) {
        Effect e = sample.effect;
        System.out.println(context.getTick() + " " + (sample.added ? "+" : "-")
            + " " + ms + " " + selected(e.target) + " " + e.kind + " " + e.serial + " "
            + e.target + " " + e.caster + " " + e.button + " " + e.duration + " "
            + selected(e.caster) + " " + entityClass(e.target) + " " + entityClass(e.button));
      }
    } finally {
      samples.clear();
    }
  }

  public static void main(String[] args) throws Exception {
    var reader = new StoneGazeAudit();
    try (var source = new MappedFileSource(args[0])) {
      new SimpleRunner(source).runWith(reader);
    }
    if (!reader.done || System.out.checkError()) throw new IOException("Incomplete gaze evidence");
  }
}
