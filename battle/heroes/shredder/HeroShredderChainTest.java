package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** A chain can fly past the fourth network snapshot before CP1 reports contact. */
final class HeroShredderChainTest {
  private static BattleParticles.Particle launch(int time) {
    var p = new BattleParticles.Particle("shredder_timberchain", 15631689, 0);
    p.binding = p.caster;
    p.origin = position(10236, 19833);
    p.axis = position(10536, 20233);
    p.speed = 2200;
    p.created = time;
    return p;
  }

  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    new BattleExport(data.feed, "dota_v7055", registry);
    var input = registry.require(BattleInput.class);
    var events = registry.require(BattleParticleEvents.class);
    var particles = registry.require(BattleParticles.class);
    var journal = registry.require(BattleJournal.class);
    int time = 195967;
    var p = launch(time);
    String owner = events.provider(p.name);
    assert "shredder".equals(owner);
    registry.require(BattleCastIndex.class).recent.add(
        new Cast(145, time, 5800, "shredder_timber_chain", 1, p.caster, 31004, 0, 2, 0, 0,
            p.origin, 0, null, null));
    for (int i = 0; i < 10; i++) {
      input.now = time + i * 33;
      assert !events.advance(owner, 894, p, 5800 + i);
      assert journal.flights.isEmpty();
    }
    input.now = time + 333;
    p.victim = p.caster;
    assert events.advance(owner, 894, p, 5810);
    assert journal.flights.size() == 1 && journal.moves.isEmpty();
    var row = journal.flights.get(0);
    assert row[0].equals(time) && row[1].equals(input.now) && row[6].equals(145);
    assert row[9].equals(894) && row[21].equals(1);
    assert events.advance(owner, 894, p, 5810) && journal.flights.size() == 1;

    var late = launch(200000);
    input.now = late.created + 1200;
    assert !events.advance(owner, 895, late, 5936);
    ++input.now;
    assert events.advance(owner, 895, late, 5937);
    particles.endedParticles.add(896);
    assert events.advance(owner, 896, launch(input.now), 5938);
    assert journal.flights.size() == 1 && journal.moves.isEmpty();
  }
}
