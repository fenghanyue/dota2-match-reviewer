package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.*;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Read every occurrence of the requested projectile numbers, including
 * positional launches and reused numbers. Do not ask the parser who cast it. */
@UsesEntities
@UsesStringTable("EntityNames")
public final class WardPackets {
  @Insert private Entities entities;
  @Insert private StringTables tables;
  private final Set<Integer> ids = new HashSet<>();
  private Entity rules, players;
  private int start = -1, initial;
  private boolean finished;

  private record Shot(int id, int source, int target, int ability, int speed,
                      boolean attack, boolean position) {}

  private final List<Shot> launches = new ArrayList<>();
  private final Set<Integer> created = new HashSet<>(), deleted = new HashSet<>();
  private final Map<Integer, Integer> births = new HashMap<>();

  @OnEntityCreated
  public void create(Entity e) {
    if (name(e).endsWith("GamerulesProxy")) rules = e;
    if (name(e).equals("CDOTA_PlayerResource")) players = e;
    created.add(e.getHandle());
  }

  @OnEntityDeleted
  public void remove(Entity e) {
    deleted.add(e.getHandle());
  }

  @OnMessage(CDOTAUserMsg_TE_Projectile.class)
  public void launch(CDOTAUserMsg_TE_Projectile m) {
    if (ids.contains(m.getHandle()))
      launches.add(new Shot(m.getHandle(), m.getSource(), m.getTarget(), m.getAbility(),
          m.getMoveSpeed(), m.getIsAttack(), false));
  }

  @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
  public void located(CDOTAUserMsg_TE_ProjectileLoc m) {
    if (ids.contains(m.getHandle()))
      launches.add(new Shot(m.getHandle(), m.getSource(), m.getTarget(), 0,
          m.getMoveSpeed(), m.getIsAttack(), true));
  }

  private Entity live(int h) {
    if (deleted.contains(h) || h <= 0 || h >= 16777215) return null;
    Entity e = entities.getByHandle(h);
    return e != null && e.getHandle() == h && e.isExistent() ? e : null;
  }

  private String unit(Entity e) {
    if (e == null) return "-";
    StringTable names = tables.forName("EntityNames");
    for (String field : List.of("m_pEntity.m_nameStringTableIndex",
        "m_pEntity.m_nameStringableIndex", "m_iUnitNameStringTableIndex")) {
      int index = integer(n(e, field), -1);
      if (index < 0 || names == null || !names.hasIndex(index)) continue;
      String key = names.getNameByIndex(index);
      if (key != null && key.startsWith("npc_")) return key;
    }
    return name(e);
  }

  private String coordinate(Entity e, String axis) {
    Float f = coord(e, axis);
    return f == null ? "-" : Integer.toString(Math.round(f));
  }

  private void emit(Shot s, int tick, int ms) {
    Entity source = live(s.source), target = live(s.target);
    int owner = integer(n(source,"m_hOwnerEntity"), -1);
    int player = integer(n(source,"m_iPlayerID"), -1);
    int team = integer(n(source,"m_iTeamNum"), -1);
    StringJoiner candidates = new StringJoiner(",");
    boolean heroAttack = false;
    for (int i = 0; i < 10; i++) {
      int h = integer(n(players,"m_vecPlayerTeamData." + SHORT[i] + ".m_hSelectedHero"), -1);
      if (h == s.source) heroAttack = true;
      Entity hero = live(h);
      if (hero == null) continue;
      int p = integer(n(hero,"m_iPlayerID"), -1);
      int side = integer(n(hero,"m_iTeamNum"), -1);
      if (h == owner || p == player && player >= 0 && team == side && (side == 2 || side == 3))
        candidates.add(h + "/" + unit(hero) + "/" + p + "/" + side);
    }
    var row = new StringJoiner("\t");
    for (Object value : List.of(tick, ms, s.id, s.source, s.target, s.ability, s.speed,
        s.attack ? 1 : 0, s.position ? 1 : 0, coordinate(source,"X"), coordinate(source,"Y"),
        unit(source), unit(target), owner, player, team, heroAttack ? 1 : 0,
        births.getOrDefault(s.source, -1), candidates.length() == 0 ? "-" : candidates.toString()))
      row.add(value.toString());
    System.out.println(row);
  }

  @OnTickEnd
  public void tick(Context c, boolean synthetic) {
    try {
      for (int h : created) births.put(h, c.getTick());
      for (int h : deleted) births.remove(h);
      if (finished || rules == null || players == null ||
          real(n(rules,"m_pGameRules.m_flGameStartTime"),0) <= 0) return;
      int paused = integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0);
      if (start < 0) {
        start = c.getTick();
        initial = paused;
      }
      if (real(n(rules,"m_pGameRules.m_flGameEndTime"),0) > 0) finished = true;
      if (launches.isEmpty()) return;
      int ms = (int)Math.round((c.getTick()-start-paused+initial)*(double)c.getMillisPerTick());
      for (Shot shot : launches) emit(shot, c.getTick(), ms);
    } finally {
      created.clear();
      deleted.clear();
      launches.clear();
    }
  }

  public static void main(String[] args) throws Exception {
    var observer = new WardPackets();
    for (int i = 1; i < args.length; i++) observer.ids.add(Integer.parseInt(args[i]));
    if (observer.ids.isEmpty()) throw new IllegalArgumentException("Expected DEM and projectile IDs");
    try (var raw = new MappedFileSource(args[0])) {
      new SimpleRunner(raw).runWith(observer);
    }
    if (!observer.finished || System.out.checkError())
      throw new IOException("Incomplete ward packet observation");
  }
}
