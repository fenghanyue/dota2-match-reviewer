package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.stringtables.*;

/** Public map units. Keep their clocks and visibility independent of hero observations. */
@UsesEntities
@UsesStringTable("UnitNames")
public final class BattleCreeps {
  private static final String TYPES =
      "CDOTA_BaseNPC_Creep_(Lane|Siege|Neutral)|CDOTA_Unit_(Roshan|Miniboss)";
  @Insert private StringTables tables;
  private final Map<DTClass, Fields> fields = new IdentityHashMap<>();
  private final Map<Entity, Unit> units = new IdentityHashMap<>();
  private final List<Unit> dirty = new ArrayList<>();
  private final ReplayMapTracks tracks = new ReplayMapTracks();
  private final ReplayProfile profile;
  private int previous;

  BattleCreeps(ReplayProfile profile) {
    this.profile = profile;
  }

  // Resolve property paths once per network class, outside the position hot path.
  private static final class Fields {
    final FieldPath cellX,
        cellY,
        vecX,
        vecY,
        hp,
        max,
        life,
        waiting,
        team,
        control,
        ancient,
        definition;

    Fields(Entity e) {
      cellX = e.getFieldPathForName("CBodyComponent.m_cellX");
      cellY = e.getFieldPathForName("CBodyComponent.m_cellY");
      vecX = e.getFieldPathForName("CBodyComponent.m_vecX");
      vecY = e.getFieldPathForName("CBodyComponent.m_vecY");
      hp = e.getFieldPathForName("m_iHealth");
      max = e.getFieldPathForName("m_iMaxHealth");
      life = e.getFieldPathForName("m_lifeState");
      waiting = e.getFieldPathForName("m_bIsWaitingToSpawn");
      team = e.getFieldPathForName("m_iTeamNum");
      control = e.getFieldPathForName("m_iIsControllableByPlayer64");
      ancient = e.getFieldPathForName("m_bIsAncient");
      definition = e.getFieldPathForName("m_iUnitNameStringTableIndex");
    }

    boolean relevant(FieldPath p) {
      return p.equals(cellX)
          || p.equals(cellY)
          || p.equals(vecX)
          || p.equals(vecY)
          || p.equals(hp)
          || p.equals(max)
          || p.equals(life)
          || p.equals(waiting)
          || p.equals(team)
          || p.equals(control)
          || p.equals(ancient)
          || p.equals(definition);
    }
  }

  static int kind(String type, String name, int team, boolean ancient) {
    if (name == null) return -1;
    return team == 4
        ? ReplayNeutralUnits.kind(type, name, team, ancient)
        : ReplayLaneUnits.kind(type, name, team);
  }

  private final class Unit {
    final Entity e;
    final Fields f;
    boolean pending, deleted;
    int definition = -1, side;
    boolean ancient;
    ReplayMapTracks.Track track;

    Unit(Entity e) {
      this.e = e;
      f = fields.computeIfAbsent(e.getDtClass(), c -> new Fields(e));
    }

    void queue() {
      if (!pending) {
        pending = true;
        dirty.add(this);
      }
    }

    int number(FieldPath path) {
      return path == null ? -1 : integer(e.getPropertyForFieldPath(path), -1);
    }

    int coordinate(FieldPath cell, FieldPath vec) {
      int origin = number(cell);
      if (origin < 0 || vec == null) return -1;
      return Math.round(origin * 128f + real(e.getPropertyForFieldPath(vec), Float.NaN));
    }

    void stop(int t) throws IOException {
      if (track != null) {
        track.close(t);
        track = null;
      }
    }

    void update(int t) throws IOException {
      pending = false;
      if (deleted
          || !e.isExistent()
          || !e.isActive()
          || number(f.life) != 0
          || f.waiting == null
          || !Boolean.FALSE.equals(e.getPropertyForFieldPath(f.waiting))) {
        stop(t);
        return;
      }
      int hp = number(f.hp), max = number(f.max), team = number(f.team), id = number(f.definition);
      Number control = f.control == null ? null : e.getPropertyForFieldPath(f.control);
      if (hp <= 0 || max <= 0 || id < 0 || control != null && control.longValue() != 0) {
        stop(t);
        return;
      }
      int x = coordinate(f.cellX, f.vecX), y = coordinate(f.cellY, f.vecY);
      if (x <= 0 || x >= 32768 || y <= 0 || y >= 32768) {
        stop(t);
        return;
      }
      boolean isAncient =
          team == 4
              && f.ancient != null
              && Boolean.TRUE.equals(e.getPropertyForFieldPath(f.ancient));
      if (track == null || definition != id || side != team || ancient != isAncient) {
        stop(t);
        StringTable table = tables.forName("UnitNames");
        if (table == null || !table.hasIndex(id)) return;
        String key = safe(table.getNameByIndex(id));
        int kind = kind(name(e), key, team, isAncient);
        if (kind < 0 || key.length() > 96) return;
        definition = id;
        side = team;
        ancient = isAncient;
        track = tracks.start(e.getHandle(), key, kind, team);
      }
      int percent = Math.max(1, Math.min(100, Math.round(hp * 100f / max)));
      track.sample(previous, t, x, y, percent);
    }
  }

  @OnEntityCreated(classPattern = TYPES)
  public void create(Entity e) {
    Unit u = new Unit(e);
    units.put(e, u);
    u.queue();
  }

  @OnEntityDeleted(classPattern = TYPES)
  public void delete(Entity e) {
    Unit u = units.remove(e);
    if (u != null) {
      u.deleted = true;
      u.queue();
    }
  }

  @OnEntityEntered(classPattern = TYPES)
  public void enter(Entity e) {
    Unit u = units.get(e);
    if (u != null) u.queue();
  }

  @OnEntityLeft(classPattern = TYPES)
  public void leave(Entity e) {
    Unit u = units.get(e);
    if (u != null) u.queue();
  }

  @OnEntityUpdated(classPattern = TYPES)
  public void change(Entity e, FieldPath[] paths, int count) {
    Unit u = units.get(e);
    if (u == null || u.pending) return;
    for (int i = 0; i < count; i++)
      if (u.f.relevant(paths[i])) {
        u.queue();
        break;
      }
  }

  void tick(int t) throws IOException {
    try (var timing = profile.enter("creeps", dirty.size())) {
      for (Unit u : dirty) u.update(t);
    }
    dirty.clear();
    previous = t;
  }

  Map<String, Object> finish(int duration) throws IOException {
    for (Unit u : units.values()) u.stop(duration + 1);
    // Entity callbacks continue during postgame, after the last tick().
    // A deletion then leaves the final in-game track only in this queue.
    for (Unit u : dirty) u.stop(duration + 1);
    return tracks.finish();
  }
}
