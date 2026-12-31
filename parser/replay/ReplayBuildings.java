package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Building identities and visible tower HP in the same order as the creation stream. */
final class ReplayBuildings {
  final List<Entity> towers = new ArrayList<>(), fountains = new ArrayList<>();
  final List<Object> towerSpec = new ArrayList<>(), fountainSpec = new ArrayList<>();

  void created(Entity e, String type) {
    if (type.equals("CDOTA_BaseNPC_Tower")) towers.add(e);
    else if (type.toLowerCase(Locale.ROOT).contains("fountain")) fountains.add(e);
  }

  List<Object> sample(ReplayEntities raw, ReplayVision vision) {
    if (towerSpec.isEmpty() && !towers.isEmpty())
      for (Entity e : towers)
        towerSpec.add(
            a(
                e.getIndex(),
                coord(e, "X"),
                coord(e, "Y"),
                n(e, "m_iTeamNum"),
                raw.entityKey(e, "unit")));
    if (fountainSpec.isEmpty() && !fountains.isEmpty())
      for (Entity e : fountains)
        if (coord(e, "X") != null)
          fountainSpec.add(
              a(
                  e.getIndex(),
                  coord(e, "X"),
                  coord(e, "Y"),
                  n(e, "m_iTeamNum"),
                  raw.entityKey(e, "unit")));
    List<Object> ts = new ArrayList<>();
    for (Entity e : towers) {
      Number hp = n(e, "m_iHealth");
      if (hp == null) continue;
      ts.add(
          a(
              e.getIndex(),
              coord(e, "X"),
              coord(e, "Y"),
              n(e, "m_iTeamNum"),
              hp,
              n(e, "m_iMaxHealth"),
              vision.visibility(e)));
    }

    return ts;
  }
}
