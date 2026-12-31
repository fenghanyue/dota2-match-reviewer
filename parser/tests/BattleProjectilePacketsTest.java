package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.common.proto.CommonNetworkBaseTypes.CMsgVector;
import skadistats.clarity.wire.shared.common.proto.CommonNetworkBaseTypes.CMsgVector2D;

final class BattleProjectilePacketsTest {
  public static void main(String[] args) {
    var p = new ReplayPackets();
    var data = new BattleTestFeed(ReplayProfile.OFF, p.raw);
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var resources =
        new Resources() {
          @Override
          public Entry getEntryForResourceHandle(long handle) {
            return null;
          }
        };
    registry.offer(data.feed);
    var input =
        registry.offer(
            new BattleInput(data.feed, () -> p.lookup, () -> resources, () -> p.strings));
    var launches = registry.offer(new BattleLaunchInput());
    var flying = registry.offer(new BattleLaunchEvents(registry));
    var raw = new BattleProjectilePackets(registry);
    var observed = new ArrayList<Integer>();
    flying.packet.on("fixture", 0, m -> observed.add(m.getHandle()));
    p.table("EntityNames", "npc_dota_hero_fixture", "npc_dota_other");
    var actor = p.unit(21, 0);
    var other = p.unit(22, 1);
    data.roster.heroes[1] = actor;
    input.advance(101, 80);
    var msg =
        CDOTAUserMsg_TE_Projectile.newBuilder()
            .setHandle(33)
            .setMoveSpeed(800)
            .setSource(actor.getHandle())
            .setTarget(other.getHandle())
            .setIsAttack(true)
            .setDodgeable(true)
            .setAbility(224);
    raw.projectile(msg.buildPartial());
    assert observed.equals(List.of(33)) && launches.launches.isEmpty();
    data.clock.active = true;
    raw.projectile(msg.clone().setTarget(16777215).buildPartial());
    raw.projectile(msg.clone().setMoveSpeed(0).buildPartial());
    raw.projectile(msg.clone().setSource(other.getHandle()).buildPartial());
    assert launches.launches.isEmpty();
    raw.projectile(msg.buildPartial());
    assert launches
        .launches
        .get(0)
        .equals(
            new Launch(33, actor.getHandle(), other.getHandle(), 224, 800, "", null, true, true));
    var loc =
        CDOTAUserMsg_TE_ProjectileLoc.newBuilder()
            .setTarget(actor.getHandle())
            .setMoveSpeed(500)
            .setHandle(34)
            .setSource(other.getHandle());
    raw.projectileAt(loc.buildPartial());
    assert launches.launches.size() == 1;
    var origin = CMsgVector.newBuilder().setX(-2.5f).setY(17.125f);
    raw.projectileAt(loc.setSourceLoc(origin).buildPartial());
    assert launches.launches.get(1).origin().equals(new Point(16381.5f, 16401.125f));
    var vector =
        CDOTAUserMsg_CreateLinearProjectile.newBuilder()
            .setEntindex(actor.getIndex())
            .setHandle(35)
            .setDistance(900)
            .setOrigin(origin)
            .setFowRadius(123)
            .setMaxSpeed(801);
    raw.linear(vector.buildPartial());
    raw.linear(vector.setVelocity(CMsgVector2D.newBuilder().setX(0).setY(0)).buildPartial());
    assert launches.starts.isEmpty();
    raw.linear(
        vector
            .setVelocity(CMsgVector2D.newBuilder().setX(8).setY(1.5f))
            .setAcceleration(CMsgVector2D.newBuilder().setX(-5).setY(7))
            .buildPartial());
    assert launches
        .starts
        .get(0)
        .equals(
            new Linear(
                35,
                actor.getHandle(),
                new Point(16381.5f, 16401.125f),
                8,
                1.5f,
                -5,
                7,
                900,
                801,
                123,
                ""));
    var end = CDOTAUserMsg_DestroyLinearProjectile.newBuilder().setHandle(35).buildPartial();
    raw.destroy(end);
    raw.destroy(end);
    assert launches.stops.equals(Set.of(35));
    raw.dodge(
        CDOTAUserMsg_DodgeTrackingProjectiles.newBuilder()
            .setEntindex(other.getIndex())
            .setAttacksOnly(true)
            .buildPartial());
    assert launches.dodges.equals(Map.of(other.getHandle(), true));
    assert observed.equals(Collections.nCopies(5, 33));
    System.out.println(
        "OK native launch packets, missing origin, location precision, destroy and dodge identity");
  }
}
