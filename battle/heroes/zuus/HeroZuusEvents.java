package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;

/** Match-local evidence and event handlers for zuus. */
final class HeroZuusEvents {
    private final BattleInput input;
    private final BattleJournal journal;
    private final BattleCombatLog logbook;
    private final BattleStatusInput tablesIn;
    private final BattleFeed game;
    private final BattleRules rules;
    private final BattleParticles effects;

    static void install(BattleRegistry registry) {
        new HeroZuusEvents(registry);
    }

    private HeroZuusEvents(BattleRegistry registry) {
        input=registry.require(BattleInput.class);
        journal=registry.require(BattleJournal.class);
        logbook=registry.require(BattleCombatLog.class);
        tablesIn=registry.require(BattleStatusInput.class);
        game=registry.require(BattleFeed.class);
        rules=registry.require(BattleRules.class);
        effects=registry.require(BattleParticles.class);
        registry.require(BattleCycle.class).reset.on("zuus",0,this::reset);
        registry.require(BattleLogEvents.class).combat.on("zuus",0,this::combat);
        registry.require(BattleCycle.class).afterActions.on("zuus",0,this::afterActions);
        registry.require(BattleCycle.class).beforeLogs.on("zuus",0,this::lightningHands);
    }

    // A normal cast and a Shard proc both deal Arc Lightning damage. Only
    // attribute a proc when the first bolt is bound to the two real heroes
    // of a simultaneous attack. Bounces and hand casts keep their own facts.
    private void lightningHands(int tick) throws IOException {
        if (strikes.isEmpty() || !rules.enabled("zuus_lightning_hands")) return;
        for (Log l:logbook.logs) {
            if (!"zuus_arc_lightning".equals(l.name()) || !l.type().equals("damage") || (l.flags()&512)==0 ||
                    !l.realActor() || !l.realTarget() || l.tick()!=tick) continue;
            int j=input.slot(l.actor()),victim=input.slot(l.target());
            if (j<0 || victim<0 || j==victim) continue;
            int source=handle(game.hero(j)),target=handle(game.hero(victim));
            if (!good(source) || !good(target) || !game.hasUpgrade(source,false)) continue;
            int attacks=0,bolts=0,events=0;
            for (Strike strike:strikes) if (strike.type==2 && strike.time==l.time() &&
                    strike.source==j && strike.target==victim) attacks++;
            if (attacks!=1) continue;
            for (Log event:logbook.logs) if ("zuus_arc_lightning".equals(event.name()) && l.actor().equals(event.actor())) events++;
            if (events!=1) continue;
            for (Particle p:effects.particles.values()) if (p.age==0 && p.caster==source && p.binding==source &&
                    p.victim==target && p.name.equals("zuus_arc_lightning_head")) bolts++;
            if (bolts!=1) continue;
            Entity button=input.findButton(game.hero(j),"zuus_lightning_hands");
            if (button==null || integer(n(button,"m_iLevel"),0)<=0) continue;
            for (Modifier m:tablesIn.modifiers.values()) if (m.parent()==source && m.caster()==source &&
                    m.ability()==handle(button) && m.name().equals("modifier_zuus_lightning_hands")) {
                journal.add(journal.actions,l.time(),journal.key("zuus_lightning_hands"),j,source,m.ability(),2,victim,tick,0);
                break;
            }
        }
    }
    private record Strike(int time,int source,int target,int type) {}
    private final List<Strike> strikes=new ArrayList<>();
    private void reset() {
        strikes.clear();
    }
    private void combat(int t,CombatLogEntry e,String type,String actor,String target,String k,boolean realActor,boolean realTarget) {
        if (game.active() && e.hasValue()) {
            if (type.equals("damage") && realActor && realTarget && e.getValue()>0 && strikes.size()<1024) {
                int kind=k==null && e.hasDamageCategory() && e.getDamageCategory()==1?2:0;
                if (kind!=0) strikes.add(new Strike(input.logTime(e),input.slot(actor),input.slot(target),kind));
            }
        }

    }
    private void afterActions(int tick) throws IOException {
        strikes.clear();
    }
}
