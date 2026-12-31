package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Close active evidence and preserve the existing dictionary, optional fields and wire order. */
final class BattleSummary {
  private final BattleRules rules;
  private final BattleInnates innates;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleMarkers markers;
  private final BattleCompletion ending;
  private final BattleChannelEvents channelsIn;
  private final BattleParticlePackets particleInput;
  private final BattleLaunchDispatch launches;
  private final BattleLinkDispatch linksIn;
  private final BattleCopyPackets copiesIn;
  private final BattleRegionDispatch regionsIn;

  BattleSummary(BattleRegistry registry) {
    this.rules = registry.require(BattleRules.class);
    this.innates = registry.require(BattleInnates.class);
    this.input = registry.require(BattleInput.class);
    this.journal = registry.require(BattleJournal.class);
    this.actors = registry.require(BattlePositions.class);
    this.markers = registry.require(BattleMarkers.class);
    this.ending = registry.require(BattleCompletion.class);
    this.channelsIn = registry.require(BattleChannelEvents.class);
    this.particleInput = registry.require(BattleParticlePackets.class);
    this.launches = registry.require(BattleLaunchDispatch.class);
    this.linksIn = registry.require(BattleLinkDispatch.class);
    this.copiesIn = registry.require(BattleCopyPackets.class);
    this.regionsIn = registry.require(BattleRegionDispatch.class);
  }

  Map<String, Object> finish(List<Object> events) throws IOException {
    ending.openBeforeChannels();
    channelsIn.observed(journal, events, rules);
    ending.openBeforeAreas();
    regionsIn.finish();
    particleInput.finish();
    launches.finish();
    ending.openAfterFlights();
    List<Object> tracks = new ArrayList<>();
    for (Path p : actors.paths) tracks.add(p.data);
    Map<String, Object> out = new LinkedHashMap<>();
    ending.origins(out);
    copiesIn.finish();
    ending.transitions(out);
    if (!markers.replicas.isEmpty()) out.put("replicas", markers.replicas);
    if (!markers.phases.isEmpty()) out.put("phases", markers.phases);
    // Append innate names after the existing dictionaries are complete.
    List<Object[]> passives = new ArrayList<>();
    for (BattleInnates.Span s : innates.finish(input.now + 1)) {
      int ability = journal.key(s.key()), state = journal.key(s.modifier());
      if (ability < 0 || state < 0) {
        journal.note("unknownInnate");
        continue;
      }
      journal.add(
          passives,
          s.start(),
          Math.min(input.now + 1, s.end()),
          s.slot(),
          s.hero(),
          s.handle(),
          ability,
          state,
          s.serial(),
          s.count());
    }
    ending.earlyStatuses(out);
    ending.lastTracked();
    ending.lateStatuses(out);
    out.put("version", 1);
    out.put("names", new ArrayList<>(journal.names.keySet()));
    ending.unitRows(out);
    ending.lastRows(out);
    if (!passives.isEmpty()) out.put("innates", passives);
    ending.openAfterInnates();
    ending.visibility();
    ending.beforeConnections(out);
    linksIn.finish(out);
    ending.targetRows(out);
    out.put("casts", journal.casts);
    out.put("regions", journal.regions);
    out.put("flights", journal.flights);
    if (!journal.actions.isEmpty()) out.put("actions", journal.actions);
    out.put("moves", journal.moves);
    out.put("channels", journal.channels);
    out.put("links", journal.links);
    ending.observedMarks(out);
    if (!markers.swaps.isEmpty()) out.put("swaps", markers.swaps);
    out.put("hits", journal.hits);
    out.put("globals", journal.globals);
    out.put("life", actors.life);
    Map<String, Object> audit = new TreeMap<>(journal.diagnostics);
    ending.diagnostic(audit);
    audit.put("unassigned", new ArrayList<>(journal.unknown.values()));
    out.put("paths", tracks);
    out.put("shields", journal.shields);
    out.put("diagnostics", audit);
    return out;
  }
}
