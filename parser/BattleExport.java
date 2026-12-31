package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import java.io.IOException;
import java.nio.ByteOrder;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.processor.stringtables.StringTables;
import skadistats.clarity.processor.stringtables.UsesStringTable;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/**
 * Optional battle stream. All times here are elapsed game milliseconds.
 * Read entity state only after the complete packet, never at order time.
 * The original combat log (including its arrival ticks) stays untouched.
 * See docs/BATTLE_REPLAY.md for the wire columns and evidence flags.
 */
@UsesResources @UsesEntities @UsesStringTable("UnitNames")
public final class BattleExport {
    @Insert private Entities entities;
    @Insert private Resources resources;
    @Insert private StringTables tables;
    private final BattleFeed game;
    private final BattleRules rules;
    private final BattleInnates innates=new BattleInnates();

    private static final String VS="vengefulspirit", VS_MISSILE=VS+"_magic_missile",
        VS_WAVE=VS+"_wave_of_terror", VS_SWAP=VS+"_nether_swap", VS_SHADOW=VS+"_command_aura",
        VS_UNIT="CDOTA_Unit_Hero_VengefulSpirit", VS_SHADOW_MOD="modifier_vengefulspirit_hybrid_special";
    private int vsSlot=-1;
    private record VengePosition(Point point,int mask) {}
    private final Map<Integer,VengePosition> vsPrevious=new HashMap<>();
    private final List<VengeSwap> vsSwaps=new ArrayList<>();
    private record VengeSwap(Cast cast,int target,VengePosition source,VengePosition dest) {}

    private boolean vsSpell(String k) {
        return VS_MISSILE.equals(k) || VS_WAVE.equals(k) || VS_SWAP.equals(k);
    }
    private boolean vsBody(int j) {
        return j>=0 && j<game.count() && VS.equals(game.heroName(j));
    }
    private Replica vsCopy(int handle) {
        Replica r=copies.get(handle);
        return r!=null && VS_SHADOW.equals(r.skill)?r:null;
    }
    private boolean vsExchange(Point from,Point to,Point a,Point b) {
        return from!=null&&to!=null&&a!=null&&b!=null&&from.distance(to)>=24&&
            from.distance(b)<=72&&to.distance(a)<=72;
    }
    private int vsSource(Log l,int victim) {
        if (!VS.equals(l.actor())||!vsSpell(l.name())||(l.flags()&(1|32|256))!=32) return 0;
        int found=0;
        for (Replica r:copies.values()) {
            int h=r.birth.parent();
            Entity u=input.entity(h);
            if (!VS_SHADOW.equals(r.skill)||!awake(u)) continue;
            int ability=handle(input.findButton(u,l.name()));
            if (!good(ability)) continue;
            boolean nativeCast=false;
            for (Launch m:launchData.launches) if (m.source()==h && m.ability()==ability) nativeCast=true;
            for (Linear m:launchData.starts) if (m.source()==h && VS_WAVE.equals(l.name()) &&
                    VS_WAVE.equals(rules.linear(m.resource()))) nativeCast=true;
            VengePosition old=vsPrevious.get(h),other=vsPrevious.get(victim);
            if (VS_SWAP.equals(l.name())&&old!=null&&other!=null&&
                vsExchange(old.point,other.point,position(u),position(input.entity(victim)))) nativeCast=true;
            if (!nativeCast) continue;
            if (found!=0&&found!=h) return 0;
            found=h;
        }
        return found;
    }
    private boolean vsMissileStun(Modifier m,int tick) throws IOException {
        if (vsSlot<0 || m.isAura() || m.duration()<=0 ||
                !("modifier_stunned".equals(m.name())||("modifier_"+VS_MISSILE).equals(m.name())) ||
                !VS_MISSILE.equals(input.spell(input.entity(m.ability()))) || !rules.enabled(VS_MISSILE)) return false;
        int target=input.slot(m.parent()),actor=input.slot(m.caster());
        if (target<0 || (!vsBody(actor)&&vsCopy(m.caster())==null)) return false;
        timedLink(m,target,vsSlot,VS_MISSILE,tick);
        return true;
    }
    private void queueVengeSwap(Cast c,int j) {
        if (j<0||!rules.enabled(c.key())||c.source()==c.target()||!good(c.ability())||
            (c.flags()&(1|128|256))!=0||!vsBody(c.slot())&&vsCopy(c.source())==null) return;
        VengePosition a=vsPrevious.get(c.source()),b=vsPrevious.get(c.target());
        if (a!=null&&b!=null&&a.point.distance(b.point)>=24)
            vsSwaps.add(new VengeSwap(c,j,a,b));
    }
    private void updateVengeSwaps(int tick) throws IOException {
        if (vsSlot<0) return;
        for (var it=vsSwaps.iterator();it.hasNext();) {
            VengeSwap s=it.next();
            Cast c=s.cast;
            if (tick-c.tick()>2||input.now-c.time()>100||input.slot(c.target())!=s.target||
                !vsBody(c.slot())&&vsCopy(c.source())==null) {it.remove();continue;}
            Entity src=input.entity(c.source()),dest=input.entity(c.target());
            Point a=position(src),b=position(dest);
            if (!vsExchange(s.source.point,s.dest.point,a,b)) continue;
            int at=Math.max(input.now,c.time()),vis=s.source.mask&s.dest.mask&input.mask(src)&input.mask(dest);
            journal.add(journal.moves,at,at,c.id(),c.slot(),x(s.source.point),y(s.source.point),x(a),y(a),vis,c.source());
            journal.add(journal.moves,at,at,c.id(),s.target,x(s.dest.point),y(s.dest.point),x(b),y(b),vis,c.target());
            if (c.slot()>=0) actors.instantCuts.add(c.slot());
            actors.instantCuts.add(s.target);
            it.remove();
        }
        vsPrevious.clear();
        for (int j=0;j<game.count();j++) rememberVenge(game.hero(j));
        for (Replica r:copies.values()) if (VS_SHADOW.equals(r.skill)) rememberVenge(input.entity(r.birth.parent()));
    }
    private void rememberVenge(Entity e) {
        if (!awake(e)||integer(n(e,"m_iHealth"),0)<=0) return;
        Point p=position(e);
        if (p!=null) vsPrevious.put(handle(e),new VengePosition(p,input.mask(e)));
    }
    private static final String AM_BLINK="antimage_blink", MANA_VOID="antimage_mana_void";
    private static final String WEAVER_LAPSE="weaver_time_lapse", WEAVER_ALLY="weaver_time_lapse_ally",
        WEAVER_SHUKUCHI="weaver_shukuchi", WEAVER_SWARM="weaver_the_swarm",
        WEAVER_SHUKUCHI_MOD="modifier_weaver_shukuchi", WEAVER_SWARM_MOD="modifier_weaver_swarm_debuff";

    private static final String SKELETON_WALK="clinkz_wind_walk", BURNING_ARMY="clinkz_burning_army",
        BARRAGE="clinkz_burning_barrage", SHRED_ARMOR="modifier_clinkz_infernal_shred_armor_piercing",
        SKELETON_ARCHER="npc_dota_clinkz_skeleton_archer", WALK_STATE="modifier_"+SKELETON_WALK;
    // Shukuchi and Skeleton Walk can start with a fade before the server
    // sets the invisible unit-state bit. True sight is separate.
    private static final long UNIT_INVISIBLE=1L<<7;
    private record Stealth(Modifier modifier,int start,int slot,Cast walk) {}
    private final Map<Integer,Stealth> stealth=new HashMap<>();
    private final Map<Integer,Integer> shredTargets=new LinkedHashMap<>();
    private final List<Log> barrageDamage=new ArrayList<>();

    private static final String DZ_POISON="dazzle_poison_touch", DZ_GRAVE="dazzle_shallow_grave",
        DZ_WAVE="dazzle_shadow_wave", DZ_PROJECTION="dazzle_nothl_projection", DZ_END=DZ_PROJECTION+"_end",
        DZ_REALM="dazzle_through_the_realm", DZ_SOUL="modifier_"+DZ_PROJECTION+"_soul_debuff",
        DZ_BODY="modifier_"+DZ_PROJECTION+"_physical_body_debuff", DZ_RETURN="modifier_"+DZ_PROJECTION+"_projectile_return",
        DZ_SHIFT="modifier_"+DZ_REALM, DZ_HIT_MOD="modifier_"+DZ_POISON;
    private static final int DZ_UNBOUND=1<<19,DZ_HEAL=1<<20,DZ_TOUCH=1<<21;
    private final Map<Integer,DazzleProjection> dazzleLive=new LinkedHashMap<>();
    private final List<Object[]> dazzleProjection=new ArrayList<>();
    private final Map<Long,Integer> dazzleTouch=new HashMap<>();
    private boolean dazzleRoster;
    private static final String UD_TOMB="undying_tombstone", UD_RIP="undying_soul_rip";
    private static final String UD_BUNKER="modifier_undying_tombstone_bunker";
    private static final int UD_RIP_HEAL=32768;
    private static boolean bunkerModifier(String k) {
        return UD_BUNKER.equals(k)||(UD_BUNKER+"_friendly").equals(k);
    }
    private final List<Object[]> deathTombs=new ArrayList<>();
    private final int[] aegis = new int[10];

    private final List<Object[]> heroMarks=new ArrayList<>(),swaps=new ArrayList<>();
    private final Set<Integer> groundShields=new HashSet<>();
    private final Set<Integer> triggered=new HashSet<>();

    private final BattleInput input;
    private final BattleJournal journal;
    private final BattlePositions actors;
    private final BattleCommands commands=new BattleCommands();
    private final BattleCastIndex castIndex;
    private final BattleCombatLog logbook=new BattleCombatLog();
    private final BattleStatusInput tablesIn=new BattleStatusInput();
    private final BattleLaunchInput launchData=new BattleLaunchInput();

    BattleExport(BattleFeed game,String build){
        this.game=game;
        rules=new BattleRules(build,game.profile);
        input=new BattleInput(game,()->entities,()->resources,()->tables);
        journal=new BattleJournal(input);
        actors=new BattlePositions(journal);
        castIndex=new BattleCastIndex(input,game);
    }
    void talent(int slot,String skill){castIndex.talent(slot,skill);}

    @OnMessage(CDOTAUserMsg_SpectatorPlayerUnitOrders.class)
    public void order(Context ctx,CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
        if (!game.active()) return;
        if (kezSlot>=0 && !o.getQueue()) for (int i=0;i<Math.min(o.getUnitsCount(),64);i++) {
            if (input.slot(handle(input.index(o.getUnits(i))))==kezSlot)
                kezAttack=o.getOrderType()==4?handle(input.index(o.getTargetIndex())):0;
        }
        if (!baneLive.isEmpty()&&o.getOrderType()==4&&!o.getQueue()&&o.getUnitsCount()<=64) {
            int target=handle(input.index(o.getTargetIndex()));
            for (int i=0;i<o.getUnitsCount();i++) {
                int source=handle(input.index(o.getUnits(i)));
                if (good(source)&&good(target)&&nightmareAttacks.size()<1024)
                    nightmareAttacks.put(source,new Order(ctx.getTick(),source,0,null,4,target,null,o.getSequenceNumber()));
            }
        }
        // A move, stop, attack or queued order also invalidates the hint.
        if (o.getUnitsCount()>64) Arrays.fill(commands.pendingAim,null);
        else for (int i=0;i<o.getUnitsCount();i++) {
            int j=input.slot(handle(input.index(o.getUnits(i))));
            if (j>=0) commands.pendingAim[j]=null;
        }
        if (o.getOrderType()<5 || (o.getOrderType()>11 && o.getOrderType()!=20 && o.getOrderType()!=26 && o.getOrderType()!=30 && o.getOrderType()!=40) || !o.hasAbilityId()) return;
        Entity a=input.index(o.getAbilityId());
        String k=input.spell(a);
        if (k==null || o.getOrderType()==26 && (!LICK.equals(k) || !rules.enabled(k))) return;
        Point pos=o.hasPosition() ? world(o.getPosition().getX(),o.getPosition().getY()) : null;
        for (int i=0;i<Math.min(64,o.getUnitsCount());i++) {
            Entity source=input.index(o.getUnits(i));
            if (source==null) continue;
            // Alternative cast mode is a private button change, not a successful Nightmare.
            if (o.getOrderType()==40 && (!NIGHTMARE.equals(k) || !rules.enabled(k))) continue;
            if (o.getOrderType()==20 || o.getOrderType()==40) {
                if (commands.autoOrders.size()<1024) commands.autoOrders.merge(handle(a),handle(source),(first,last)->first.equals(last)?first:0);
                continue;
            }
            if (commands.orders.size()>=4096) commands.orders.removeFirst();
            Order order=new Order(ctx.getTick(),handle(source),handle(a),k,o.getOrderType(),
                handle(input.index(o.getTargetIndex())),pos,o.getSequenceNumber());
            commands.orders.addLast(order);
            int j=input.slot(order.source());
            if (j>=0 && o.getUnitsCount()==1 && !o.getQueue() && (order.type()==5 || order.type()==6)
                    && !k.startsWith("item_")) commands.pendingAim[j]=order;
        }
    }

    // Keep successful autocast changes and independently observed passives
    // out of the spell/item cast ledger. Orders alone are never rendered.
    private record Transfer(int time,int target,int amount) {}
    private record Strike(int time,int source,int target,int type) {}
    private final List<Transfer> transfers=new ArrayList<>();
    private final List<Strike> strikes=new ArrayList<>();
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
            for (Particle p:particles.values()) if (p.age==0 && p.caster==source && p.binding==source &&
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
    // Roshan shares Linken's particle. Require a ready item entering
    // cooldown, equipped by the protected hero, in the very same packet.
    private static final String SPHERE_CLASS="CDOTA_Item_Sphere";
    private final Set<Integer> readySpheres=new HashSet<>(),spentSpheres=new HashSet<>();
    private final Set<Integer> sphereEffects=new LinkedHashSet<>();
    @OnEntityUpdated(classPattern=SPHERE_CLASS)
    public void sphereChanged(Entity e,FieldPath[] paths,int count) {
        int id=e.getHandle();
        float cd=real(n(e,"m_fCooldown"),-1);
        if (cd==0) readySpheres.add(id);
        else if (readySpheres.remove(id) && cd>0 && game.active()) spentSpheres.add(id);
    }
    private boolean sphereOnHero(int owner,int item) {
        for (Modifier m:tablesIn.modifiers.values())
            if (m.parent()==owner && m.caster()==owner && m.ability()==item && "modifier_item_sphere".equals(m.name()))
                return true;
        return false;
    }
    private void blocks(int tick) throws IOException {
        for (int owner:sphereEffects) {
            int j=input.slot(owner),chosen=0;
            if (j<0 || spentSpheres.isEmpty()) continue;
            for (int i=0;i<6;i++) {
                Entity item=game.reference(game.hero(j),"m_hItems."+SHORT[i]);
                int id=handle(item);
                if (!spentSpheres.contains(id) || !(real(n(item,"m_fCooldown"),-1)>0)
                        || !"item_sphere".equals(input.spell(item)) || !sphereOnHero(owner,id)) continue;
                Cast cast=castIndex.byAbility.get(id);
                if (cast!=null && cast.tick()==tick) continue;
                if (chosen!=0) {chosen=0;break;}
                chosen=id;
            }
            if (chosen!=0) journal.add(journal.actions,input.now,journal.key("item_sphere"),j,owner,chosen,2,-1,tick,0);
        }
        sphereEffects.clear();spentSpheres.clear();
    }
    private void actions(int tick) throws IOException {
        blocks(tick);
        for (var order:commands.autoOrders.entrySet()) {
            int handle=order.getKey(),source=order.getValue(),j=input.slot(source);
            if (j<0 || !commands.autoChanges.contains(handle)) continue;
            Entity button=input.entity(handle);
            String k=input.spell(button);
            if (k==null || handle(input.findButton(game.hero(j),k))!=handle) continue;
            if (p(button,NIGHTMARE.equals(k)?"m_bAltCastState":"m_bAutoCastState") instanceof Boolean on)
                journal.add(journal.actions,input.now,journal.key(k),j,source,handle,on?1:0,-1,tick,0);
        }
        commands.autoOrders.clear();commands.autoChanges.clear();
        // A 7.42 Jinada proc on a hero has paired, opposite gold transfers.
        // Require the learned button and a same-tick hit on that exact hero.
        // Multiple simultaneous equal payments are left unresolved.
        for (Transfer gain:transfers) {
            if (gain.time<0 || gain.amount<=0 || gain.target<0) continue;
            int payments=0;
            for (Transfer peer:transfers) if (peer.time==gain.time && peer.amount==gain.amount) payments++;
            if (payments!=1) continue;
            Entity hero=game.hero(gain.target);
            Entity button=hero==null?null:input.findButton(hero,"bounty_hunter_jinada");
            if (button==null || integer(n(button,"m_iLevel"),0)<=0) continue;
            int victim=-1;
            for (Transfer loss:transfers) if (loss.time==gain.time && loss.amount==-gain.amount &&
                    loss.target>=0 && loss.target!=gain.target) {
                if (victim!=-1) {victim=-1;break;}
                victim=loss.target;
            }
            if (victim<0) continue;
            int kind=0;
            for (Strike hit:strikes) if (hit.time==gain.time && hit.source==gain.target && hit.target==victim) {
                if (kind>0 && kind!=hit.type) {kind=0;break;}
                kind=hit.type;
            }
            if (kind!=0) journal.add(journal.actions,gain.time,journal.key("bounty_hunter_jinada"),gain.target,handle(hero),handle(button),
                kind,victim,tick,gain.amount);
        }
        transfers.clear();strikes.clear();
    }

    void combat(int t,CombatLogEntry e,String type,String actor,String target,String k,
                boolean realActor,boolean realTarget) throws IOException {
        boolean cast=type.equals("ability")||type.equals("item")||type.equals("ability_trigger");
        // OnCombatLogEntry may run before the first OnTickEnd that sees
        // game start. Hold one packet, then classify on the real horn.
        boolean closing=!game.active() && BattleCombatLog.closingLog(t,game.endTick(),e.getTimestamp(),game.endTime());
        if (!game.active() && !closing && (game.startTick()>=0 || !cast || !realActor)) return;
        if (game.active() && realActor && "kez".equals(actor) && type.equals("damage") && e.getValue()>0) {
            if (KEZ_ECHO.equals(k)) kezEchoTime=input.logTime(e);
            if (KEZ_DANCE.equals(k)) kezDanceTime=input.logTime(e);
        }
        if (game.active() && realActor && realTarget && "kez".equals(actor) && actor.equals(target) &&
                KEZ_PULL.equals(k)) {
            if ("modifier_add".equals(type)) kezPullStart=input.logTime(e);
            if ("modifier_remove".equals(type)) kezPullEnd=input.logTime(e);
        }
        // The public event list intentionally omits private motion controllers.
        // Recover only their clocks, never a unit identity from a display name.
        if (game.active() && realTarget && ("mars".equals(actor)||"magnataur".equals(actor)) &&
                k!=null && (k.startsWith("modifier_mars_")||k.startsWith("modifier_magnataur_")||
                "modifier_knockback".equals(k)) && (type.equals("modifier_add")||type.equals("modifier_remove")))
            motionTimes.merge(new MotionStamp(actor,target,k,type.equals("modifier_add")),input.logTime(e),
                (a,b)->a.equals(b)?a:-1);
        if (game.active() && (type.equals("modifier_add")||type.equals("modifier_remove")) &&
                baneKind(k)>=0 && baneTimes.size()<4096)
            baneTimes.put(new BaneStamp(baneKind(k),actor,target,type.equals("modifier_add")),input.logTime(e));
        if (game.active() && realActor && "leshrac".equals(actor) && type.equals("damage")) {
            if (EARTH.equals(k)) stateTimes.put("damage"+EARTH,input.logTime(e));
            if (LIGHTNING.equals(k)) stateTimes.put("bolt"+target,input.logTime(e));
        }
        if (game.active() && realActor && FROGSTOMP.equals(k) && type.equals("damage"))
            frogHits.put(actor,input.logTime(e));
        if (game.active() && realActor && EMBER.equals(actor) && type.equals("damage") && FIST.equals(k)) attackAt=input.logTime(e);
        if (game.active() && realActor && realTarget && k!=null &&
                (PL.equals(actor)||CK.equals(actor)||"ember_spirit".equals(actor)) &&
                (type.equals("modifier_add")||type.equals("modifier_remove"))) stateTimes.put(type+k,input.logTime(e));
        if (game.active() && realActor && ("storm_spirit".equals(actor) || "rubick".equals(actor))) {
            if (type.equals("damage") && REMNANT.equals(k) && e.getValue()>0)
                remnantDamageTime.put(actor,input.logTime(e)); // includes creeps and neutrals
            if (realTarget && (BALL_MOD.equals(k) || VORTEX_PULL.equals(k))) {
                if (type.equals("modifier_add")) stormStarts.put(target,input.logTime(e));
                if (type.equals("modifier_remove")) stormEnds.put(target,input.logTime(e));
            }
        }
        if (terrorRoster && target!=null && (type.equals("damage")||type.equals("heal")) &&
                e.hasValue() && e.getValue()>0) {
            if (TB_SUNDER.equals(k) && e.hasHealth()) {
                int after=e.getHealth(),before=after+(type.equals("damage")?1:-1)*e.getValue();
                sunderHealth.add(new ExchangeHealth(t,actor,target,e.isTargetIllusion(),before,after));
            } else otherHealthChanges.add(target);
        }
        if (game.active() && e.hasValue()) {
            if (type.equals("gold") && e.hasGoldReason() && e.getGoldReason()==19 &&
                    transfers.size()<128 && rules.enabled("bounty_hunter_jinada"))
                transfers.add(new Transfer(input.logTime(e),input.slot(target),e.getValue()));
            if (type.equals("damage") && realActor && realTarget && e.getValue()>0 && strikes.size()<1024) {
                int kind=k==null && e.hasDamageCategory() && e.getDamageCategory()==1?2:
                    "bounty_hunter_shuriken_toss".equals(k) && e.isAttackerHasScepter()?3:0;
                if (kind!=0) strikes.add(new Strike(input.logTime(e),input.slot(actor),input.slot(target),kind));
            }
        }
        if (game.active() && type.equals("modifier_remove") && realTarget && e.isModifierPurged() && e.hasModifierPurgeAbility()) {
            int j=input.slot(target), idx=e.getModifierPurgeAbility();
            StringTable cl=tables.forName("CombatLogNames");
            if (j>=0 && cl!=null && cl.hasIndex(idx) && TIDE_KRAKEN.equals(cl.getNameByIndex(idx)))
                tideKrakenPurgeLogs.put(j,t);
        }
        boolean death=type.equals("death") && (realTarget || "npc_dota_roshan".equals(target)
            || (target!=null && (target.contains("_tower") || BARRACKS.matcher(target).matches())));
        if (clockRoster&&realActor&&realTarget&&"rattletrap".equals(actor)&&actor.equals(target)&&("modifier_"+CG_HOOK).equals(k)) {
            if (type.equals("modifier_add")) pullFrom=input.logTime(e);
            if (type.equals("modifier_remove")) pullEnd=input.logTime(e);
        }
        boolean barrageUnit=type.equals("damage") && BARRAGE.equals(k) && rules.enabled(k) && !realTarget &&
            realActor && "clinkz".equals(actor) && e.isSpellGeneratedAttack() && !e.isTargetIllusion() &&
            target!=null && e.hasValue() && e.getValue()>0;
        boolean damage=type.equals("damage")&&k!=null&&e.hasValue()&&e.getValue()>0&&
            (realTarget||"lina_laguna_blade".equals(k)&&realActor&&rules.enabled(k)||
             k.equals("witch_doctor_paralyzing_cask")||CG_HOOK.equals(k)&&realActor&&rules.enabled(k)||UD_RIP.equals(k)&&realActor);
        boolean expiry=type.equals("modifier_add") && "modifier_aegis_regen".equals(k) && realTarget;
        boolean relay=type.equals("modifier_add") && "modifier_stunned".equals(k) && !realTarget && realActor;
        boolean measuredHeal=type.equals("heal") && realActor && ((SD_CLEANSE.equals(k)||DZ_GRAVE.equals(k)||DZ_WAVE.equals(k)||"snapfire_firesnap_cookie".equals(k))&&realTarget||UD_RIP.equals(k))
            && e.hasValue() && e.getValue()>0;
        boolean poisonBoundary=realActor && realTarget && SD_POISON_MOD.equals(k)
            && (type.equals("modifier_add") || type.equals("modifier_remove") || type.equals("modifier_stack_event"));
        boolean axeReward=realActor&&realTarget&&"axe".equals(actor)&&actor.equals(target)&&
            type.equals("modifier_stack_event")&&AXE_REWARD.equals(k)&&rules.enabled(AXE_CULL);
        if (!death && !damage && !barrageUnit && !measuredHeal && !poisonBoundary && !axeReward && !expiry && !relay && !(cast && k!=null)) return;
        int time=game.active()||closing?input.logTime(e):0;
        if (time<0) return;
        int vis=(e.hasVisibleRadiant()?4+(e.isVisibleRadiant()?1:0):0)
              |(e.hasVisibleDire()?8+(e.isVisibleDire()?2:0):0);
        int flags=(e.isInflictorIsStolenAbility()?1:0)|(e.isAttackerHasScepter()?2:0)
            |(e.isAbilityToggleOn()?8:0)|(e.isAbilityToggleOff()?16:0)
            |(e.isAttackerIllusion()?32:0)|(e.isWillReincarnate()?64:0)
            |(e.isTargetIllusion()?128:0)|(type.equals("ability_trigger")?256:0)
            |(e.isSpellGeneratedAttack()?512:0)|(e.isUsesCharges()?1024:0);
        if (logbook.logs.size()>=8192) throw new SizeLimit();
        String owner=damage && e.hasDamageSourceName()?keyCombat(e.getDamageSourceName()):null;
        Log log=new Log(time,t,type,actor,target,k,e.getAbilityLevel(),vis,flags,realActor,realTarget,
            e.getValue(),e.hasDamageCategory()?e.getDamageCategory():-1,owner);
        if (game.active() || closing) {
            if (barrageUnit) {
                if (barrageDamage.size()<1024) barrageDamage.add(log);
                return;
            }
            logbook.logs.add(log);
            // There is no next live tick. Resolve against the final entity
            // handles before the next packet can replace or delete them.
            if (closing) recordLogs();
        } else {
            if (!logbook.opening.isEmpty() && logbook.opening.get(0).event().tick()!=t) logbook.opening.clear();
            if (logbook.opening.size()>=8192) throw new SizeLimit();
            logbook.opening.add(new OpeningCast(e.getTimestamp(),log));
        }
    }

    // Version 7.42. Rubick's permanent kill stacks and temporary
    // visible-cast stacks are distinct modifier entries. Re-read the active
    // counts when the effect appears. Never use end-of-game inventory.
    private final Map<Integer,int[]> curiosity=new HashMap<>();
    private int areaBonus(Cast c) {return areaBonus(c.source());}
    private int areaBonus(int source) {
        Entity unit=input.entity(source);
        if (unit==null) return 0;
        int bonus=0;
        for (int i=0;i<6;i++) {
            Entity item=game.reference(unit,"m_hItems."+SHORT[i]);
            bonus+=BattleRules.itemBonus(game.entityKey(item,"item"));
        }
        if ("dragon_knight".equals(game.unitName(unit))) {
            Entity passive=input.findButton(unit,"dragon_knight_wyrms_wrath");
            int level=passive==null?0:integer(n(passive,"m_iLevel"),0);
            if (level>0 && level<=4) {
                int increase=20+level*20;
                if (castIndex.talents.getOrDefault(source,Set.of()).contains("special_bonus_unique_dragon_knight_wyrms_wrath_damage"))
                    increase+=increase/2;
                bonus+=increase;
            }
        }
        int[] stacks=curiosity.get(source);
        if (stacks!=null && "rubick".equals(game.unitName(unit))) {
            int level=integer(n(unit,"m_iCurrentLevel"),0);
            bonus+=BattleProviders.definition("rubick").stacks(level+stacks[0]+stacks[1],castIndex.talents.get(source));
        }
        return bonus;
    }
    private int radius(Cast c) {
        if (c.radius()==0 || !rules.enabled(c.key())) return c.radius();
        int bonus=areaBonus(c);
        // Dezun Bloodrite amplifies the learned radius, including Smoke's
        // talent. Both fields must still match their measured particle CP.
        if ((TRICKS.equals(c.key()) || "riki_smoke_screen".equals(c.key())) && riki(c)
                && "dezun_bloodrite".equals(game.entityKey(game.reference(input.entity(c.source()),"m_hItems."+SHORT[16]),"item")))
            return Math.round((c.radius()+bonus)*1.2f);
        if (c.key().equals("lone_druid_entangle") && (c.flags()&2)!=0) bonus+=100;
        if ("monkey_king_wukongs_command".equals(c.key()) && castIndex.talents.getOrDefault(c.source(),Set.of()).contains("special_bonus_unique_monkey_king_6"))
            return 1100+bonus;
        return c.radius()+bonus;
    }
    // A summon may cast automatically without an order. Require its
    // own newly applied modifier and resolved ability in this packet.
    // Simultaneous same-name units remain unassigned when ambiguous.
    private Modifier automatic(Log l) {
        Modifier result=null;
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=m.parent() || input.slot(m.caster())>=0 || !BattleRules.sameCast(l.name(),m.name())
                    || !l.name().equals(input.spell(input.entity(m.ability())))
                    || !input.sameSource(l.actor(),input.entity(m.caster()))) continue;
            if (result!=null && result.caster()!=m.caster()) return null;
            result=m;
        }
        return result;
    }

    private static final String WOLVES="lycan_summon_wolves",HOWL="lycan_howl",
        WOLF_BITE="lycan_wolf_bite",SHIFT="lycan_shapeshift",WOLF_FORM="modifier_"+SHIFT,
        WOLF_PREP=WOLF_FORM+"_transform";
    static final int HOWL_DAY=1<<24,HOWL_NIGHT=1<<25,HOWL_OVERRIDE=1<<26;

    // The networked solar clock is a fraction of a full day, quantized
    // to 16 bits. Darkness and other temporary overrides take precedence.
    static int howlScope(int clock,float dawn,float dusk,Boolean darkness,Boolean night,Boolean day) {
        if (darkness==null || night==null || day==null || day&&(darkness||night)) return 0;
        if (darkness||night) return HOWL_NIGHT|HOWL_OVERRIDE;
        if (day) return HOWL_DAY|HOWL_OVERRIDE;
        if (clock<0 || clock>65535 || !(dawn>=0 && dawn<dusk && dusk<1)) return 0;
        return clock>=(int)(dawn*65535) && clock<(int)(dusk*65535)?HOWL_DAY:HOWL_NIGHT;
    }
    static int howlScope(Entity rules) {
        return howlScope(integer(n(rules,"m_pGameRules.m_iNetTimeOfDay"),-1),
            real(n(rules,"m_pGameRules.m_flDaytimeStart"),-1),
            real(n(rules,"m_pGameRules.m_flNighttimeStart"),-1),
            (Boolean)p(rules,"m_pGameRules.m_bIsNightstalkerNight"),
            (Boolean)p(rules,"m_pGameRules.m_bIsTemporaryNight"),
            (Boolean)p(rules,"m_pGameRules.m_bIsTemporaryDay"));
    }

    // Spirit Bear reuses its full handle across summons. A new successful
    // summon (and a living unit) starts the new interval, even without a
    // creation notification. Never attach a clone to another druid.
    private static final String BEAR="lone_druid_spirit_bear", RETURN_BEAR=BEAR+"_return",
        ROAR="lone_druid_savage_roar", BEAR_ROAR=ROAR+"_bear";
    private final List<Object[]> spiritBears=new ArrayList<>();
    private final Set<Integer> bears=new LinkedHashSet<>();
    private Entity bear(int owner) {
        Entity candidate=null;
        for (int h:bears) {
            Entity e=input.entity(h);
            if (e==null || integer(n(e,"m_iHealth"),0)<=0 || (owner>=0 && input.ownerSlot(e)!=owner)) continue;
            if (candidate!=null) return null;
            candidate=e;
        }
        return candidate;
    }
    // A living bear already present at the horn has no in-game summon log.
    // Keep its entity interval separate from casts, but sample it exactly
    // like subsequent summons. Neither the owner's path nor an attack gives
    // the location of a bear.
    private void observeBears(int tick) throws IOException {
        if (bears.isEmpty() || !rules.enabled(BEAR)) return;
        for (int h:bears) {
            if (tablesIn.deleted.contains(h)) continue;
            Entity e=input.entity(h);
            Area old=active.get(h);
            if (e==null || !e.isActive() || integer(n(e,"m_lifeState"),0)!=0 ||
                    integer(n(e,"m_iHealth"),0)<=0 || integer(n(e,"m_iMaxHealth"),0)<=0) {
                if (old!=null && old.health!=null) {active.remove(h);old.finish(input.now);}
                continue;
            }
            if (old!=null) continue;
            int j=input.ownerSlot(e);
            if (j<0 || !"lone_druid".equals(game.heroName(j)) || e!=bear(j)) continue;
            Point p=position(e);
            if (p==null) continue;
            Cast observed=new Cast(-1,input.now,tick,BEAR,j,handle(game.hero(j)),0,0,0,0,0,null,0,null,null);
            active.put(h,new Area(observed,h,0,input.now,0,p,BattleRules.ENTITY|BattleRules.SUMMON));
        }
    }
    // CP1 is attached to the actual emitter and CP2 gives its fear radius
    // (including the talent). A second roar needs its own particle, even
    // if the player owns Shard. The ally speed aura has a different radius.
    private void roars(Cast c,Entity caster) throws IOException {
        int owner=c.slot()>=0?c.slot():input.ownerSlot(caster);
        if (owner<0 || !"lone_druid".equals(game.heroName(owner))) return;
        int body=handle(game.hero(owner)),spirit=handle(bear(owner));
        if (c.source()!=body && c.source()!=spirit) return;
        Set<Integer> emitted=new HashSet<>();
        for (Particle p:particles.values()) {
            if (!ROAR.equals(p.name) || p.used || p.age!=0 || p.victim!=p.owner ||
                    p.owner!=body && p.owner!=spirit || !good(p.owner) || p.end==null ||
                    p.width<=0 || p.width>4000 || !emitted.add(p.owner)) continue;
            int at=Math.max(input.now,c.time()),size=Math.round(p.width);
            int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.INSTANT;
            journal.add(journal.regions,at,at,c.id(),p.owner,p.end.x(),p.end.y(),size,0,input.mask(input.entity(p.owner)),proof,at,
                List.of(),List.of(),0,at,0,0,0,at,0,p.width,size,input.now,input.now,-1);
            p.used=true;
        }
    }
    private static final String AXE_CALL="axe_berserkers_call", AXE_TAUNT="modifier_"+AXE_CALL,
        AXE_CULL="axe_culling_blade", AXE_CALL_RING="axe_beserkers_call_owner",
        AXE_REWARD="modifier_axe_culling_blade_permanent";
    private static final int AXE_EXECUTE=65536;

    private Cast axeCullCast(Log hit,int actor,int target) {
        if(actor<0||target<=0||!"axe".equals(hit.actor())||!AXE_CULL.equals(hit.name())||
                (hit.flags()&(1|32|128|256))!=0||!rules.enabled(AXE_CULL)) return null;
        int source=handle(game.hero(actor));
        Cast match=null;
        for(Cast c:castIndex.recent) if(c.tick()==hit.tick()&&c.time()==hit.time()&&AXE_CULL.equals(c.key())&&
                c.source()==source&&c.target()==target&&(c.flags()&(1|32|128|256))==0) {
            if(match!=null) return null;
            match=c;
        }
        return match;
    }
    private boolean axeExecuted(Log hit,Cast cast) {
        // A regular chop also carries the ability name and may occur in
        // the same packet as an unrelated death. Require the target's own
        // inflictor-attributed death plus the source-bound success effect
        // or a same-packet increment of Axe's permanent kill reward. The
        // visual effect can be dispatched ahead of the combat log.
        int deaths=0, successful=0, competing=0, rewards=0;
        for(Log l:logbook.logs) {
            if(l.tick()!=hit.tick()||l.time()!=hit.time()||!Objects.equals(l.actor(),hit.actor())) continue;
            if(l.type().equals("ability")&&AXE_CULL.equals(l.name())) competing++;
            if(l.type().equals("modifier_stack_event")&&AXE_REWARD.equals(l.name())&&
                    l.realTarget()&&Objects.equals(l.target(),hit.actor())) rewards++;
            if(l.type().equals("death")&&l.realTarget()&&(l.flags()&128)==0&&AXE_CULL.equals(l.name())&&
                    Objects.equals(l.target(),hit.target())) deaths++;
        }
        if(deaths!=1||competing!=1) return false;
        for(Particle p:particles.values()) if(p.age==0&&Math.abs(p.created-hit.time())<=34&&
                p.caster==cast.source()&&p.owner==cast.source()&&p.binding==cast.source()&&
                "axe_culling_blade_kill".equals(p.name)) successful++;
        return successful==1||rewards==1;
    }
    private void axeCall(Cast c,Entity unit) throws IOException {
        if(c.origin()==null || c.radius()<=0) return;
        int expected=radius(c);
        // The ring particle is attached to Axe; its CP2 carries the radius.
        // Use the cast packet's entity coordinates, not the blink click or an
        // interpolated frame before the blink.
        float measured=0;
        for(Particle p:particles.values()) if(p.age==0&&p.caster==c.source()&&p.owner==c.source()&&
                AXE_CALL_RING.equals(p.name)&&p.width>0&&p.width<=1000) {
            if(measured>0&&measured!=p.width) {measured=0;break;}
            measured=p.width;
        }
        int size=measured>0?Math.round(measured):expected;
        int flags=BattleRules.ENTITY|BattleRules.INSTANT|BattleRules.SPECIAL|BattleRules.SIZE;
        if(measured>0) flags|=BattleRules.PARTICLE;
        journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),c.origin().x(),c.origin().y(),size,0,input.mask(unit),flags,
            c.time(),List.of(),List.of(),0,c.time(),0,0,0,c.time(),-1,measured,expected,input.now,input.now,-1);
    }
    private boolean axeTaunt(Modifier m,int tick) throws IOException {
        if(m.isAura()||m.duration()<=0||!AXE_TAUNT.equals(m.name())||
                !AXE_CALL.equals(input.spell(input.entity(m.ability())))||!rules.enabled(AXE_CALL)) return false;
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if(actor<0||!"axe".equals(game.heroName(actor))||actor==target||
                target<0&&!bears.contains(m.parent())) return false;
        Cast cast=castIndex.closest(AXE_CALL,m.caster(),m.ability(),120);
        if(cast==null||cast.tick()!=tick||cast.ability()!=m.ability()||(cast.flags()&(1|32|256))!=0) return false;
        int from=statusTime(tick,target,actor,m.name(),true,cast.time());
        Object[] previous=heroEffects.get(m.serial());
        if(previous!=null) previous[9]=from;
        Object[] row=a(from,target,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(AXE_CALL),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())),cast.id());
        journal.add(journal.links,row);heroEffects.put(m.serial(),row);timedMods.put(m.serial(),m);
        return true;
    }

    private void cast(Log l,int time) throws IOException {
        int actor=l.realActor() ? input.slot(l.actor()) : -1;
        Entity unit=actor<0 ? null : game.hero(actor);
        int source=handle(unit);
        // A successful combat log is mandatory. An order can bind an entity,
        // but the last point in a queued order is never a confirmed destination.
        DazzleProjection dz=dazzleLive.get(source);
        Order order=null;
        for (Iterator<Order> it=commands.orders.descendingIterator();it.hasNext();) {
            Order o=it.next();
            if ((l.flags()&256)!=0) break;
            if (o.type()==30 || !o.key().equals(l.name()) || o.tick()>l.tick() || l.tick()-o.tick()>BattleCommands.ORDER_TICKS
                || commands.consumedOrders.getOrDefault(o.source(),-1)==o.sequence()) continue;
            if (!l.realActor() && input.slot(o.source())>=0) continue;
            if (o.source()!=source) {
                Entity other=input.entity(o.source());
                if (other==null || !input.sameSource(l.actor(),other)) continue;
                if (actor>=0 && !l.actor().equals("meepo") && !l.actor().equals("arc_warden") &&
                        (dz==null||dz.soul!=o.source()||dz.phase!=0||handle(input.findButton(other,l.name()))!=o.ability())) continue;
            }
            order=o;
            break;
        }
        if (order!=null && order.source()!=source) {
            source=order.source();unit=input.entity(source);
            actor=dz!=null&&source==dz.soul?dz.actor:input.slot(source);
        }
        boolean dazzleUnbound=false;
        if (dz!=null&&order==null && !DZ_PROJECTION.equals(l.name())) {
            boolean confirmed=DZ_END.equals(l.name())&&dz.phase==1;
            Entity spirit=input.entity(dz.soul);
            int button=handle(input.findButton(spirit,l.name()));
            if (dz.phase==0&&good(button)) {
                for (Launch launch:launchData.launches) if (launch.source()==dz.soul&&launch.ability()==button) confirmed=true;
                for (Modifier m:tablesIn.pendingMods) if (m.caster()==dz.soul&&m.ability()==button&&
                        (input.slot(l.target())>=0&&m.parent()==handle(game.hero(input.slot(l.target())))||input.sameSource(l.target(),input.entity(m.parent()))))
                    confirmed=true;
                // A successful combat log is still required. Of the two
                // native buttons, only the one used this packet can serve
                // as a fallback when the replay did not record the order.
                Entity press=input.entity(button),bodyButton=input.findButton(unit,l.name());
                if (dz.spent.contains(handle(press))&&!dz.spent.contains(handle(bodyButton))) confirmed=true;
            }
            if (confirmed&&good(button)) {unit=spirit;source=dz.soul;}
            else if (dz.phase==0) dazzleUnbound=true;
        }
        if (source==0 && !l.realActor() && vsSlot>=0 && vsSpell(l.name())) {
            int j=l.realTarget()?input.slot(l.target()):-1;
            source=vsSource(l,j>=0?handle(game.hero(j)):0);
            unit=input.entity(source);
        }
        Modifier auto=source==0&&!l.realActor()?automatic(l):null;
        if (auto!=null) {source=auto.caster();unit=input.entity(source);}
        if (source==0 && BattleRules.sameUnit(l.actor(),"npc_dota_lone_druid_bear")) {
            unit=bear(-1);
            source=handle(unit);
        }
        if (source==0) {journal.unknown("unresolvedCaster",l.name(),l.actor());return;}
        int ability=order!=null?order.ability():auto!=null?auto.ability():handle(input.findButton(unit,l.name()));
        int target=l.realTarget() ? input.slot(l.target()) : -1;
        int targetHandle=target<0?0:handle(game.hero(target));
        int proof=target<0?0:BattleRules.LOG_TARGET;
        if (order!=null) {
            commands.consumedOrders.put(source,order.sequence());
            Entity candidate=input.entity(order.target());
            // CAST_RUNE logs dota_unknown. Restrict the order to a live
            // rune handle. The tongue still requires the actual particle.
            if (candidate!=null && order.type()==26 && LICK.equals(l.name()) && target<0 &&
                    "CDOTA_Item_Rune".equals(name(candidate))) {
                targetHandle=order.target();
                proof=BattleRules.UNIT_ORDER;
            }
            if (candidate!=null && order.type()==6 && (BattleRules.sameUnit(l.target(),input.definition(candidate)) ||
                    BattleRules.targetMatches(l.target(),game.unitName(candidate),integer(n(candidate,"m_iTeamNum"),0)))) {
                targetHandle=order.target();target=input.slot(targetHandle);
                proof=BattleRules.LOG_TARGET | BattleRules.UNIT_ORDER;
            }
        }
        // Never turn an ambiguous same-name unit into the primary hero.
        if ((l.flags()&128)!=0) {
            target=-1;
            if (input.slot(targetHandle)>=0) {targetHandle=0;proof=0;}
        }
        int flags=l.flags()|(dazzleUnbound?DZ_UNBOUND:0);
        Entity button=input.entity(ability);
        if (Boolean.TRUE.equals(p(button,"m_bStolen"))) flags|=1;
        if (game.hasUpgrade(source,true)) flags|=2;
        if (game.hasUpgrade(source,false)) flags|=4;
        if (HOWL.equals(l.name()) && rules.enabled(HOWL)) flags|=howlScope(game.rules());
        int normal=BattleCatalog.radius(l.name(),l.level());
        if (normal>0 && rules.enabled(l.name())) normal+=BattleCatalog.radiusBonus(l.name(),castIndex.talents.get(source));
        Point start=position(unit);
        if (actor>=0 && ("storm_spirit".equals(l.actor()) ||
                BALL.equals(l.name()) && "rubick".equals(l.actor()) && (flags&(1|32))==1 && good(ability)) && rules.enabled(l.name())) {
            // The launch particle precedes movement. The Vortex sound
            // records the caster at release, even inside Ball Lightning.
            if (BALL.equals(l.name())) for (Particle p:particles.values())
                if (p.age==0 && p.owner==source && p.binding==source && p.origin!=null &&
                        "stormspirit_ball_lightning".equals(p.name)) {start=p.origin;break;}
            if (VORTEX.equals(l.name()) && vortexSounds.containsKey(source)) start=vortexSounds.get(source);
        }
        Cast c=new Cast(journal.casts.size(),time,l.tick(),l.name(),actor,source,ability,targetHandle,
            l.level(),l.mask(),flags,start,normal,order!=null && order.type()==5?order.point():null,l.target());
        castIndex.recent.addLast(c);
        if (good(ability)) castIndex.byAbility.put(ability,c);
        if (AXE_CALL.equals(c.key()) && actor>=0 && "axe".equals(l.actor()) &&
                (flags&(1|32|256))==0 && rules.enabled(AXE_CALL)) axeCall(c,unit);
        if (ODDS.equals(c.key()) && actor>=0 && start!=null && rules.enabled(ODDS)) {
            int size=radius(c)+((flags&4)!=0?100:0);
            int evidence=BattleRules.ENTITY|BattleRules.INSTANT|BattleRules.SPECIAL;
            for (Particle p:particles.values()) if (p.age==0 && p.caster==source &&
                    "legion_commander_odds".equals(p.name) && p.origin!=null && p.width==size) {
                start=p.origin;
                evidence|=BattleRules.PARTICLE|BattleRules.SIZE;
                break;
            }
            journal.add(journal.regions,time,time,c.id(),source,start.x(),start.y(),size,0,c.mask()&input.mask(unit),evidence,time,List.of(),List.of(),0,time,0);
        }
        if (STRIKE.equals(c.key()) || FAN.equals(c.key())) assassinCast(c,unit);
        if (RIKI_BLINK.equals(c.key()) && riki(c)) rikiBlink(c,unit);
        if (POLARITY.equals(c.key())) polarity(c,unit);
        if (REBUKE.equals(c.key())) rebuke(c,unit);
        if (ECHO.equals(c.key()) && actor>=0 && start!=null && rules.enabled(ECHO)) {
            int radius=700+areaBonus(c);
            journal.add(journal.regions,time,time,c.id(),source,start.x(),start.y(),radius,0,input.mask(unit),
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.INSTANT,time,List.of(),List.of(),BattleRules.RING,time,0);
        }
        int controller=integer(n(unit,"m_iPlayerID"),-1);
        Point at=position(input.entity(targetHandle));
        // A delayed order can corroborate a known target or identify a
        // ground command. Never use it to select a caster, target or path.
        if (actor>=0 && (l.flags()&256)==0) {
            Order last=commands.pendingAim[actor];
            commands.pendingAim[actor]=null;
            if (order==null && last!=null && (l.flags()&(32|128))==0 && last.source()==source
                    && good(ability) && last.ability()==ability && last.key().equals(l.name())
                    && last.sequence()!=commands.consumedOrders.getOrDefault(source,-1)
                    && BattleCommands.lateAim(l.tick()-last.tick(),last.type(),last.point()!=null,last.target(),targetHandle)) {
                order=last;
                if (order.type()==6) proof|=BattleRules.UNIT_ORDER;
            }
        }
        journal.add(journal.casts,time,journal.key(l.name()),actor,target,l.mask(),source,ability,targetHandle,l.tick(),l.level(),
            flags,order==null?0:order.type(),controller,x(start),y(start),order==null?-1:order.tick(),
            proof,x(at),y(at),time);
        int stat=l.name().equals("item_power_treads") && rules.enabled(l.name())?integer(n(button,"m_iStat"),-1):-1;
        int charges=l.name().startsWith("item_")?integer(n(button,"m_iCurrentCharges"),-1):-1;
        if (stat>=0 || charges>0 || actor<0) {
            Object[] row=Arrays.copyOf(journal.casts.get(c.id()),actor<0?25:22);
            row[20]=stat;row[21]=charges;
            if (actor<0) {
                row[22]=l.realActor()?input.slot(l.actor()):-1;
                row[23]=journal.key(l.actor());
                row[24]=input.ownerSlot(unit);
            }
            journal.casts.set(c.id(),row);
        }
        if (actor>=0 && good(source) && "alchemist".equals(game.heroName(actor)) &&
                (flags&(1|32|256))==0 && (c.key().equals("alchemist_unstable_concoction") ||
                c.key().equals("alchemist_unstable_concoction_throw"))) {
            int bonus=areaBonus(c)+(castIndex.talents.getOrDefault(source,Set.of()).contains("special_bonus_unique_alchemist")?150:0);
            phase(time,time+1,actor,c.key(),source,-1,null,null,l.mask(),c.id(),250+bonus);
        }
        if (VS_SWAP.equals(c.key())) queueVengeSwap(c,target);
        if (TB_SUNDER.equals(c.key())) sunder(c);
        if (TB_REFLECT.equals(c.key())) reflection(c);
        if (UD_RIP.equals(c.key())&&actor>=0&&target<0&&at!=null) {
            // Tombstones have no HEAL log. Compare only the same live entity
            // in the packet of a successful, target-confirmed Soul Rip.
            Area tomb=active.get(c.target());
            if (tomb!=null && UD_TOMB.equals(tomb.cast.key()) && tomb.tombHealth>0) {
                int gain=integer(n(input.entity(c.target()),"m_iHealth"),0)-tomb.tombHealth;
                if (gain>0) journal.add(journal.hits,time,journal.key(c.key()),actor,-1,c.mask()&input.mask(input.entity(c.target())),at.ix(),at.iy(),
                    c.tick(),c.target(),gain,-1,-1,c.flags()|UD_RIP_HEAL,c.id());
            }
        }
        if ((ROAR.equals(c.key())||BEAR_ROAR.equals(c.key())) && rules.enabled(c.key())) roars(c,unit);
        if (actor>=0 && c.key().startsWith("largo_") && rules.enabled(c.key())) largoCast(c);
        if (WEAVER_LAPSE.equals(c.key())||WEAVER_ALLY.equals(c.key())) weaverRewind(c,l,target);
        if (VORTEX.equals(c.key()) && c.slot()>=0 && "storm_spirit".equals(l.actor()) &&
                (flags&2)!=0 && (flags&(1|32|256))==0 && start!=null && rules.enabled(VORTEX)) {
            int size=475+areaBonus(c);
            journal.add(journal.regions,time,time,c.id(),source,start.x(),start.y(),size,0,c.mask()&input.mask(unit),
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT,time,
                List.of(),List.of(),0,time,0);
        }
        if (actor>=0 && BEAR.equals(l.name()) && rules.enabled(l.name())) {
            Entity bear=bear(actor);
            if (bear!=null) {
                int h=handle(bear);
                Area old=active.get(h);
                if (old!=null) old.finish(input.now);
                active.put(h,new Area(c,h,0,Math.max(time,input.now),0,position(bear),BattleRules.ENTITY|BattleRules.SUMMON));
            }
        }
        if (MANA_VOID.equals(c.key()) && rules.enabled(c.key())) manaVoid(c);
        boolean blink=AM_BLINK.equals(c.key()) && actor>=0 && (c.flags()&(32|256))==0;
        if (rules.enabled(l.name()) && (blink || BattleRules.blink(l.name()))) {
            // A clone has no row in the ten selected hero paths. Its own
            // launch particle supplies CP0; the destination remains the
            // observed position of exactly that handle after this packet.
            Point before=actor<0 || blink && actors.previousHeroHandle[actor]!=source?null:actors.previous[actor];
            int evidence=before==null?0:1;
            for (Particle p:particles.values()) {
                if (p.age!=0 || p.caster!=source || p.used || p.origin==null ||
                        !p.name.equals(blink?"antimage_blink_start":"blink_dagger_start")) continue;
                if (blink && !p.origin.near(before)) {before=p.origin;evidence=0;}
                if (before==null) before=p.origin;
                if (before.near(p.origin)) evidence|=2;
                p.used=true;
                break;
            }
            if (before!=null && start!=null && before.distance(start)>1) {
                if (blink) actors.instantCuts.add(actor);
                journal.add(journal.moves,time,input.now,c.id(),actor,x(before),y(before),x(start),y(start),input.mask(unit),c.clickError(start),evidence);
            } else journal.note("blinkNoMotion");
        }
    }

    // The impact effect belongs to the primary victim, even if it dies.
    // CP0 is its position and CP1 supplies the actual radius. A blocked
    // cast has no such particle. Reflections swap both entity handles.
    private void manaVoid(Cast c) throws IOException {
        if (!good(c.source()) || !good(c.target()) || (c.flags()&(32|128))!=0) return;
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || !"antimage_manavoid".equals(p.name) || p.origin==null ||
                    p.binding!=p.owner || !(p.caster==c.source() && p.owner==c.target() ||
                    p.caster==c.target() && p.owner==c.source())) continue;
            int base=350+50*Math.max(1,Math.min(3,c.level()));
            int size=p.end==null?0:p.end.ix()-16384;
            if (size<400 || size>1200) size=base+areaBonus(p.caster);
            int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.INSTANT;
            int vis=input.mask(input.entity(p.owner))&input.mask(input.entity(p.caster));
            journal.add(journal.regions,c.time(),c.time(),c.id(),p.owner,p.origin.x(),p.origin.y(),size,base,vis,proof,
                c.time(),List.of(),List.of(),0,c.time(),0,0,0,c.time(),-1,0,size,c.time(),c.time(),-1);
            p.used=true;
        }
    }

    private final Map<Integer,Point[]> snareVectors=new HashMap<>();
    private final Map<Integer,Object[]> heroEffects=new HashMap<>();

    private final Map<Integer,Point> removedWisps=new HashMap<>();
    private final Map<Integer,Area> active=new LinkedHashMap<>();
    private final Map<Integer,Area> particleAreas=new HashMap<>();
    private final Map<Integer,Area> cloneBuffs=new LinkedHashMap<>();
    private final Map<Integer,Area> beamAreas=new LinkedHashMap<>();

    private final Map<Integer,Entity> objectives=new LinkedHashMap<>();
    private final Map<Integer,Integer> objectiveHealth=new HashMap<>();

    private static final String PERCHED="modifier_monkey_king_bounce_perch",
        TRANSFORMED="modifier_monkey_king_transfiguration_hidden", LEAP="modifier_monkey_king_bounce_leap";
    private record MonkeyMark(Modifier mod,int start,Cast cast) {}
    private final MonkeyMark[][] monkeyMarks=new MonkeyMark[10][2];
    private final boolean[] monkeyCuts=new boolean[10];
    // Keep the identity recorded at release: a stolen button can be
    // replaced before a projectile, area or motion finishes.
    private boolean stolenCast(Cast c) {
        return c!=null && c.slot()>=0 && (c.flags()&(1|32))==1 && good(c.source()) && good(c.ability()) &&
            "rubick".equals(game.heroName(c.slot()));
    }
    private boolean isMonkey(int j) {
        return j>=0 && j<10 && "monkey_king".equals(game.heroName(j));
    }
    // Morphling keeps his selected hero handle when he copies these two
    // basic spells. Keep the original hero restriction for ultimate effects.
    private boolean monkeyBasics(int j) {
        return isMonkey(j) || (j>=0 && j<10 && "morphling".equals(game.heroName(j)));
    }
    private boolean monkeySpring(Cast c) {
        return c.key().equals("monkey_king_primal_spring") && rules.enabled(c.key()) && (monkeyBasics(c.slot()) || stolenCast(c));
    }

    private void stopMonkeyMark(int j,int kind,int end,boolean confirmedRemoval) throws IOException {
        MonkeyMark mark=monkeyMarks[j][kind];
        monkeyMarks[j][kind]=null;
        if (mark==null || end<=mark.start) return;
        journal.add(heroMarks,mark.start,end,j,kind);
        // The start marker can reveal a proposed destination, not the
        // actual swap. The terminal disguise pulse, the hidden modifier's
        // removal and the true hero's two positions must agree.
        if (kind!=1 || !confirmedRemoval || mark.cast==null || actors.previous[j]==null) return;
        Point dest=position(game.hero(j));
        if (dest==null || dest.distance(actors.previous[j])<=1) return;
        for (Particle p:particles.values())
            if (p.age==0 && p.name.equals("monkey_king_disguise") && p.owner==mark.mod.parent()
                    && p.caster==mark.mod.parent() && dest.near(p.origin)) {
                journal.add(swaps,end,end+800,mark.cast.id(),j,actors.previous[j].x(),actors.previous[j].y(),dest.x(),dest.y());
                monkeyCuts[j]=true;
                break;
            }
    }
    private void monkeyStates(int tick) throws IOException {
        // Match the roster hero's full handle. Soldier and illusion
        // copies may occupy the same class but do not own the annotation.
        for (int j=0;j<10;j++) if (monkeyMarks[j][0]!=null || monkeyMarks[j][1]!=null) {
            Entity hero=game.hero(j);
            for (int kind=0;kind<2;kind++) {
                MonkeyMark mark=monkeyMarks[j][kind];
                if (mark==null) continue;
                boolean live=awake(hero) && handle(hero)==mark.mod.parent();
                boolean removed=tablesIn.endedMods.contains(mark.mod.serial());
                // The field is absent in older builds. If present, -1 is
                // the actual unperch, including a destroyed tree.
                Number tree=kind==0?n(hero,"m_nPerchedTree"):null;
                if (!live || removed || tree!=null && tree.intValue()<0)
                    stopMonkeyMark(j,kind,input.now,live && removed);
            }
        }
        for (Modifier m:tablesIn.pendingMods) {
            int kind=m.name().equals(PERCHED)?0:m.name().equals(TRANSFORMED)?1:-1;
            if (kind<0 || m.parent()!=m.caster() || m.isAura() || tablesIn.endedMods.contains(m.serial())) continue;
            int j=input.slot(m.parent());
            Entity hero=input.entity(m.parent());
            if (!awake(hero)) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (kind==0) {
                if (!monkeyBasics(j) && !(stolenCast(c) && c.source()==m.caster() &&
                        "monkey_king_tree_dance".equals(c.key()))) continue;
            } else if (!isMonkey(j)) continue;
            String skill=kind==0?"monkey_king_tree_dance":"monkey_king_transfiguration";
            if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) continue;
            Number tree=kind==0?n(hero,"m_nPerchedTree"):null;
            if (tree!=null && tree.intValue()<0) continue;
            if (monkeyMarks[j][kind]!=null) stopMonkeyMark(j,kind,input.now,false);
            if (kind==0) c=null;
            if (c!=null && (!c.key().equals(skill) || c.slot()!=j || c.source()!=m.parent() || c.tick()!=tick))
                c=null;
            monkeyMarks[j][kind]=new MonkeyMark(m,input.now,c);
        }
    }

    // The log dates the effect; the modifier table identifies the affected unit,
    // the casting entity and its own spell. Two Grip illusions share a log name.
    private static final String NIGHTMARE="bane_nightmare", GRIP="bane_fiends_grip";
    private static int baneKind(String name) {
        if (name==null) return -1;
        return switch(name) {
            case "modifier_"+NIGHTMARE -> 0;
            case "modifier_"+NIGHTMARE+"_invulnerable" -> 1;
            case "modifier_"+GRIP -> 2;
            case "modifier_"+GRIP+"_cast_illusion" -> 3;
            default -> -1;
        };
    }
    private record BaneStamp(int kind,String actor,String target,boolean add) {}
    private final Map<BaneStamp,Integer> baneTimes=new HashMap<>();
    private final Map<Integer,BaneState> baneLive=new LinkedHashMap<>();
    private final List<Object[]> baneStates=new ArrayList<>();
    private final Map<Integer,Order> nightmareAttacks=new HashMap<>();
    private final class BaneState {
        final Modifier m;
        final Cast cast;
        final int kind,from,target,previous;
        final String victim;
        final Point direction;
        final List<Integer> track=new ArrayList<>();
        BaneState(Modifier m,Cast c,int kind,BaneState prior) {
            this.m=m;cast=c;this.kind=kind;
            target=input.slot(m.parent());victim=game.unitName(input.entity(m.parent()));
            from=Math.max(c.time(),stamp(true));
            previous=prior==null?0:prior.m.parent();
            direction=kind!=0?null:prior!=null?prior.direction:nightmareVector(c,m);
        }
        int stamp(boolean add) {
            Integer time=baneTimes.get(new BaneStamp(kind,game.heroName(cast.slot()),victim,add));
            return time!=null && Math.abs(time-input.now)<=100 ? time : input.now;
        }
        void sample() throws IOException {
            Entity a=input.entity(m.parent()),b=input.entity(m.caster());
            Point p=position(a),q=position(b);
            int n=track.size(),tm=input.mask(a),sm=input.mask(b);
            if (p==null||q==null||n>0&&track.get(n-7)>=input.now) return;
            if (n>0&&track.get(n-6)==x(p)&&track.get(n-5)==y(p)&&track.get(n-4)==tm&&
                    track.get(n-3)==x(q)&&track.get(n-2)==y(q)&&track.get(n-1)==sm) return;
            journal.point();
            track.add(n==0?from:input.now);track.add(x(p));track.add(y(p));track.add(tm);
            track.add(x(q));track.add(y(q));track.add(sm);
        }
        void close(int end) throws IOException {
            trimAfter(track,7,end-1);
            if (end<=from||track.isEmpty()) return;
            journal.add(baneStates,from,end,cast.id(),kind,target,m.parent(),m.caster(),m.ability(),m.serial(),
                    m.duration(),x(direction),y(direction),previous,track);
        }
    }
    private Point nightmareVector(Cast c,Modifier m) {
        if (c.target()!=m.parent() || !Boolean.FALSE.equals(p(input.entity(c.ability()),"m_bAltCastState"))) return null;
        Object[] row=journal.casts.get(c.id());
        if ((int)row[11]!=6) return null;
        // The consecutive vector and unit orders can span packets. Preserve
        // the actual click, even when the target reached it during cast time.
        int orderTick=(int)row[15],sequence=commands.consumedOrders.getOrDefault(c.source(),-1);
        for (Iterator<Order> it=commands.orders.descendingIterator();it.hasNext();) {
            Order o=it.next();
            if (o.tick()<orderTick-2) break;
            if (o.type()==30 && o.tick()<=orderTick && o.sequence()+1==sequence && o.ability()==c.ability() &&
                    o.source()==c.source() && o.target()==c.target() && o.point()!=null) return o.point();
        }
        return null;
    }
    private BaneState nightmareHandoff(Cast c,Modifier m,int tick) {
        // An attack on a sleeper is intercepted before it launches or deals
        // damage. Require the attack order AND a same-clock state handoff.
        Order attack=nightmareAttacks.get(m.parent());
        if (attack==null||tick-attack.tick()>30||m.parent()==c.source()) return null;
        for (BaneState s:baneLive.values()) {
            if (s.cast!=c||s.kind!=0||attack.target()!=s.m.parent()||attack.tick()<c.tick()) continue;
            Integer removed=baneTimes.get(new BaneStamp(0,game.heroName(c.slot()),s.victim,false));
            Integer added=baneTimes.get(new BaneStamp(0,game.heroName(c.slot()),game.unitName(input.entity(m.parent())),true));
            if (removed!=null&&removed.equals(added)&&Math.abs(removed-input.now)<=100) return s;
        }
        return null;
    }
    private Cast gripOwner(Modifier m) {
        // The summon modifier binds the illusion handle to its real creator.
        // The illusion's own channel then acts through a different button.
        for (Modifier summon:tablesIn.modifiers.values()) if (summon.parent()==m.caster()&&
                summon.name().equals("modifier_"+GRIP+"_illusion")&&summon.ability()!=m.ability()) {
            Cast c=castIndex.byAbility.get(summon.ability());
            if (c!=null&&GRIP.equals(c.key())&&c.source()==summon.caster()&&c.target()==m.parent()&&
                    input.now-c.time()<=300&&c.slot()>=0&&(c.flags()&2)!=0) return c;
        }
        return null;
    }
    private void updateBane(int tick) throws IOException {
        for (Modifier m:tablesIn.pendingMods) {
            int kind=baneKind(m.name());
            if (kind<0||tablesIn.endedMods.contains(m.serial())||!good(m.caster())||!good(m.ability())||
                    m.duration()<=0||endedUnit(m.parent())) continue;
            String k=kind<2?NIGHTMARE:GRIP;
            if (!rules.enabled(k)||!k.equals(input.spell(input.entity(m.ability())))) continue;
            Cast c=kind==3?gripOwner(m):castIndex.byAbility.get(m.ability());
            if (c==null||c.slot()<0||!k.equals(c.key())||kind!=3&&c.source()!=m.caster()||
                    kind==2&&m.parent()!=c.target()) continue;
            BaneState prior=kind==0?nightmareHandoff(c,m,tick):null;
            BaneState state=new BaneState(m,c,kind,prior);
            baneLive.put(m.serial(),state);
        }
        if (baneLive.isEmpty()) return;
        for (Iterator<BaneState> it=baneLive.values().iterator();it.hasNext();) {
            BaneState s=it.next();Modifier m=s.m;
            if (tablesIn.endedMods.contains(m.serial())||endedUnit(m.parent())||s.kind>=2&&endedUnit(m.caster())||
                    s.kind==3&&real(n(input.entity(m.ability()),"m_flChannelStartTime"),0)<=0) {
                s.close(s.stamp(false));it.remove();
            } else s.sample();
        }
        if (baneLive.isEmpty()) nightmareAttacks.clear();
    }

    private static final String NAPALM="batrider_sticky_napalm", FLAMEBREAK="batrider_flamebreak",
        FIREFLY="batrider_firefly", LASSO="batrider_flaming_lasso";
    // ActiveModifiers reuses the same serial on a refresh. A cap refresh
    // changes creation time even when the stack count stays the same.
    private final Map<Integer,CDOTAModifierBuffTableEntry> napalmChanges=new LinkedHashMap<>();
    private final Map<Integer,Float> napalmTimes=new HashMap<>();
    private void updateNapalm() throws IOException {
        for (CDOTAModifierBuffTableEntry e:napalmChanges.values()) {
            int serial=e.getSerialNum(),parent=e.getParent(),source=e.getCaster();
            int target=input.slot(parent),actor=input.slot(source);
            if (tablesIn.endedMods.contains(serial) || target<0 || actor<0 || actor==target || e.getAura() ||
                    !NAPALM.equals(input.spell(input.entity(e.getAbility())))) continue;
            int count=e.getStackCount();
            Object[] previous=heroEffects.get(serial);
            if (previous!=null) {
                if (previous[13].equals(count) && Objects.equals(napalmTimes.get(serial),e.getCreationTime())) continue;
                previous[9]=input.now;
                heroEffects.remove(serial);
            }
            if (count<=0) continue;
            napalmTimes.put(serial,e.getCreationTime());
            Object[] row=a(input.now,target,journal.key("modifier_"+NAPALM),actor,e.getAuraOwner(),serial,parent,source,
                journal.key(NAPALM),-1,millis(e.getDuration()),e.getAbility(),input.mask(input.entity(parent)),count);
            journal.add(journal.links,row);
            heroEffects.put(serial,row);
        }
        napalmChanges.clear();
    }

    void modifier(int id,String k,CDOTAModifierBuffTableEntry entry) {
        innates.update(id,k,entry);
        if (entry!=null && ("modifier_rubick_curiosity".equals(k)
                || "modifier_rubick_curiosity_from_heroes_tracker".equals(k))) {
            int[] stacks=curiosity.computeIfAbsent(entry.getParent(),h->new int[2]);
            stacks[k.endsWith("_tracker")?1:0]=entry.getStackCount();
        }
        // The first post-horn action can be a switch OFF. Keep the live
        // pregame entry by recyclable table index until heroes are selected.
        if (!game.active()) {
            if (game.startTick()>=0) return;
            tablesIn.modifiers.remove(id);
            if (entry==null || k==null || entry.getParent()!=entry.getCaster() ||
                    entry.getAura() || rules.toggleSource(k)==null && !("modifier_"+EDICT).equals(k)) return;
            if (("modifier_"+EDICT).equals(k) && entry.hasCreationTime())
                earlyEdicts.put(entry.getSerialNum(),entry.getCreationTime());
        }
        if (entry!=null && ("modifier_"+NAPALM).equals(k) && rules.enabled(NAPALM) && entry.hasStackCount())
            napalmChanges.put(entry.getSerialNum(),entry);
        if (entry!=null && SHRED_ARMOR.equals(k) && good(entry.getParent()) && good(entry.getCaster()) &&
                rules.enabled(BARRAGE)) shredTargets.put(entry.getParent(),entry.getCaster());
        Modifier old=tablesIn.modifiers.get(id);
        // A new victim extends the existing aura in place. Preserve the
        // packet that advertised the new total, including non-hero joins.
        if (entry!=null && (FROZEN.equals(k)||TB_AURA.equals(k)) && old!=null && old.serial()==entry.getSerialNum() &&
                old.parent()==entry.getParent() && entry.hasDuration() && old.duration()!=millis(entry.getDuration())) {
            Modifier next=new Modifier(old.serial(),old.parent(),old.caster(),old.ability(),old.aura(),
                old.name(),entry.getAbilityLevel(),millis(entry.getDuration()),old.isAura());
            tablesIn.modifiers.put(id,next);
            tablesIn.pendingMods.add(next);
            return;
        }
        if (entry!=null && WR_CONTROL.equals(k) && entry.hasCreationTime())
            windTimes.put(entry.getSerialNum(),entry.getCreationTime());
        if (entry!=null && (("modifier_"+WR_RUN).equals(k)||("modifier_"+WR_FOCUS).equals(k)) &&
                entry.hasCreationTime() && entry.hasDuration()) {
            Float before=windTimes.put(entry.getSerialNum(),entry.getCreationTime());
            if (old!=null && old.serial()==entry.getSerialNum() && old.parent()==entry.getParent() &&
                    before!=null && (entry.getCreationTime()>before+.01f || old.duration()!=millis(entry.getDuration()))) {
                Modifier next=new Modifier(old.serial(),old.parent(),old.caster(),old.ability(),old.aura(),
                    old.name(),entry.getAbilityLevel(),millis(entry.getDuration()),old.isAura());
                tablesIn.modifiers.put(id,next);tablesIn.pendingMods.add(next);
                return;
            }
        }
        boolean cinder=entry!=null && ("modifier_"+CINDER).equals(k) && rules.enabled(CINDER);
        if (cinder && entry.hasCreationTime() && entry.hasDuration()) {
            // The physical barrel hit is not ignition. The same serial gets
            // a new start and *remaining* duration on ignition. Compare the
            // two expiry stamps, including same-tick updates and resistance.
            int serial=entry.getSerialNum();
            float expiry=entry.getCreationTime()+entry.getDuration();
            Float previous=brewExpiry.put(serial,expiry);
            if (previous!=null && expiry>previous+0.05f && expiry<=previous+3.01f &&
                    old!=null && old.serial()==serial && old.parent()==entry.getParent() &&
                    old.ability()==entry.getAbility() && ignited.add(serial)) {
                Modifier burning=new Modifier(serial,old.parent(),old.caster(),old.ability(),old.aura(),
                    old.name(),entry.getAbilityLevel(),millis(entry.getDuration()),old.isAura());
                tablesIn.modifiers.put(id,burning);
                tablesIn.pendingMods.add(burning);
                return;
            }
        }
        if (entry!=null && (silencerKind(k)>=0 || venomKind(k)>=0 || PRESS_MOD.equals(k) || CLOAK_MOD.equals(k) ||
                "modifier_marci_unleash_pulse_silence".equals(k) || "modifier_enigma_malefice".equals(k) ||
                "modifier_enchantress_enchant_slow".equals(k)) && entry.hasCreationTime()) {
            Float before=targetCreation.put(entry.getSerialNum(),entry.getCreationTime());
            // Refresh of an existing entity can keep its serial. A newer
            // creation time, not a stack packet, restarts the advertised clock.
            if (old!=null && old.serial()==entry.getSerialNum()&&old.parent()==entry.getParent()&&
                    before!=null&&entry.getCreationTime()>before+.01f&&entry.hasDuration()) {
                Modifier refreshed=new Modifier(old.serial(),old.parent(),old.caster(),old.ability(),old.aura(),
                    old.name(),entry.getAbilityLevel(),millis(entry.getDuration()),old.isAura());
                tablesIn.modifiers.put(id,refreshed);
                tablesIn.pendingMods.add(refreshed);
                return;
            }
        }
        if (entry!=null && ES_MAG_MOD.equals(k) && entry.hasCreationTime()) {
            Float before=esMagCreation.put(entry.getSerialNum(),entry.getCreationTime());
            if (old!=null && old.serial()==entry.getSerialNum() && old.parent()==entry.getParent() &&
                    before!=null && entry.getCreationTime()>before+.01f && entry.hasDuration()) {
                Modifier refreshed=new Modifier(old.serial(),old.parent(),old.caster(),old.ability(),old.aura(),
                    old.name(),entry.getAbilityLevel(),millis(entry.getDuration()),old.isAura());
                tablesIn.modifiers.put(id,refreshed);
                tablesIn.pendingMods.add(refreshed);
                return;
            }
        }
        if (old!=null && entry!=null && old.serial()==entry.getSerialNum() && old.parent()==entry.getParent()) return;
        if (entry!=null && "modifier_broodmother_sticky_snare".equals(k) && rules.enabled("broodmother_sticky_snare")
                && entry.hasVStart() && entry.hasVEnd()) {
            var a=entry.getVStart();
            var b=entry.getVEnd();
            Point start=world(a.getX(),a.getY()),end=world(b.getX(),b.getY());
            if (start!=null && end!=null) snareVectors.put(entry.getSerialNum(),new Point[]{start,end});
        }
        if (entry!=null && "modifier_teleporting".equals(k) && entry.hasVEnd()) {
            var v=entry.getVEnd();
            tpEnds.put(entry.getAbility(),new Teleport(world(v.getX(),v.getY()),millis(entry.getDuration()),entry.getSerialNum()));
        }
        if (old!=null) {
            if (MARS_BURN.equals(old.name())) endedBurns.add(old.parent());
            if (CALL_DOWN_THINKER.equals(old.name()) && rules.enabled(CALL_DOWN)) callDownEnds.add(old);
            tablesIn.endedMods.add(old.serial());
            if (entry==null || old.serial()!=entry.getSerialNum()) {
                targetCreation.remove(old.serial());
                if (("modifier_"+CINDER).equals(old.name())) {
                    brewExpiry.remove(old.serial());ignited.remove(old.serial());
                }
                windTimes.remove(old.serial());
                esMagCreation.remove(old.serial());
            }
            Motion motion=forced.get(old.serial());
            if (motion!=null && "faceless_void_time_walk_reverse".equals(motion.cast().key())) {
                Point point=position(input.entity(old.parent()));
                if (point!=null) reverseEnds.put(old.serial(),point);
            }
            tablesIn.modifiers.remove(id);
        }
        if (entry==null || k==null || !good(entry.getParent())) return;
        if (vsSlot>=0 && k.equals(VS_SHADOW_MOD) && entry.getCaster()==handle(game.hero(vsSlot)))
            vsBirths.put(entry.getParent(),new Birth(entry.getParent(),entry.getCaster(),entry.getSerialNum()));
        if (lancer>=0||knight>=0||terrorRoster) {
            if ("modifier_illusion".equals(k)) births.put(entry.getParent(),new Birth(entry.getParent(),entry.getCaster(),entry.getSerialNum()));
            if ("modifier_phantom_lancer_juxtapose_illusion".equals(k)) variants.put(entry.getParent(),entry.getStackCount());
        }
        if (!entry.hasAbility() && !((lancer>=0||knight>=0||terrorRoster)&&"modifier_illusion".equals(k)) && !BattleRules.control(k) && !k.equals("modifier_teleporting") && !bunkerModifier(k)) return;
        if (ARENA_MOD.equals(k) && entry.hasCreationTime() && game.active())
            formArena(entry.getParent(),entry.getCaster(),entry.getAbility(),entry.getCreationTime());
        Modifier mod=new Modifier(entry.getSerialNum(),entry.getParent(),entry.getCaster(),entry.getAbility(),
            entry.getAuraOwner(),k,entry.getAbilityLevel(),millis(entry.getDuration()),entry.getAura());
        tablesIn.modifiers.put(id,mod);
        // The first entity update has already moved the unit by the end
        // of this packet. Retain the point before motion, including creeps.
        if (game.active() && arcStage(mod)>0) {
            Entity unit=input.entity(mod.parent());
            arcOrigins.put(mod.serial(),new ArcOrigin(position(unit),input.mask(unit)));
        }
        if (game.active()) tablesIn.pendingMods.add(mod);
    }
    void reset() {
        arcOrigins.clear();arcs.clear();unleash=null;
        lastEnchAttack=null;lastEnchSource=0;enchArrivals.clear();
        marsImpacts.clear();endedBurns.clear();shieldsUp.clear();
        lunaAreas.clear();orbitBlades.clear();heldLuna=-1;heldLunaPoint=null;
        staticLinks.clear();tricksAreas.clear();
        tuskMotions.clear();snowballs.clear();
        shredTargets.clear();barrageDamage.clear();
        kezHooks.clear();kezTrees.clear();kezAttack=0;kezSlot=-1;kezRush=kezDash=null;
        terrorRoster=false;reflectionStart.clear();mirrors.clear();otherHealthChanges.clear();sunderHealth.clear();healthTick=-1;
        vsSlot=-1;vsBirths.clear();vsPrevious.clear();vsSwaps.clear();vsArrivals.clear();
        lifts.clear();boltHeads.clear();returningSpells.clear();
        baneTimes.clear();baneLive.clear();nightmareAttacks.clear();
        stormMoves.clear();
        seerLive.clear();pulls.clear();surging.clear();walls.clear();punchTriggers.clear();
        leshrac=-1;earthStart=talentBoltAt=-1;boltEnds.clear();leshracAuras.clear();earlyEdicts.clear();
        ships.clear();xMarks.clear();
        timedMods.clear();ridges.clear();leaps.clear();lastShock.clear();
        motionTimes.clear();displacements.clear();
        clearStormPacket();
        snapArcs.clear();snapPassengers.clear();
        innates.reset();
        pullFrom=pullEnd=-1;clockRoster=false;
        latches.clear();cogCharges.clear();clockCreeps.clear();
        Arrays.fill(commands.pendingAim,null);
        Arrays.fill(actors.previousHeroHandle,0);
        Arrays.fill(actors.previousHeroAlive,false);
        brewExpiry.clear();ignited.clear();barrels.clear();
        napalmChanges.clear();napalmTimes.clear();flameLandings.clear();flameStarts.clear();
        sniperTargets.clear();grenadeLaunches.clear();
        windLive.clear();windTimes.clear();
        actors.instantCuts.clear();stealth.clear();trackedDebuffs.clear();targetCreation.clear();dazzleLive.clear();dazzleTouch.clear();dazzleRoster=false;
        esStatesActive.clear();esFlowsActive.clear();esMagCreation.clear();esMagnetizeCast.clear();
        esConsumedStones.clear();esDirectGripHits.clear();esRollHeroHits.clear();
        splitBodies.clear();firePulls.clear();
        chakramTurns.clear();
        for (Path p:actors.paths) p.speedHint=0;
        readySpheres.clear();spentSpheres.clear();sphereEffects.clear();
        medusaGazes.clear();maledicts.clear();maledictSounds.clear();shadowBurstSounds.clear();
        relocating.clear();
        boxes.clear();boxPops.clear();emittedBoxPops.clear();wheelDurations.clear();spotlights.clear();
        nightFearStarts.clear();nightFearAreas.clear();nightEndsOnDeath.clear();
        nightVoidHits.clear();nightVoidDone.clear();
        centaurMarks.clear();stompWarnings.clear();centaurPassengers.clear();
        tideMarks.clear();tideAnchorUnits.clear();liveTideAnchors.clear();
        tideRavageDone.clear();tideAnchorDone.clear();tideKrakenPurgeLogs.clear();
        callDownMarkers.clear();callDownEnds.clear();callDownSounds.clear();
        frogSounds.clear();frogHits.clear();tongues.clear();
        deathWardCues.clear();wardForms.clear();
        ioOvercharge.clear();
        connecting.clear(); trollTrances.clear(); trollVision.clear(); trollAxes.clear();draining.clear();movementMarkers.clear();reverseEnds.clear();
        tablesIn.removedThinkers.clear();removedWisps.clear();
        tablesIn.modifiers.clear();snareVectors.clear();tablesIn.pendingMods.clear();tablesIn.endedMods.clear();heroEffects.clear();curiosity.clear();
        for (MonkeyMark[] marks:monkeyMarks) Arrays.fill(marks,null);
        springReleases.clear();
        commands.autoOrders.clear();commands.autoChanges.clear();transfers.clear();strikes.clear();
        active.clear();cloneBuffs.clear();beamAreas.clear();particleAreas.clear();particles.clear();hooks.clear();commands.orders.clear();tracking.clear();linear.clear();
        wardFlightOrigins.clear();wardTrail.clear();
        if (game.active()) journal.note("tableReset");
    }
    private static final String IO_SPIRITS="wisp_spirits", IO_SPIRIT_UNIT="CDOTA_Wisp_Spirit";
    private record IoSpiritRadius(int time,int radius) {}
    private final Set<Integer> ioSpiritUnits=new HashSet<>(),ioSpiritChanged=new HashSet<>();
    private final Map<Integer,IoSpiritRadius> ioSpiritRadius=new HashMap<>();

    @OnEntityUpdated(classPattern=IO_SPIRIT_UNIT)
    public void ioSpiritMoved(Entity e,FieldPath[] fields,int count) {
        if (!game.active() || !rules.enabled(IO_SPIRITS)) return;
        for (int i=0;i<count;i++) {
            String name=e.getNameForFieldPath(fields[i]);
            if (name==null) continue;
            if (name.endsWith(".m_vecX") || name.endsWith(".m_vecY") ||
                    name.endsWith(".m_cellX") || name.endsWith(".m_cellY") || name.equals("m_fEffects")) {
                ioSpiritChanged.add(e.getHandle());return;
            }
        }
    }
    private final List<Object[]> ioSpiritRows=new ArrayList<>();
    private final IoOrbit[] ioOrbits=new IoOrbit[10];

    private static final class IoOrbit {
        final int start,owner,form;
        final List<Integer> track=new ArrayList<>();
        IoOrbit(int start,int owner,int form){this.start=start;this.owner=owner;this.form=form;}
    }
    private void endIoOrbit(int j,int end) throws IOException {
        IoOrbit orbit=ioOrbits[j];
        if (orbit==null) return;
        ioOrbits[j]=null;
        if (end>orbit.start && !orbit.track.isEmpty()) {
            trimAfter(orbit.track,3,end-1);
            if (!orbit.track.isEmpty()) journal.add(ioSpiritRows,orbit.start,end,j,orbit.owner,orbit.form,orbit.track);
        }
    }
    private static boolean activeIoSpirit(Entity e) {
        if (e==null) return false;
        int fx=integer(n(e,"m_fEffects"),-1);
        return fx>=0 && (fx&32)==0 && integer(n(e,"m_lifeState"),-1)==0;
    }
    private void sampleIoSpirits() throws IOException {
        if (!rules.enabled(IO_SPIRITS)) return;
        if (ioSpiritUnits.isEmpty()) {
            for (int j=0;j<ioOrbits.length;j++) if (ioOrbits[j]!=null) endIoOrbit(j,input.now);
            return;
        }
        for (int j=0;j<10;j++) {
            Entity owner=game.hero(j);
            int h=handle(owner);
            if (!"wisp".equals(game.heroName(j)) || !good(h)) continue;
            Point center=position(owner);
            int form=game.hasUpgrade(h,true)?1:0;
            int team=integer(n(owner,"m_iTeamNum"),0), enemy=team==2?10:team==3?5:0;
            int visible=(input.mask(owner)&enemy)==enemy?enemy:0;
            int[] radii=new int[8], exposed=new int[8];
            int count=0, enemyCount=0;
            if (center!=null && integer(n(owner,"m_iHealth"),0)>0) for (int id:ioSpiritUnits) {
                if (tablesIn.deleted.contains(id)) continue;
                Entity e=input.entity(id);
                if (handle(game.reference(e,"m_hOwnerEntity"))!=h) continue;
                if (!activeIoSpirit(e)) {ioSpiritRadius.remove(id);continue;}
                if (ioSpiritChanged.contains(id)) {
                    Point point=position(e);
                    if (point!=null) ioSpiritRadius.put(id,new IoSpiritRadius(input.now,Math.round(center.distance(point))));
                    else ioSpiritRadius.remove(id);
                }
                IoSpiritRadius current=ioSpiritRadius.get(id);
                // The engine can leave an exploded spirit's last position and
                // model enabled until the pool resets. Live sprites continue
                // sending XY at 15Hz, even when Io or the radius is stationary.
                // Radius is measured only from same-packet hero/spirit coords.
                if (current==null || input.now-current.time>100) continue;
                int radius=current.radius;
                if (radius<150 || radius>750 || count>=radii.length) continue;
                radii[count++]=radius;
                if (visible!=0 && (input.mask(e)&enemy)==enemy) exposed[enemyCount++]=radius;
            }
            IoOrbit orbit=ioOrbits[j];
            if (orbit!=null && (count==0 || orbit.owner!=h || orbit.form!=form)) {
                endIoOrbit(j,input.now);orbit=null;
            }
            if (count==0) continue;
            Arrays.sort(radii,0,count);Arrays.sort(exposed,0,enemyCount);
            int radius=radii[count/2], seen=enemyCount==0?0:exposed[enemyCount/2];
            if (orbit==null) ioOrbits[j]=orbit=new IoOrbit(input.now,h,form);
            List<Integer> path=orbit.track;
            trimAfter(path,3,input.now-1);
            if (!path.isEmpty() && path.get(path.size()-2)==radius && path.get(path.size()-1)==seen) continue;
            journal.point();
            path.add(input.now);path.add(radius);path.add(seen);
        }
        ioSpiritChanged.clear();
    }
    @OnEntityCreated
    public void created(Entity e) {
        String type=name(e);
        if (IO_SPIRIT_UNIT.equals(type)) {
            ioSpiritUnits.add(e.getHandle());ioSpiritChanged.add(e.getHandle());
        }
        if (type.equals(SPHERE_CLASS) && real(n(e,"m_fCooldown"),-1)==0) readySpheres.add(e.getHandle());
        // A bear summoned before the horn can keep the same handle for
        // the match. Track its identity now, without inventing a cast.
        if (type.equals("CDOTA_Unit_SpiritBear")) bears.add(e.getHandle());
        if (type.contains("Roshan")||type.contains("Barracks")||type.endsWith("_Tower"))
            objectives.put(e.getHandle(),e);
        if (e.hasProperty("CBodyComponent.m_cellX") && e.hasProperty("m_hOwnerEntity") &&
                (game.active() || game.startTick()<0 && type.equals("CDOTA_BaseNPC_Venomancer_PlagueWard")))
            tablesIn.newUnits.add(e.getHandle());
    }
    @OnEntityDeleted
    public void deleted(Entity e) {
        if (IO_SPIRIT_UNIT.equals(name(e))) {
            ioSpiritUnits.remove(e.getHandle());ioSpiritChanged.remove(e.getHandle());ioSpiritRadius.remove(e.getHandle());
        }
        if (SPHERE_CLASS.equals(name(e))) readySpheres.remove(e.getHandle());
        if (game.active()) {
            tablesIn.deleted.add(e.getHandle());
            // A Spark Wraith or Bedlam wisp can be deleted in the packet
            // launching its last shot. Keep each kind's final position by
            // full handle until this packet's launches have been processed.
            String unit=game.unitName(e);
            if ("npc_dota_thinker".equals(unit)) {
                Point point=position(e);
                if (point!=null) tablesIn.removedThinkers.put(e.getHandle(),point);
            } else if ("npc_dota_dark_willow_creature".equals(unit)) {
                Point point=position(e);
                if (point!=null) removedWisps.put(e.getHandle(),point);
            }
        }
        else {objectives.remove(e.getHandle());bears.remove(e.getHandle());}
    }
    @OnEntityUpdated(classPattern=".*(?:Ability|Item).*")
    public void changed(Entity e,FieldPath[] paths,int count) {
        if (!game.active()) return;
        ButtonFields fields=tablesIn.buttonFields.computeIfAbsent(e.getDtClass(),x->new ButtonFields(
            e.getFieldPathForName("m_flChannelStartTime"),e.getFieldPathForName("m_bAutoCastState"),e.getFieldPathForName("m_bAltCastState")));
        for (int j=0;j<count;j++) {
            if (paths[j].equals(fields.channel())) tablesIn.channelChanges.put(e.getHandle(),e);
            if (paths[j].equals(fields.auto()) || paths[j].equals(fields.alt()) && NIGHTMARE.equals(input.spell(e)))
                commands.autoChanges.add(e.getHandle());
        }
    }

    private static final String BREW_SPLIT="brewmaster_primal_split", BREW_ROCK="brewmaster_earth_hurl_boulder",
        BREW_CYCLONE="brewmaster_storm_cyclone", BREW_PULL="brewmaster_fire_pull",
        BREW_MOVEMENT="modifier_brewmaster_void_astral_pull_movement";
    private final Map<Integer,Cast> splitBodies=new HashMap<>();
    private final List<Object[]> brewSpirits=new ArrayList<>(),brewPulls=new ArrayList<>();
    private final Map<Integer,FirePull> firePulls=new LinkedHashMap<>();

    // The type-30 vector immediately precedes the target order. It proves
    // the direction the player chose, never the destination of either unit.
    private Point pullVector(Cast c) {
        Order vector=null;
        for (Order o:commands.orders) {
            if (o.source()!=c.source() || c.ability()!=o.ability() || o.target()!=c.target() ||
                    o.tick()>c.tick() || c.tick()-o.tick()>BattleCommands.ORDER_TICKS) continue;
            if (o.type()==30) vector=o;
            if (o.type()==6 && vector!=null && o.tick()>=vector.tick() && o.tick()-vector.tick()<=2 && vector.sequence()+1==o.sequence() &&
                    o.sequence()==commands.consumedOrders.getOrDefault(c.source(),-1)) return vector.point();
        }
        return null;
    }
    // Fire and the carried unit have separate motion controllers. A
    // second controller on the same ability is required even for allies.
    private final class FirePull {
        final Cast cast;
        final int fire,target,ally;
        final Point vector;
        final List<Integer> track=new ArrayList<>();
        FirePull(Cast c,int casterSerial,int targetSerial) {
            cast=c;fire=casterSerial;target=targetSerial;vector=pullVector(c);
            ally=integer(n(input.entity(c.source()),"m_iTeamNum"),0)==integer(n(input.entity(c.target()),"m_iTeamNum"),-1)?1:0;
        }
        boolean sample() throws IOException {
            Entity a=input.entity(cast.source()),b=input.entity(cast.target());
            Point p=position(a),q=position(b);
            if (p==null||q==null||tablesIn.deleted.contains(cast.source())||tablesIn.deleted.contains(cast.target())||
                    integer(n(a,"m_iHealth"),0)<=0||integer(n(b,"m_iHealth"),0)<=0) {
                finish(input.now,null,0);return false;
            }
            if (tablesIn.endedMods.contains(target)||tablesIn.endedMods.contains(fire)) {
                finish(input.now,q,input.mask(a)&input.mask(b));return false;
            }
            int at=track.isEmpty()?cast.time():input.now;
            if (track.isEmpty()||at>track.get(track.size()-7)) {
                journal.point();
                Collections.addAll(track,at,x(p),y(p),input.mask(a),x(q),y(q),input.mask(b));
            }
            return true;
        }
        void finish(int end,Point released,int visibility) throws IOException {
            trimAfter(track,7,end-1);
            if (!track.isEmpty()) journal.add(brewPulls,cast.time(),end,cast.id(),fire,target,ally,
                x(vector),y(vector),x(released),y(released),visibility,track);
        }
    }
    private boolean brewModifier(Modifier m,int j,int tick) throws IOException {
        if (m.isAura() || !("modifier_stunned".equals(m.name())||m.name().startsWith("modifier_brewmaster_"))) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || c.source()!=m.caster() || !rules.enabled(c.key())) return false;
        if (BREW_SPLIT.equals(c.key()) && ("modifier_"+BREW_SPLIT).equals(m.name()) &&
                j>=0 && j==c.slot() && m.parent()==c.source() && m.duration()>0 && input.now-c.time()<=2000) {
            splitBodies.put(m.serial(),c);
            actors.instantCuts.add(j);
        } else if (c.slot()<0 && c.target()==m.parent() && input.now-c.time()<=4000) {
            if (BREW_PULL.equals(c.key()) && BREW_MOVEMENT.equals(m.name()) && c.tick()==tick) {
                for (Modifier other:tablesIn.pendingMods) if (other.parent()==c.source() && other.caster()==c.source() &&
                        other.ability()==c.ability() && m.name().equals(other.name()) && !tablesIn.endedMods.contains(other.serial())) {
                    firePulls.put(m.serial(),new FirePull(c,other.serial(),m.serial()));
                    break;
                }
                return true;
            }
            if (j<0 || m.duration()<=0 || !(BREW_ROCK.equals(c.key())&&"modifier_stunned".equals(m.name())
                    || BREW_CYCLONE.equals(c.key())&&("modifier_"+BREW_CYCLONE).equals(m.name()))) return false;
        } else return false;
        Object[] row=a(input.now,j,journal.key(m.name()),c.slot(),m.aura(),m.serial(),m.parent(),m.caster(),journal.key(c.key()),-1,
            m.duration(),c.ability(),input.mask(input.entity(m.parent())),c.id());
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        return true;
    }
    private void updateSpirits(int tick) throws IOException {
        for (var it=splitBodies.entrySet().iterator();it.hasNext();) {
            var entry=it.next();
            if (!tablesIn.endedMods.contains(entry.getKey())) continue;
            Cast c=entry.getValue();
            it.remove();
            // A release can return the body away from the last Earth
            // observation. Insert an actual, non-interpolated hero sample.
            actors.instantCuts.add(c.slot());
            boolean dead=integer(n(input.entity(c.source()),"m_iHealth"),-1)==0,cancel=false;
            if (!dead && (c.flags()&2)!=0) for (Order o:commands.orders) {
                if (o.tick()!=tick || o.type()!=8 || !(BREW_SPLIT+"_cancel").equals(o.key())) continue;
                Area z=active.get(o.source());
                if (z!=null && z.cast==c && z.health!=null) cancel=true;
            }
            for (Area z:active.values()) if (z.cast==c && z.health!=null)
                z.brewExit=dead?1:cancel?3:2;
        }
        for (var it=firePulls.values().iterator();it.hasNext();) if (!it.next().sample()) it.remove();
    }

    private final class Area {
        final Cast cast;
        final int parent,serial,from,packetStart;
        final Packet pullStart;
        int evidence,normal,radius,activated,observed,firstMask,radiusAt;
        // Thousandths of a game unit, -1 if there was no independent
        // control point. Compare CP0 to a thinker or an earlier launch CP1.
        int residual=-1,expected,bindingName=-1;
        float measured;
        int peer,threadParticle=-1,brewExit;
        Point axisEnd;
        Point center;
        final List<Integer> changes=new ArrayList<>(),waves=new ArrayList<>();
        final List<Integer> health;
        int glowParticle=-1,plagueTrigger;
        int lastMask=-1,lastX,lastY,tombHealth=-1;
        Area(Cast cast,int parent,int serial,int start,int duration,Point center,int flags) {
            this.cast=cast;this.parent=parent;this.serial=serial;this.from=start;this.packetStart=input.now;
            this.center=center;normal=duration;evidence=flags;
            health=cast.slot()>=0 && (flags&BattleRules.SUMMON)!=0 &&
                (BEAR.equals(cast.key()) && "lone_druid".equals(game.heroName(cast.slot())) ||
                 BREW_SPLIT.equals(cast.key()) && rules.enabled(BREW_SPLIT))?new ArrayList<>():null;
            pullStart="enigma_black_hole".equals(cast.key()) && rules.enabled(cast.key()) ? input.packet() : null;
            activated=start;observed=start;radiusAt=start;
            if ((flags&BattleRules.SUMMON)!=0 && start-cast.time()>100 && BattleRules.initialGroup(cast.key()))
                evidence|=BattleRules.SECONDARY;
            if (rules.enabled(cast.key())) {
                if ("enigma_black_hole".equals(cast.key())) {
                    radius=cast.radius();
                    evidence|=BattleRules.SPECIAL;
                    normal=0; // the channel may be interrupted
                }
                if ("abyssal_underlord_firestorm".equals(cast.key()) && good(cast.target()))
                    evidence|=BattleRules.FOLLOW;
                if (BattleRules.delay(cast.key())>0) {
                    evidence|=BattleRules.WARNING;
                    activated=start+BattleRules.delay(cast.key());
                }
            }
        }
        // Reuse the unit's position and visibility stream. Health and
        // invisibility change less often and belong to this handle only.
        void wolfVitals(Entity unit) throws IOException {
            int hp=integer(n(unit,"m_iHealth"),0),max=integer(n(unit,"m_iMaxHealth"),0);
            if (hp<=0 || max<hp || max>32768) return;
            Number state=n(unit,"m_nUnitState64");
            int stealth=state==null?0:(state.longValue()&UNIT_INVISIBLE)!=0?2:1;
            int time=Math.max(from,input.now);
            if (!game.active()) trimAfter(waves,4,time);
            int i=waves.size();
            if (i>0 && waves.get(i-3)==hp && waves.get(i-2)==max && waves.get(i-1)==stealth) return;
            if (i>0 && waves.get(i-4)==time) waves.subList(i-4,i).clear();
            else journal.point();
            waves.add(time);waves.add(hp);waves.add(max);waves.add(stealth);
        }
        void sample() throws IOException {
            // A glacier's parent is its centre. The exported start point
            // and endpoint come from the marker, never from parent motion.
            if ((evidence&BattleRules.GLACIER)!=0) return;
            boolean fixedArmy=(evidence&BattleRules.SPECIAL)!=0 &&
                "monkey_king_wukongs_command".equals(cast.key()) && (isMonkey(cast.slot()) || stolenCast(cast));
            Entity parentEntity=input.entity(parent);
            if (parentEntity==null) return;
            if (WISP.equals(cast.key()) && (evidence&BattleRules.SUMMON)!=0 && rules.enabled(WISP)) {
                if (endedParticles.contains(glowParticle)) glowParticle=-1;
                for (var entry:particles.entrySet()) {
                    Particle effect=entry.getValue();
                    if (effect.age!=0 || effect.owner!=parent) continue;
                    if ("keeper_dazzling_on".equals(effect.name) && !endedParticles.contains(entry.getKey()))
                        glowParticle=entry.getKey();
                    if ("keeper_dazzling".equals(effect.name) && effect.rx>=500 && effect.rx<2000)
                        radius=Math.round(effect.rx);
                }
                if (radius==0) radius=radius(cast);
                int hp=integer(n(parentEntity,"m_iHealth"),0),max=integer(n(parentEntity,"m_iMaxHealth"),0);
                int on=glowParticle>=0?1:0, i=waves.size();
                if (hp>0 && max>=hp && max<=32768 && (i==0 || waves.get(i-3)!=hp ||
                        waves.get(i-2)!=max || waves.get(i-1)!=on)) {
                    journal.point();
                    waves.add(Math.max(from,input.now));waves.add(hp);waves.add(max);waves.add(on);
                }
            }
            if (WOLVES.equals(cast.key()) && (evidence&BattleRules.SUMMON)!=0) wolfVitals(parentEntity);
            if (UD_TOMB.equals(cast.key())) tombHealth=integer(n(parentEntity,"m_iHealth"),-1);
            // For Wukong keep the ring's measured centre stationary;
            // only the thinker's observed team mask can change.
            Point p=fixedArmy?center:(evidence & BattleRules.FOLLOW)!=0 && !ECLIPSE.equals(cast.key()) ?
                position(input.entity(cast.target())) : position(parentEntity);
            int vis=input.mask(parentEntity);
            if (p==null) return;
            if (health!=null) {
                int max=integer(n(parentEntity,"m_iMaxHealth"),0),hp=integer(n(parentEntity,"m_iHealth"),0);
                if (hp<=0 || max<=0) return;
                int at=Math.max(input.now,from),percent=Math.min(100,Math.max(1,Math.round(100f*hp/max)));
                if (!game.active()) trimAfter(health,2,at);
                int n=health.size();
                if (n>0 && health.get(n-2)==at) health.set(n-1,percent);
                else if (n==0 || health.get(n-1)!=percent) {
                    journal.point();
                    health.add(at);health.add(percent);
                }
            }
            if (center==null) {center=p;observed=input.now;}
            if (lastMask<0) firstMask=vis;
            boolean corrected=!game.active() && trimAfter(changes,4,input.now);
            if (lastMask>=0 && (corrected || lastMask!=vis || lastX!=p.ix() || lastY!=p.iy())) {
                journal.point();
                changes.add(input.now);changes.add(p.ix());changes.add(p.iy());changes.add(vis);
            }
            lastMask=vis;lastX=p.ix();lastY=p.iy();
        }
        void finish(int end) throws IOException {
            finish(end,cast.id());
        }
        void finish(int end,int castId) throws IOException {
            // Keep the cast's clock origin for continuous pulls. The packet
            // clock can differ by one game tick from the combat log.
            int packetEnd=end;
            if (pullStart!=null) end=pullEnd(from,pullStart,input.packet(),cast);
            if (center==null || end<=from || observed>=end) {journal.note("noAreaPosition");return;}
            if (rules.enabled(cast.key()) && (cast.key().equals("invoker_ice_wall")
                    || cast.key().equals("dark_seer_wall_of_replica") || cast.key().equals("pangolier_swashbuckle")) && axisEnd==null) return;
            if (health!=null) {
                trimAfter(health,2,end-1);
                trimAfter(changes,4,end-1);
                if (cast.id()<0) changes.addAll(0,List.of(from,center.ix(),center.iy(),firstMask));
                if (!health.isEmpty() && health.get(0)==from) {
                    if (BREW_SPLIT.equals(cast.key())) {
                        if (brewExit==0 && integer(n(input.entity(parent),"m_iHealth"),-1)==0) brewExit=1;
                        journal.add(brewSpirits,from,end,cast.id(),parent,brewExit,health);
                    } else journal.add(spiritBears,from,end,cast.slot(),parent,cast.id()<0?changes:List.of(),health);
                }
                if (cast.id()<0) return;
            }
            if ((cast.id()<0 && PLAGUE_WARD.equals(cast.key())) || (GALE.equals(cast.key()) && (evidence&BattleRules.SUMMON)!=0)) {
                trimAfter(changes,4,end-1);
                journal.add(plagueWards,from,end,cast.id(),cast.slot(),parent,center.ix(),center.iy(),normal,firstMask,plagueTrigger,changes);
                return;
            }
            if (WOLVES.equals(cast.key())) {
                trimAfter(waves,4,end-1);
                trimAfter(changes,4,end-1);
            }
            if (cast.id()<0 && UD_TOMB.equals(cast.key())) {
                trimAfter(changes,4,end-1);
                journal.add(deathTombs,from,end,cast.tick(),cast.slot(),parent,center.ix(),center.iy(),normal,firstMask,serial,changes);
                return;
            }
            Object[] row=a(from,end,castId,parent,center.x(),center.y(),radius,normal,firstMask,
                evidence,activated,changes,waves,
                axisEnd!=null && cast.key().equals("pangolier_shield_crash")?BattleRules.BAND:rules.shape(cast.key()),
                observed,serial,x(axisEnd),y(axisEnd),
                radiusAt,residual,measured,expected,packetStart,packetEnd,cast.clickError((evidence&BattleRules.GLACIER)==0?center:
                    new Point((center.x()+axisEnd.x())/2,(center.y()+axisEnd.y())/2)));
            if (bindingName>=0) {
                row=Arrays.copyOf(row,26);
                row[25]=bindingName;
            }
            journal.add(journal.regions,row);
        }
    }
    private static final String RM="ringmaster_", RM_BOX=RM+"the_box", RM_DAGGER=RM+"impalement",
        RM_WHEEL=RM+"wheel", RM_SPOT=RM+"spotlight", RM_WHIP=RM+"tame_the_beasts",
        RM_RIDE=RM+"summon_unicycle", RM_CUSHION=RM+"whoopee_cushion";
    private static final String RM_BOX_BUFF="modifier_"+RM_BOX+"_buff",
        RM_WHEEL_PULL="modifier_"+RM_WHEEL+"_mesmerize_pull", RM_WHEEL_KNOCK="modifier_"+RM_WHEEL+"_knockback", RM_RIDE_BUFF="modifier_ringmaster_unicycle_movement",
        RM_WHIP_FEAR="modifier_"+RM_WHIP+"_fear", RM_DAGGER_RESOURCE="ringmaster_wheel_dagger";
    private static final int RM_BOX_DAGGER=8192, RM_HIT=16384;
    private record BoxLive(Modifier modifier,Cast cast) {}
    private record BoxPop(BoxLive box,int end,Point point,int visibility) {}
    private record Spotlight(Area area,Set<Integer> serials) {}
    private final Map<Integer,Spotlight> spotlights=new LinkedHashMap<>();
    private final Set<BoxPop> emittedBoxPops=new HashSet<>();
    private final Map<Integer,BoxLive> boxes=new LinkedHashMap<>();
    private final Deque<BoxPop> boxPops=new ArrayDeque<>();
    private final Map<Integer,Integer> wheelDurations=new HashMap<>();

    private boolean ringmasterState(Modifier m,int recipient) throws IOException {
        String skill=switch(m.name()) {
            case RM_BOX_BUFF -> RM_BOX;
            case RM_WHEEL_PULL, RM_WHEEL_KNOCK -> RM_WHEEL;
            case RM_RIDE_BUFF -> RM_RIDE;
            case RM_WHIP_FEAR -> RM_WHIP;
            default -> null;
        };
        if (skill==null || !rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability()))) ||
                recipient<0 || input.slot(m.caster())<0) return false;
        Object[] row=a(input.now,recipient,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(skill),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())));
        journal.add(journal.links,row);heroEffects.put(m.serial(),row);
        if (skill.equals(RM_BOX) && !m.isAura()) {
            Cast c=castIndex.closest(skill,m.caster(),m.ability(),100);
            if (c!=null && Math.abs(c.time()-input.now)<=70 && (c.flags()&2)!=0 &&
                    (c.target()==m.parent() || c.target()==0 && c.source()==m.parent()))
                boxes.put(m.serial(),new BoxLive(m,c));
        }
        return true;
    }

    private void ringmasterPops() {
        boxPops.removeIf(pop->input.now-pop.end>100);
        emittedBoxPops.retainAll(boxPops);
        for (Iterator<BoxLive> it=boxes.values().iterator();it.hasNext();) {
            BoxLive box=it.next();
            if (!tablesIn.endedMods.contains(box.modifier.serial()) && input.now-box.cast.time()<=8000) continue;
            it.remove();
            if (!tablesIn.endedMods.contains(box.modifier.serial())) continue;
            Entity target=input.entity(box.modifier.parent());
            Point point=null;
            for (Particle p:particles.values()) if (p.name.equals("ringmaster_hex_magic_end") &&
                    p.caster==box.modifier.parent() && p.origin!=null && Math.abs(input.now-p.created)<=70) {
                if (point!=null && !point.near(p.origin)) {point=null;break;}
                point=p.origin;
            }
            if (point!=null) boxPops.addLast(new BoxPop(box,input.now,point,input.mask(target)));
        }
    }

    private BoxPop boxProjectile(Linear l) {
        if (!RM_DAGGER_RESOURCE.equals(l.resource()) || !rules.enabled(RM_BOX)) return null;
        BoxPop result=null;
        for (BoxPop pop:boxPops) {
            Cast cast=pop.box.cast;
            if (l.source()!=cast.source() || l.distance()>1320 || Math.hypot(l.vx(),l.vy())<1) continue;
            // Native Box fans start 32 units radially outward from the
            // actual open effect. A manual dagger can share the packet
            // and caster, but has a much longer native distance.
            double dx=l.origin().x()-pop.point.x(),dy=l.origin().y()-pop.point.y();
            double speed=Math.hypot(l.vx(),l.vy());
            if (Math.hypot(dx-32*l.vx()/speed,dy-32*l.vy()/speed)>2) continue;
            if (result!=null) return null;
            result=pop;
        }
        return result;
    }

    private void ringmasterSpotlight() throws IOException {
        if (!rules.enabled(RM_SPOT)) return;
        for (Iterator<Spotlight> it=spotlights.values().iterator();it.hasNext();) {
            Spotlight spot=it.next();
            spot.serials.removeAll(tablesIn.endedMods);
            if (spot.serials.isEmpty()) {spot.area.finish(input.now);it.remove();}
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (!m.name().equals("modifier_"+RM_SPOT+"_thinker") || tablesIn.endedMods.contains(m.serial()) ||
                    !RM_SPOT.equals(input.spell(input.entity(m.ability())))) continue;
            Cast c=castIndex.closest(RM_SPOT,m.caster(),m.ability(),100);
            if (c==null || c.slot()<0 || m.duration()<=0 || m.duration()>12000) continue;
            Point center=position(input.entity(m.parent()));
            if (center==null) continue;
            int lens=0;
            for (Particle p:particles.values())
                if (p.owner==m.parent() && p.name.equals("ringmaster_spotlight_lightshaft") &&
                        p.rx==p.ry && p.rx==p.rz && p.rx>=275 && p.rx<1200) lens=Math.round(p.rx);
            if (lens<=0) continue;
            Spotlight spot=spotlights.get(c.id());
            if (spot==null) {
                Area area=new Area(c,m.parent(),m.serial(),Math.max(c.time(),input.now),m.duration(),center,
                    BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL);
                // The enclosing circle describes potential coverage only.
                area.radius=450+lens;area.expected=area.radius;area.measured=lens;
                area.firstMask=input.mask(input.entity(m.parent()));
                spot=new Spotlight(area,new HashSet<>());
                spotlights.put(c.id(),spot);
            }
            if (spot.area.center.near(center)) spot.serials.add(m.serial());
        }
    }

    private void ringmasterParticles() throws IOException {
        for (Particle p:particles.values()) {
            if (p.used) continue;
            if ((p.name.equals("ringmaster_ult_trap") || p.name.equals("ringmaster_ult_mesmerize")) &&
                    rules.enabled(RM_WHEEL)) {
                Area z=active.get(p.owner);
                if (z==null || !RM_WHEEL.equals(z.cast.key()) || (z.evidence&BattleRules.SUMMON)==0) continue;
                int radius=Math.round(p.rx);
                if (radius<500 || radius>2000 || p.rx!=p.ry || p.rx!=p.rz) continue;
                z.radius=radius;z.expected=radius;z.measured=p.rx;z.evidence|=BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.PARTICLE;
                if (p.name.equals("ringmaster_ult_mesmerize") && z.waves.isEmpty()) {
                    Integer duration=wheelDurations.get(p.owner);
                    if (duration!=null && duration>0 && z.center!=null) {
                        z.normal=duration;
                        z.waves.add(input.now);z.waves.add(z.center.ix());z.waves.add(z.center.iy());z.waves.add(z.radius);
                    }
                }
                p.used=true;
            }
            if (!p.name.equals("ringmaster_wheel_aoe") || !rules.enabled(RM_WHEEL) || p.origin==null) continue;
            Area matched=null;
            for (Area z:active.values()) {
                if (!RM_WHEEL.equals(z.cast.key()) || z.cast.source()!=p.caster || (z.evidence&BattleRules.SUMMON)==0 ||
                        z.center==null || !z.center.near(p.origin)) continue;
                if (matched!=null) {matched=null;break;}
                matched=z;
            }
            if (matched!=null && matched.radius>0) {
                ringmasterImpact(matched.cast,matched.parent,p.origin,matched.radius,matched.firstMask);
                p.used=true;
            }
        }
    }

    private void ringmasterImpact(Cast cast,int owner,Point pt,int radius,int vis) throws IOException {
        journal.add(journal.regions,input.now,input.now,cast.id(),owner,pt.x(),pt.y(),radius,0,vis,
            BattleRules.SPECIAL|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.INSTANT,input.now,
            List.of(),List.of(),0,input.now,0,0,0,input.now,0,radius,radius,input.now,input.now,-1);
    }

    private boolean ringmasterDamage(Log l,int actor,int target,int victim) {
        if (target<0 || actor<0 || l.amount()<=0 || !l.type().equals("damage") || !rules.enabled(l.name())) return false;
        if (l.name().equals(RM_DAGGER)) {
            int source=handle(game.hero(actor));
            for (Modifier m:tablesIn.pendingMods)
                if (m.name().equals("modifier_"+RM_DAGGER+"_bleed") && m.parent()==victim && m.caster()==source)
                    return true;
        }
        if (l.name().equals(RM_WHEEL)) {
            int source=handle(game.hero(actor));
            for (Particle p:particles.values()) if (p.age==0 && p.caster==source && p.origin!=null &&
                    p.name.equals("ringmaster_wheel_aoe")) {
                Point hit=position(input.entity(victim));
                if (hit!=null && hit.distance(p.origin)<=Math.max(500,p.rx)+48 &&
                        l.category()==0) return true;
            }
        }
        return false;
    }

    private static final String NIGHT_VOID="night_stalker_void", NIGHT_FEAR="night_stalker_crippling_fear",
        NIGHT_DARKNESS="night_stalker_darkness", NIGHT_FEAR_AURA="modifier_"+NIGHT_FEAR+"_aura",
        NIGHT_FEAR_SILENCE="modifier_"+NIGHT_FEAR, NIGHT_DARKNESS_SELF="modifier_"+NIGHT_DARKNESS;
    private static final String NIGHT_FEAR_RADIUS_TALENT="special_bonus_unique_night_stalker_crippling_fear_radius";
    private record NightFearStart(Modifier mod,int time,Point center,int mask,int radius) {}
    private final Map<Integer,NightFearStart> nightFearStarts=new LinkedHashMap<>();
    private final Map<Integer,Area> nightFearAreas=new LinkedHashMap<>();
    private final Map<Integer,Integer> nightEndsOnDeath=new HashMap<>();

    private static final String NIGHT_FEAR_PARTICLE="nightstalker_crippling_fear_aura",
        NIGHT_VOID_HIT="nightstalker_void_hit";
    private record NightVoidHit(int time,int source,int target,Point position,int mask) {}
    private final ArrayDeque<NightVoidHit> nightVoidHits=new ArrayDeque<>();
    private final Map<Integer,Integer> nightVoidDone=new HashMap<>();

    private boolean nightStalker(int source) {
        int j=input.slot(source);
        return j>=0 && "night_stalker".equals(game.heroName(j));
    }

    private void nightParticle(Particle p) {
        if (p.used || !NIGHT_VOID_HIT.equals(p.name) || !nightStalker(p.caster) ||
                !rules.enabled(NIGHT_VOID) || !good(p.owner)) return;
        Entity target=input.entity(p.owner);
        Point at=position(target);
        if (at==null && p.binding==p.owner) at=p.origin;
        if (at==null) return;
        // The impact particle is dispatched before the successful cast log.
        // Save its full target handle and position even on a lethal hit.
        nightVoidHits.addLast(new NightVoidHit(p.created,p.caster,p.owner,at,input.mask(target)&input.mask(input.entity(p.caster))));
        p.used=true;
    }

    private void updateNightVoid() throws IOException {
        while (!nightVoidHits.isEmpty() && input.now-nightVoidHits.peekFirst().time>250)
            nightVoidHits.removeFirst();
        if (nightVoidHits.isEmpty()) return;
        for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (input.now-c.time()>250) break;
            if (!NIGHT_VOID.equals(c.key()) || (c.flags()&4)==0 || !nightStalker(c.source()) ||
                    !good(c.target()) || nightVoidDone.getOrDefault(c.source(),-1)>=c.id()) continue;
            NightVoidHit main=null;
            for (NightVoidHit h:nightVoidHits) {
                if (h.source!=c.source() || h.target!=c.target() || Math.abs(h.time-c.time())>100) continue;
                // The primary unit comes from the accepted cast. Never
                // substitute a surviving secondary hit when it dies.
                if (main!=null && !h.position.near(main.position)) {main=null;break;}
                main=h;
            }
            if (main==null) continue;
            int time=main.time, proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|
                BattleRules.SPECIAL|BattleRules.INSTANT;
            journal.add(journal.regions,time,time,c.id(),main.target,main.position.x(),main.position.y(),400,0,main.mask,
                proof,time,List.of(),List.of(),0,time,0,0,0,time,-1,0,400,time,time,-1);
            nightVoidDone.put(c.source(),c.id());
        }
    }

    private boolean nightModifier(Modifier m,int victim) throws IOException {
        boolean fearAura=NIGHT_FEAR_AURA.equals(m.name()), fearSilence=NIGHT_FEAR_SILENCE.equals(m.name());
        boolean darkness=NIGHT_DARKNESS_SELF.equals(m.name());
        String ability=input.spell(input.entity(m.ability()));
        boolean voidStun="modifier_stunned".equals(m.name()) && NIGHT_VOID.equals(ability);
        if (!fearAura && !fearSilence && !darkness && !voidStun) return false;
        String spell=darkness?NIGHT_DARKNESS:voidStun?NIGHT_VOID:NIGHT_FEAR;
        if (!rules.enabled(spell)) return false;
        // Only the actual Night Stalker owns this specialization. The
        // spell's own source and full entity handles disambiguate other
        // silences, illusion copies, and same-name units.
        int source=input.slot(m.caster());
        if (source<0 || !"night_stalker".equals(game.heroName(source))) return false;
        if (victim<0 || !spell.equals(ability) ||
                ((fearAura||darkness)!=(m.parent()==m.caster())) || endedUnit(m.parent())) return true;
        var parent=input.entity(m.parent());
        int vis=input.mask(parent);
        Object[] row=a(input.now,victim,journal.key(m.name()),source,m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(spell),-1,m.duration(),m.ability(),vis&(m.parent()==m.caster()?vis:input.mask(input.entity(m.caster()))));
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        nightEndsOnDeath.put(m.serial(),m.parent());
        if (fearAura) {
            Point at=position(parent);
            if (at!=null) {
                int radius=350+areaBonus(m.caster())+(castIndex.talents.getOrDefault(m.caster(),Set.of())
                    .contains(NIGHT_FEAR_RADIUS_TALENT)?75:0);
                float measured=0;
                for (Particle p:particles.values()) if (p.age<=2 && NIGHT_FEAR_PARTICLE.equals(p.name) &&
                        p.owner==m.parent() && p.victim==m.parent() && p.width>=350 && p.width<=1600) {
                    if (measured!=0 && measured!=p.width) {measured=0;break;}
                    measured=p.width;
                }
                if (measured>0) {
                    if (Math.round(measured)!=radius) journal.note("nightFearRadiusDelta");
                    radius=Math.round(measured);
                }
                nightFearStarts.put(m.serial(),new NightFearStart(m,input.now,at,vis,radius));
            }
        }
        return true;
    }

    private void updateNightModifiers() throws IOException {
        // ActiveModifiers can be sent before the cast's combat log. Keep
        // the original entity centre, radius and clock through this gap.
        for (var it=nightFearStarts.values().iterator();it.hasNext();) {
            NightFearStart start=it.next();
            Modifier m=start.mod;
            if (tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent()) || input.now-start.time>180) {
                it.remove();
                continue;
            }
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null || c.source()!=m.parent() || !NIGHT_FEAR.equals(c.key()) ||
                    Math.abs(start.time-c.time())>180) continue;
            Area area=new Area(c,m.parent(),m.serial(),start.time,m.duration(),start.center,
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE);
            area.radius=start.radius;
            area.firstMask=area.lastMask=start.mask;
            area.lastX=start.center.ix();
            area.lastY=start.center.iy();
            nightFearAreas.put(m.serial(),area);
            it.remove();
        }
        for (var it=nightEndsOnDeath.entrySet().iterator();it.hasNext();) {
            var mark=it.next();
            if (tablesIn.endedMods.contains(mark.getKey()) || endedUnit(mark.getValue())) {
                Object[] row=heroEffects.remove(mark.getKey());
                if (row!=null) row[9]=input.now;
                it.remove();
            }
        }
        for (var it=nightFearAreas.values().iterator();it.hasNext();) {
            Area area=it.next();
            if (tablesIn.endedMods.contains(area.serial) || endedUnit(area.parent)) {
                area.finish(input.now);
                it.remove();
            } else area.sample();
        }
    }

    private static final String SHARDS="tusk_ice_shards", SNOW="tusk_snowball",
        ROLL="modifier_tusk_snowball_movement", RIDER=ROLL+"_friendly",
        WALRUS_PUNCH="tusk_walrus_punch", KICK="tusk_walrus_kick", BUDDIES="tusk_drinking_buddies";
    private record TuskMotion(Cast cast,Modifier mod,int target,int start,Point from,int radius,Area track) {}
    private final Map<Integer,TuskMotion> tuskMotions=new LinkedHashMap<>();
    private final Map<Integer,Object[]> snowballs=new HashMap<>();

    private boolean tuskModifier(Modifier m,int j) throws IOException {
        if (m.isAura() || m.duration()<=0 || input.slot(m.caster())<0) return false;
        boolean carrier=ROLL.equals(m.name()),guest=RIDER.equals(m.name()),air=m.name().equals("modifier_"+WALRUS_PUNCH+"_air_time"),
            kick=m.name().equals("modifier_"+KICK+"_air_time"),pull=m.name().equals("modifier_"+BUDDIES+"_pull");
        String k=air?WALRUS_PUNCH:kick?KICK:pull?BUDDIES:SNOW;
        if (!(carrier||guest||air||kick||pull||m.name().equals("modifier_tusk_snowball_target")||
                m.name().equals("modifier_stunned")) || !k.equals(input.spell(input.entity(m.ability()))) || !rules.enabled(k)) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c!=null && (c.source()!=m.caster() || !k.equals(c.key()) || Math.abs(input.now-c.time())>(k.equals(SNOW)?6200:150))) c=null;
        if (!air && c==null) return false;
        Entity unit=input.entity(m.parent());
        if (carrier && (m.parent()!=c.source() || Math.abs(input.now-c.time())>150)) return false;
        if (guest) {
            int owner=j>=0?j:input.ownerSlot(unit);
            if (m.parent()==c.source() || owner<0 || !Objects.equals(game.team(c.slot()),game.team(owner))) return false;
            if (j<0 && (!"meepo".equals(game.unitName(unit)) || !"meepo".equals(game.heroName(owner)) ||
                    !Boolean.TRUE.equals(p(unit,"m_bIsClone")) || !Boolean.FALSE.equals(p(unit,"m_bIsIllusion")))) return false;
        }
        // A punch may be a passive proc. Only an air-time modifier proves
        // who was lifted. A Snowball launch can also happen automatically.
        Object[] row=a(input.now,j,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),journal.key(k),-1,
            m.duration(),m.ability(),input.mask(unit)&input.mask(input.entity(m.caster())),carrier||c==null?-1:c.id());
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        if (carrier) snowballs.put(m.serial(),row);
        if ((kick && m.parent()!=m.caster() || pull && j>=0) && position(unit)!=null) {
            int radius=kick?250+areaBonus(c):0;
            // A lethal kick closes the public creep's health track at once.
            // The same entity can keep flying until air time actually ends.
            int start=Math.max(input.now,c.time());
            Area track=kick && j<0 && BattleCreeps.kind(name(unit),input.definition(unit),integer(n(unit,"m_iTeamNum"),-1),false)>=0
                ? new Area(c,m.parent(),m.serial(),start,m.duration(),position(unit),BattleRules.ENTITY|BattleRules.SPECIAL) : null;
            tuskMotions.put(m.serial(),new TuskMotion(c,m,j,start,position(unit),radius,track));
        }
        return true;
    }
    private void updateTusk() throws IOException {
        if (!snowballs.isEmpty()) {
            // Read the native moving particle even when it starts and
            // breaks in one packet. CP0 binds the carrier, CP1 the target.
            for (Particle p:particles.values()) if (p.age==0 && SNOW.equals(p.name) &&
                    p.caster==p.binding && good(p.victim))
                for (Object[] r:snowballs.values()) if ((int)r[7]==p.caster && (int)r[13]<0) r[13]=input.now;
            snowballs.entrySet().removeIf(e->tablesIn.endedMods.contains(e.getKey()) || tablesIn.deleted.contains((int)e.getValue()[6]));
        }
        for (var it=tuskMotions.values().iterator();it.hasNext();) {
            TuskMotion motion=it.next();
            Modifier m=motion.mod;
            Area track=motion.track;
            if (track!=null && input.now>=motion.start) track.sample();
            if (!tablesIn.endedMods.contains(m.serial()) && !tablesIn.deleted.contains(m.parent()) && input.now-motion.start<3000) continue;
            it.remove();
            Entity unit=input.entity(m.parent());
            Point dest=position(unit);
            if (!tablesIn.endedMods.contains(m.serial()) || dest==null || input.now<=motion.start || motion.from.distance(dest)<1) continue;
            if (track!=null && !track.changes.isEmpty()) journal.add(journal.regions,motion.start,input.now,motion.cast.id(),m.parent(),
                x(motion.from),y(motion.from),0,m.duration(),track.firstMask,track.evidence,motion.start,
                track.changes,List.of(),BattleRules.BAND,motion.start,m.serial());
            journal.add(journal.moves,motion.start,input.now,motion.cast.id(),motion.target,x(motion.from),y(motion.from),x(dest),y(dest),
                input.mask(unit)&input.mask(input.entity(m.caster())),m.parent(),motion.radius,m.serial());
        }
    }
    private void tuskWall(Object[] flight) throws IOException {
        int cast=(int)flight[6];
        if (cast<0 || !Objects.equals(journal.names.get(SHARDS),flight[2]) || !rules.enabled(SHARDS)) return;
        Object[] c=journal.casts.get(cast);
        if (!flight[2].equals(c[1]) || !flight[7].equals(c[5]) || (int)c[2]<0) return;
        // CP20 is the leading stone, not the centre of the circle. CP1–7
        // alternate left and right. Keep the open ends disconnected.
        for (var entry:particles.entrySet()) {
            Particle p=entry.getValue();
            if (p.age!=1 || p.used || p.shards==null || p.caster!=(int)c[5] || p.origin==null ||
                    !p.origin.near(p.shards[1]) || p.waveDuration<=0 || p.waveDuration>15) continue;
            double vx=(float)flight[12],vy=(float)flight[13],distance=(float)flight[16],speed=Math.hypot(vx,vy);
            if (Math.hypot(p.origin.x()-(float)flight[10]-distance*vx/speed,
                    p.origin.y()-(float)flight[11]-distance*vy/speed)>2) continue;
            List<Integer> stones=new ArrayList<>();
            for (int i:new int[]{6,4,2,1,3,5,7}) {
                Point pt=p.shards[i];
                if (pt==null) return;
                stones.add(input.now);stones.add(x(pt));stones.add(y(pt));stones.add(0);
            }
            int duration=millis(p.waveDuration);
            journal.add(journal.regions,input.now,input.now+duration,cast,0,p.origin.x(),p.origin.y(),0,duration,0,
                BattleRules.PARTICLE|BattleRules.SPECIAL,input.now,List.of(),stones,BattleRules.BARRIER,input.now,entry.getKey());
            p.used=true;
            return;
        }
    }

    private static final String CENTAUR_STOMP="centaur_hoof_stomp", CENTAUR_STAMPEDE="centaur_stampede",
        CENTAUR_HORSE="centaur_work_horse", CENTAUR_MOUNT="centaur_mount",
        STOMP_WINDUP="modifier_"+CENTAUR_STOMP+"_windup", STOMP_IMPACT="centaur_warstomp",
        STAMPEDE_BUFF="modifier_"+CENTAUR_STAMPEDE, HORSE_BUFF="modifier_centaur_hitched_into_cart", MOUNT_BUFF="modifier_centaur_mounted";

    private record CentaurMark(Modifier mod,Object[] row) {}
    private final Map<Integer,CentaurMark> centaurMarks=new LinkedHashMap<>();
    private final Map<Integer,Area> stompWarnings=new LinkedHashMap<>();
    private final Map<Integer,Connection> centaurPassengers=new LinkedHashMap<>();

    private boolean centaur(int handle) {
        int actor=input.slot(handle);
        return actor>=0 && "centaur".equals(game.heroName(actor));
    }

    private boolean centaurModifier(Modifier m,int target,int tick) throws IOException {
        if (m.isAura() || !switch (m.name()) {
            case STOMP_WINDUP,"modifier_stunned",STAMPEDE_BUFF,HORSE_BUFF,MOUNT_BUFF -> true;
            default -> false;
        } || !centaur(m.caster())) return false;
        String ability=input.spell(input.entity(m.ability()));
        if (ability==null || !rules.enabled(ability)) return false;
        if (STOMP_WINDUP.equals(m.name()) && CENTAUR_STOMP.equals(ability)) {
            if (m.parent()!=m.caster() || target<0 || endedUnit(m.parent())) return true;
            Cast cast=castIndex.byAbility.get(m.ability());
            Point origin=position(input.entity(m.parent()));
            if (cast==null || cast.source()!=m.caster() || !CENTAUR_STOMP.equals(cast.key()) ||
                    Math.abs(input.now-cast.time())>70 || origin==null) return true;
            Area z=new Area(cast,m.parent(),m.serial(),Math.max(input.now,cast.time()),m.duration(),origin,
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.WARNING);
            z.radius=z.expected=325+areaBonus(m.caster());
            z.activated=z.from+Math.max(0,m.duration());
            z.firstMask=z.lastMask=input.mask(input.entity(m.parent()));
            z.lastX=origin.ix();z.lastY=origin.iy();
            stompWarnings.put(m.serial(),z);
            journal.note("centaurWindups");
            return true;
        }
        boolean stomp=CENTAUR_STOMP.equals(ability) && "modifier_stunned".equals(m.name());
        boolean stampede=STAMPEDE_BUFF.equals(m.name()) && CENTAUR_STAMPEDE.equals(ability);
        boolean horse=HORSE_BUFF.equals(m.name()) && CENTAUR_HORSE.equals(ability) && m.parent()==m.caster();
        boolean passenger=MOUNT_BUFF.equals(m.name()) && CENTAUR_MOUNT.equals(ability);
        if (!stomp && !stampede && !horse && !passenger) return false;
        if (target<0 || endedUnit(m.parent()) || (stomp||passenger)&&m.parent()==m.caster()) return true;
        Entity rider=input.entity(m.parent()),source=input.entity(m.caster());
        boolean ally=integer(n(rider,"m_iTeamNum"),0)==integer(n(source,"m_iTeamNum"),-1);
        if (ally==stomp) return true;
        if (stampede) {
            Cast cast=castIndex.byAbility.get(m.ability());
            if (cast==null || cast.source()!=m.caster() || !CENTAUR_STAMPEDE.equals(cast.key()) ||
                    Math.abs(input.now-cast.time())>100) return true; // Work Horse's personal application is not a team cast.
        }
        if (passenger) {
            Cast cast=castIndex.byAbility.get(m.ability());
            // A confirmed allied passenger modifier binds the full entity, a
            // cast click or coincident motion alone can never make a ride.
            if (cast==null || !CENTAUR_MOUNT.equals(cast.key()) || cast.source()!=m.caster() ||
                    Math.abs(input.now-cast.time())>1000 || good(cast.target())&&cast.target()!=m.parent() ||
                    !activeCentaurCart(m.caster())) return true;
            Connection link=new Connection(cast,m.serial());
            link.attach(tick,m.parent(),m.serial());
            centaurPassengers.put(m.serial(),link);
        }
        Object[] row=a(input.now,target,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(ability),-1,m.duration(),m.ability(),input.mask(rider)&input.mask(source));
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        centaurMarks.put(m.serial(),new CentaurMark(m,row));
        return true;
    }

    private boolean activeCentaurCart(int source) {
        for (CentaurMark mark:centaurMarks.values()) {
            Modifier m=mark.mod;
            if (m.parent()==source && m.caster()==source && HORSE_BUFF.equals(m.name()) && !tablesIn.endedMods.contains(m.serial()))
                return true;
        }
        return false;
    }

    private void updateCentaur() throws IOException {
        // A successfully finished Stomp, even a miss, has a native impact
        // particle. An expired/interrupted windup alone proves no impact.
        if (!stompWarnings.isEmpty()) for (Particle p:particles.values()) {
            if (p.used || p.age>2 || !STOMP_IMPACT.equals(p.name) || !centaur(p.owner) || p.owner!=p.caster) continue;
            for (Area z:stompWarnings.values()) {
                if (z.parent!=p.owner || !tablesIn.endedMods.contains(z.serial) || p.created<z.from || input.now-z.from>700) continue;
                Point at=position(input.entity(z.parent));
                if (at==null) break;
                int measured=Math.round(p.rx),radius=measured>=325&&measured<=1600&&p.rx==p.ry?measured:z.radius;
                int evidence=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
                journal.add(journal.regions,input.now,input.now,z.cast.id(),z.parent,at.x(),at.y(),radius,0,input.mask(input.entity(z.parent)),evidence,
                    input.now,List.of(),List.of(),0,input.now,z.serial,0,0,input.now,-1,measured,z.expected,input.now,input.now,-1);
                p.used=true;
                journal.note("centaurStomps");
                break;
            }
        }
        for (var it=stompWarnings.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (tablesIn.endedMods.contains(z.serial) || endedUnit(z.parent)) {
                z.activated=input.now;
                z.finish(input.now);
                it.remove();
            } else z.sample();
        }
        for (var it=centaurMarks.entrySet().iterator();it.hasNext();) {
            var e=it.next();
            Modifier m=e.getValue().mod;
            Connection link=centaurPassengers.get(m.serial());
            if (!tablesIn.endedMods.contains(m.serial()) && !endedUnit(m.parent()) && (link==null||!endedUnit(m.caster())&&activeCentaurCart(m.caster()))) continue;
            Object[] row=heroEffects.remove(m.serial());
            if (row!=null) row[9]=input.now;
            if (link!=null) {
                link.close(input.now,false);
                centaurPassengers.remove(m.serial());
            }
            it.remove();
        }
    }

    private static final String TIDE_GUSH="tidehunter_gush", TIDE_KRAKEN="tidehunter_kraken_shell",
        TIDE_ANCHOR="tidehunter_anchor_smash", TIDE_RAVAGE="tidehunter_ravage",
        TIDE_DEAD="tidehunter_dead_in_the_water";
    private static final String TIDE_KRAKEN_BOOST="modifier_"+TIDE_KRAKEN+"_boost",
        TIDE_RAVAGE_MOD="modifier_"+TIDE_RAVAGE, TIDE_DEAD_MOD="modifier_"+TIDE_DEAD,
        TIDE_ANCHOR_UNIT_MOD="modifier_tidehunter_anchor_unit",
        TIDE_AUTO_SMASH_TALENT="special_bonus_unique_tidehunter_smash_on_blubber";
    private record TideMark(Modifier mod,Object[] row) {}
    private record AnchorUnit(int handle,int caster,int ability,int serial,int tick) {}
    private final class TideAnchor {
        final Modifier debuff;
        final AnchorUnit unit;
        final int castId,actor,target,from,normal,anchorMask,targetMask,initX,initY;
        final List<Integer> track=new ArrayList<>();
        int lastX,lastY,lastMask,lastHp;
        TideAnchor(Modifier debuff,AnchorUnit unit,int castId,int actor,int target,Point p,int aMask,int tMask,int hp) {
            this.debuff=debuff;this.unit=unit;this.castId=castId;this.actor=actor;this.target=target;
            this.from=input.now;this.normal=Math.max(0,debuff.duration());
            this.anchorMask=lastMask=aMask;this.targetMask=tMask;
            this.initX=lastX=p.ix();this.initY=lastY=p.iy();
            this.lastHp=Math.max(1,Math.min(16,hp));
            track.add(from);track.add(initX);track.add(initY);track.add(anchorMask);track.add(lastHp);
        }
        void sample(Entity e) throws IOException {
            Point p=position(e);
            if (p==null) return;
            int vis=input.mask(e),hp=Math.max(1,Math.min(16,integer(n(e,"m_iHealth"),lastHp)));
            int px=p.ix(),py=p.iy();
            if (px==lastX && py==lastY && vis==lastMask && hp==lastHp) return;
            journal.point();
            if (!track.isEmpty() && track.get(track.size()-5)==input.now)
                track.subList(track.size()-5,track.size()).clear();
            track.add(input.now);track.add(px);track.add(py);track.add(vis);track.add(hp);
            lastX=px;lastY=py;lastMask=vis;lastHp=hp;
        }
        void finish(int end) throws IOException {
            if (end<=from) return;
            trimAfter(track,5,end-1);
            if (track.isEmpty()) return;
            journal.add(tideAnchors,from,end,castId,actor,target,unit.handle,initX,initY,normal,anchorMask,targetMask,track);
        }
    }
    private final Map<Integer,TideMark> tideMarks=new LinkedHashMap<>();
    private final Map<Integer,AnchorUnit> tideAnchorUnits=new LinkedHashMap<>();
    private final Map<Integer,TideAnchor> liveTideAnchors=new LinkedHashMap<>();
    private final List<Object[]> tideAnchors=new ArrayList<>();
    private final Set<Integer> tideRavageDone=new HashSet<>(), tideAnchorDone=new HashSet<>();
    private final Map<Integer,Integer> tideKrakenPurgeLogs=new HashMap<>();

    private boolean tidehunterModifier(Modifier m,int target) throws IOException {
        if (m.isAura() || target<0 || endedUnit(m.parent())) return false;
        boolean boost=TIDE_KRAKEN_BOOST.equals(m.name()), ravage=TIDE_RAVAGE_MOD.equals(m.name());
        if (!boost && !ravage) return false;
        String skill=boost?TIDE_KRAKEN:TIDE_RAVAGE;
        if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return false;
        int actor=input.slot(m.caster());
        if (actor<0) return false;
        if (boost) {
            if (m.parent()!=m.caster()) return true;
        } else {
            if (m.parent()==m.caster()) return true;
            Entity victim=input.entity(m.parent()), source=input.entity(m.caster());
            if (integer(n(victim,"m_iTeamNum"),0)==integer(n(source,"m_iTeamNum"),-1)) return true;
        }
        int vis=boost?input.mask(input.entity(m.parent())):input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster()));
        Object[] row=a(input.now,target,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(skill),-1,m.duration(),m.ability(),vis);
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        tideMarks.put(m.serial(),new TideMark(m,row));
        return true;
    }

    private void updateTidehunter(int tick) throws IOException {
        for (var it=tideMarks.entrySet().iterator();it.hasNext();) {
            Modifier m=it.next().getValue().mod;
            if (!tablesIn.endedMods.contains(m.serial()) && !endedUnit(m.parent())) continue;
            Object[] row=heroEffects.remove(m.serial());
            if (row!=null) row[9]=input.now;
            it.remove();
        }
        // Register pre-spawned Dead in the Water anchors first so same-tick
        // melee impacts find their exact (caster, ability) unit deterministically.
        if (rules.enabled(TIDE_DEAD)) {
            for (Modifier m:tablesIn.pendingMods) {
                if (!TIDE_ANCHOR_UNIT_MOD.equals(m.name()) || m.isAura() || tablesIn.endedMods.contains(m.serial())
                        || !good(m.parent()) || !good(m.caster()) || !good(m.ability())) continue;
                tideAnchorUnits.put(m.parent(),new AnchorUnit(m.parent(),m.caster(),m.ability(),m.serial(),tick));
            }
            for (var it=liveTideAnchors.values().iterator();it.hasNext();) {
                TideAnchor a=it.next();
                if (tablesIn.endedMods.contains(a.debuff.serial()) || tablesIn.endedMods.contains(a.unit.serial)
                        || endedUnit(a.unit.handle) || endedUnit(a.debuff.parent())) {
                    a.finish(input.now);it.remove();
                } else a.sample(input.entity(a.unit.handle));
            }
            for (Modifier m:tablesIn.pendingMods) {
                if (!TIDE_DEAD_MOD.equals(m.name()) || m.isAura() || tablesIn.endedMods.contains(m.serial())
                        || endedUnit(m.parent()) || liveTideAnchors.containsKey(m.serial())) continue;
                int target=input.slot(m.parent()), actor=input.slot(m.caster());
                if (target<0 || actor<0 || target==actor || !TIDE_DEAD.equals(input.spell(input.entity(m.ability())))) continue;
                AnchorUnit found=null;
                for (AnchorUnit u:tideAnchorUnits.values()) {
                    if (u.caster!=m.caster() || u.ability!=m.ability() || tablesIn.endedMods.contains(u.serial)
                            || endedUnit(u.handle)) continue;
                    Entity anchorEnt=input.entity(u.handle);
                    if (anchorEnt==null || (!"npc_dota_unit_tidehunter_anchor".equals(input.definition(anchorEnt))
                            && !"CDOTA_Unit_Tidehunter_Anchor".equals(name(anchorEnt)))) continue;
                    if (found!=null) {found=null;break;}
                    found=u;
                }
                if (found==null) continue;
                Entity anchorEnt=input.entity(found.handle), victimEnt=input.entity(m.parent());
                Point anchorPos=position(anchorEnt);
                if (anchorPos==null) continue;
                Cast c=castIndex.byAbility.get(m.ability());
                int castId=c!=null && TIDE_DEAD.equals(c.key()) && c.source()==m.caster() && c.ability()==m.ability()
                        && input.now-c.time()<=4000 ? c.id() : -1;
                int hp=integer(n(anchorEnt,"m_iHealth"),16);
                liveTideAnchors.put(m.serial(),new TideAnchor(m,found,castId,actor,target,
                    anchorPos,input.mask(anchorEnt),input.mask(victimEnt),hp));
                // Stop the incoming anchor projectile on the exact landing tick.
                Point victimPos=position(victimEnt);
                if (victimPos!=null) for (var ti=tracking.values().iterator();ti.hasNext();) {
                    Tracking tr=ti.next();
                    if (tr.launch.source()==m.caster() && tr.launch.target()==m.parent()
                            && (tr.launch.ability()==m.ability() || tr.name==journal.key(TIDE_DEAD))) {
                        tr.nativeArrival(victimPos,input.mask(victimEnt));
                        ti.remove();
                        break;
                    }
                }
            }
            for (var it=tideAnchorUnits.values().iterator();it.hasNext();) {
                AnchorUnit u=it.next();
                if (tablesIn.endedMods.contains(u.serial) || endedUnit(u.handle) || tick-u.tick>400) it.remove();
            }
        }
        Set<Integer> purgedHeroes=null;
        for (var entry:particles.entrySet()) {
            int pid=entry.getKey();
            Particle p=entry.getValue();
            if (p.used || p.age!=0 || !"tidehunter_krakenshell_purge".equals(p.name)
                    || !rules.enabled(TIDE_KRAKEN) || !good(p.owner)) continue;
            int actor=input.slot(p.owner);
            if (actor<0 || endedUnit(p.owner)) continue;
            Entity hero=game.hero(actor);
            Entity btn=input.findButton(hero,TIDE_KRAKEN);
            if (btn==null || integer(n(btn,"m_iLevel"),0)<=0) continue;
            if (purgedHeroes==null) purgedHeroes=new HashSet<>();
            purgedHeroes.add(p.owner);
            int hadPurge=Objects.equals(tideKrakenPurgeLogs.get(actor),tick)?1:0;
            journal.add(journal.links,input.now,actor,journal.key("tidehunter_kraken_shell_purge"),actor,0,pid,p.owner,p.owner,
                journal.key(TIDE_KRAKEN),input.now+900,900,handle(btn),input.mask(hero),hadPurge);
            p.used=true;
            journal.note("tideKrakenPurges");
        }
        for (var entry:particles.entrySet()) {
            int pid=entry.getKey();
            Particle p=entry.getValue();
            if (p.used) continue;
            if ("tidehunter_anchor_hero".equals(p.name) && p.age<=1 && rules.enabled(TIDE_ANCHOR)
                    && good(p.owner) && p.rx==p.ry && p.rx==p.rz && p.rx>=300 && p.rx<=2000) {
                int actor=input.slot(p.owner);
                if (actor<0 || endedUnit(p.owner)) continue;
                Entity hero=game.hero(actor);
                Point pos=position(hero);
                if (pos==null) continue;
                int radius=Math.round(p.rx);
                Cast manual=null;
                for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
                    Cast c=it.next();
                    if (input.now-c.time()>100) break;
                    if (!TIDE_ANCHOR.equals(c.key()) || c.source()!=p.owner || Math.abs(c.time()-p.created)>70
                            || tideAnchorDone.contains(c.id())) continue;
                    manual=c;break;
                }
                if (manual!=null) {
                    int at=Math.max(manual.time(),p.created);
                    int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.INSTANT;
                    journal.add(journal.regions,at,at,manual.id(),p.owner,pos.x(),pos.y(),radius,0,input.mask(hero),proof,at,
                        List.of(),List.of(),0,at,0,0,0,at,-1,p.rx,radius,input.now,input.now,-1);
                    tideAnchorDone.add(manual.id());
                    p.used=true;
                    journal.note("tideAnchorManual");
                } else if (p.age==0 && purgedHeroes!=null && purgedHeroes.contains(p.owner)
                        && castIndex.talents.getOrDefault(p.owner,Set.of()).contains(TIDE_AUTO_SMASH_TALENT)) {
                    Entity btn=input.findButton(hero,TIDE_ANCHOR);
                    journal.add(journal.links,input.now,actor,journal.key("tidehunter_anchor_hero"),actor,0,pid,p.owner,p.owner,
                        journal.key(TIDE_ANCHOR),input.now+275,275,handle(btn),input.mask(hero),radius);
                    p.used=true;
                    journal.note("tideAnchorAuto");
                }
            } else if ("tidehunter_spell_ravage".equals(p.name) && p.age<=1 && rules.enabled(TIDE_RAVAGE)
                    && good(p.caster) && p.origin!=null) {
                Cast cast=null;
                for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
                    Cast c=it.next();
                    if (input.now-c.time()>100) break;
                    if (!TIDE_RAVAGE.equals(c.key()) || c.source()!=p.caster || Math.abs(c.time()-p.created)>70
                            || tideRavageDone.contains(c.id())) continue;
                    cast=c;break;
                }
                if (cast==null) continue;
                int expected=1250+areaBonus(cast);
                int measured=p.width>0?Math.round(p.width*2):0;
                if (measured<1000 || measured>2500 || Math.abs(p.rx*4-measured)>2 || Math.abs(p.speed+32-measured)>2)
                    continue;
                int radius=Math.abs(measured-expected)<=2?expected:measured;
                int travel=Math.round(radius*1000f/725f);
                int from=Math.max(cast.time(),p.created);
                int proof=BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.WAVE;
                journal.add(journal.regions,from,from+travel,cast.id(),cast.source(),p.origin.x(),p.origin.y(),radius,travel,
                    input.mask(input.entity(cast.source())),proof,from,List.of(),List.of(),BattleRules.RING,from,0,0,0,from,
                    -1,measured,expected,from,from+travel,-1);
                tideRavageDone.add(cast.id());
                p.used=true;
                journal.note("tideRavages");
            }
        }
    }

    private static final String MALEDICT_MOD="modifier_maledict";
    private static final int MALEDICT_BURST_SOUND=322147376, MALEDICT_BURST_HIT=2048;
    private static final String SD_DISRUPTION="shadow_demon_disruption",
        SD_PURGE="shadow_demon_demonic_purge", SD_CLEANSE="shadow_demon_demonic_cleanse",
        SD_POISON="shadow_demon_shadow_poison", SD_POISON_MOD="modifier_"+SD_POISON;
    private static final int SD_POISON_BURST_SOUND=(int)3414050529L, SD_POISON_BURST_HIT=4096;
    private final Map<Integer,Integer> shadowBurstSounds=new HashMap<>();

    // Native modifier handles identify the recipient and the real ability
    // even when Purge and Cleanse share the same modifier name.
    private boolean shadowDemonStatus(Modifier m,int target) throws IOException {
        if (target<0 || m.isAura() || input.slot(m.caster())<0) return false;
        String ability=input.spell(input.entity(m.ability()));
        if (ability==null || !(m.name().equals("modifier_"+SD_DISRUPTION) && ability.equals(SD_DISRUPTION)
            || m.name().equals("modifier_shadow_demon_purge_slow") && (ability.equals(SD_PURGE)||ability.equals(SD_CLEANSE)))) return false;
        Object[] row=a(input.now,target,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(ability),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())));
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        return true;
    }

    private record Maledict(Modifier mod,int from) {}
    private final Map<Integer,Maledict> maledicts=new HashMap<>();
    private final Map<Integer,Integer> maledictSounds=new HashMap<>();

    @OnMessage(skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent.class)
    public void maledictSound(Context ctx,skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
        // This Source 2 event is emitted on the affected unit for the
        // actual extra pulse. Neither the half-second DoT nor a zero-damage
        // scheduled pulse emits it. Scope the observed hash to supported builds.
        if (!game.active()) return;
        if (m.getSoundeventHash()==SD_POISON_BURST_SOUND) {
            int victim=handle(input.index(m.getSourceEntityIndex()));
            if (input.slot(victim)>=0) shadowBurstSounds.put(victim,ctx.getTick());
            return;
        }
        if (m.getSoundeventHash()==CALL_DOWN_IMPACT_SOUND) {callDownSound(ctx,m);return;}
        if (m.getSoundeventHash()==1913843527 && m.hasSourceEntityIndex() && rules.enabled(FROGSTOMP)) {
            Point center=soundPoint(m);
            if (center!=null) frogSounds.put(handle(input.index(m.getSourceEntityIndex())),center);
            return;
        }
        if (m.getSoundeventHash()==REMNANT_SOUND || m.getSoundeventHash()==VORTEX_SOUND) {
            stormSound(m);return;
        }
        if (m.getSoundeventHash()!=MALEDICT_BURST_SOUND || !rules.enabled("witch_doctor_maledict")) return;
        int target=handle(input.index(m.getSourceEntityIndex()));
        if (input.slot(target)>=0) maledictSounds.put(target,ctx.getTick());
    }

    private boolean exactMaledict(Modifier m,int victimSlot) throws IOException {
        if (!MALEDICT_MOD.equals(m.name()) || m.isAura() || !rules.enabled("witch_doctor_maledict") ||
                !"witch_doctor_maledict".equals(input.spell(input.entity(m.ability())))) return false;
        int actor=input.slot(m.caster());
        if (actor<0 || !"witch_doctor".equals(game.heroName(actor))) return false;
        journal.note("maledictEvidence");
        if (victimSlot>=0) {
            Object[] row=a(input.now,victimSlot,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
                journal.key("witch_doctor_maledict"),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())));
            journal.add(journal.links,row);
            heroEffects.put(m.serial(),row);
            maledicts.put(m.serial(),new Maledict(m,input.now));
        }
        return true;
    }

    private boolean maledictPulse(Log l,int actor,int target,int victim) {
        if (target<0 || actor<0 || !"witch_doctor_maledict".equals(l.name()) ||
                !Objects.equals(maledictSounds.get(victim),l.tick())) return false;
        int owner=handle(game.hero(actor)),matched=0;
        for (Maledict q:maledicts.values()) {
            Modifier m=q.mod;
            if (m.parent()!=victim || m.caster()!=owner || l.time()<q.from ||
                    (m.duration()>0 && l.time()>q.from+m.duration()+70)) continue;
            if (++matched>1) return false;
        }
        return matched==1;
    }

    private static final String SS="shadow_shaman_", SS_HEX=SS+"voodoo",
        SS_SHACKLES=SS+"shackles", SS_FOWL=SS+"fowl_play", SS_URN=SS+"urnaconda", SS_WARDS=SS+"mass_serpent_ward";
    private static final String SS_HEX_TALENT="special_bonus_unique_shadow_shaman_7";
    private static final String SS_WARD_MOD="modifier_shadow_shaman_serpent_ward", SS_JAR="shadowshaman_snake_jar";
    private record ShamanJar(int particle,Cast cast,Point launch,Point impact,int expected,int radius) {}
    private final Map<Integer,ShamanJar> shamanJars=new LinkedHashMap<>();
    private void shamanJar(int id,Particle p) {
        if (!rules.enabled(SS_URN)||!good(p.caster)||p.origin==null||p.axis==null||
             !(p.speed>0&&p.speed<=2500)||p.width!=225) return;
        Cast c=castIndex.closest(SS_URN,p.caster,0,170);
        if (c==null || Math.abs(p.created-c.time())>100 || shamanJars.containsKey(c.id())) return;
        shamanJars.put(c.id(),new ShamanJar(id,c,p.origin,p.axis,c.time()+Math.round(p.speed),(int)p.width));
        p.used=true;
    }
    private Cast shamanWard(Entity e,Entity owner) throws IOException {
        int h=e.getHandle(),ownerHandle=owner.getHandle();
        Modifier lifetime=null;
        for (Modifier m:tablesIn.pendingMods) if (m.parent()==h && m.caster()==ownerHandle && SS_WARD_MOD.equals(m.name())) {
            if (lifetime!=null) return null;
            lifetime=m;
        }
        if (lifetime==null || lifetime.duration()!=15000) {
            // New summoned rows must originate with their actual ordinary
            // cast; do not let an older cast claim a ward of unknown type.
            Cast prev=castIndex.closest(SS_WARDS,ownerHandle,0,2000);
            return prev!=null&&(lifetime!=null&&lifetime.duration()==45000||Math.abs(input.now-prev.time())<=100)?prev:null;
        }
        Point at=position(e);
        ShamanJar observed=null;
        if (at!=null) for (ShamanJar jar:shamanJars.values()) {
            if (jar.cast.source()!=ownerHandle || Math.abs(input.now-jar.expected)>135 ||
                    at.distance(jar.impact)>jar.radius) continue;
            if (observed!=null) return null;
            observed=jar;
        }
        if (observed==null) return null;
        shamanJars.remove(observed.cast.id());
        Cast c=observed.cast;
        // CP0 and CP5 are the native launch and impact; the spawning
        // modifier and full handle prove arrival and ownership.
        if (observed.launch.distance(observed.impact)>1 && input.now>c.time())
            finishShot(new Shot(c,c.time(),observed.launch,observed.impact,
                1000*observed.launch.distance(observed.impact)/(input.now-c.time()),0),observed.particle,input.now,false);
        int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
        journal.add(journal.regions,input.now,input.now,c.id(),0,observed.impact.x(),observed.impact.y(),observed.radius,0,input.mask(e),
            proof,input.now,List.of(),List.of(),0,input.now,0,0,0,input.now,-1,observed.radius,observed.radius,input.now,input.now,c.clickError(observed.impact));
        return c;
    }
    private boolean shamanStatus(Modifier m,int target) throws IOException {
        if (target<0 || m.isAura()) return false;
        String k=switch(m.name()) {
            case "modifier_shadow_shaman_shackles" -> SS_SHACKLES;
            case "modifier_shadow_shaman_voodoo" -> SS_HEX;
            case "modifier_shadow_shaman_self_hex", "modifier_shadow_shaman_chicken_speed" -> SS_FOWL;
            default -> null;
        };
        if (k==null || !rules.enabled(k)) return false;
        int actor=input.slot(m.caster());
        if (actor<0 || (SS_FOWL.equals(k)?m.caster()!=m.parent() ||
              !"shadow_shaman".equals(game.heroName(actor)):!k.equals(input.spell(input.entity(m.ability()))))) return false;
        Object[] row=a(input.now,target,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),journal.key(k),-1,
            m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())),
            SS_HEX.equals(k)&&castIndex.talents.getOrDefault(m.caster(),Set.of()).contains(SS_HEX_TALENT)?1:0);
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        return true;
    }

    private static final String MORPH="morphling_replicate", WAVE="morphling_waveform",
        ADAPTIVE="morphling_adaptive_strike_agi";
    private boolean morphlingState(Modifier m, int j, Cast c) throws IOException {
        if (c==null || m.isAura() || c.slot()<0) return false;
        if (!"morphling".equals(game.heroName(c.slot())) &&
                !(stolenCast(c) && c.ability()==m.ability() && (WAVE.equals(c.key()) || ADAPTIVE.equals(c.key())))) return false;
        // The engine stores Morphling as the parent, and the copied hero
        // as the caster. The manager stays up across many shorter forms.
        boolean manager=m.name().equals("modifier_"+MORPH+"_manager");
        if ((manager || m.name().equals("modifier_"+MORPH)) && MORPH.equals(c.key()) &&
                c.source()==m.parent() && good(c.target()) && c.target()==m.caster() &&
                (input.slot(m.caster())>=0 || (c.flags()&128)!=0) && rules.enabled(MORPH)) {
            // An illusion has its own handle and no roster slot. The
            // manager's log still identifies the copied hero type.
            Object[] row=a(input.now,j,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
                journal.key(c.key()),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())),c.id());
            journal.add(journal.links,row);
            heroEffects.put(m.serial(),row);
            return true;
        }
        boolean wave=WAVE.equals(c.key()) && m.parent()==c.source() && m.name().equals("modifier_"+WAVE) &&
            Math.abs(input.now-c.time())<=70;
        boolean strike=ADAPTIVE.equals(c.key()) && c.target()==m.parent() && m.name().equals("modifier_morphling_adaptive_strike") &&
            input.now>=c.time() && input.now-c.time()<=4000;
        if (!(wave || strike) || m.caster()!=c.source() || !rules.enabled(c.key())) return false;
        // Waveform already advances in the launch packet. Adaptive Strike
        // acquires a moving target at the impact position before pushing it.
        Point origin=wave?actors.previous[j]:position(game.hero(j));
        if (origin!=null && actors.previousHeroHandle[j]==m.parent() && actors.previousHeroAlive[j])
            forced.put(m.serial(),new Motion(c,j,Math.max(input.now,c.time()),origin,input.mask(game.hero(j)),null));
        return true;
    }

    private boolean batriderStatus(Modifier m,int target) throws IOException {
        boolean fly=("modifier_"+FIREFLY).equals(m.name());
        if (target<0 || m.isAura() || !fly && !("modifier_"+LASSO).equals(m.name())) return false;
        String skill=fly?FIREFLY:LASSO;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || c.slot()<0 || Math.abs(input.now-c.time())>100 || !skill.equals(c.key()) ||
                !rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return false;
        int value=c.id();
        if (fly) {
            if (m.parent()!=m.caster() || c.source()!=m.caster() || m.duration()<=0) return false;
            // CP1 is the radius of the fire path, not the debuff on a victim.
            value=0;
            for (Particle p:particles.values()) if (p.age<=1 && FIREFLY.equals(p.name) && p.caster==m.caster() &&
                    p.binding==m.parent() && p.rx==p.ry && p.ry==p.rz && p.rx>=100 && p.rx<=1500)
                value=Math.round(p.rx);
        } else if (c.source()==m.parent() || (c.source()!=m.caster() && ((c.flags()&2)==0 || c.target()!=m.caster()))) return false;
        Object[] row=a(Math.max(input.now,c.time()),target,journal.key(m.name()),c.slot(),m.aura(),m.serial(),m.parent(),c.source(),journal.key(skill),
            -1,m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(c.source())),value);
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        return true;
    }

    // Only an active bunker modifier on a selected hero can hide that hero.
    // Require a direct tomb handle, or a unique ability/owner and co-located
    // tomb. Cooldown, orders and an ally standing nearby do not qualify.
    private void bunker(Modifier m) throws IOException {
        int target=input.slot(m.parent());
        if (target<0 || tablesIn.endedMods.contains(m.serial()) || m.isAura()) return;
        Area found=null;
        Point p=position(input.entity(m.parent()));
        for (Area z:active.values()) {
            if (!UD_TOMB.equals(z.cast.key()) || z.cast.slot()<0 || tablesIn.deleted.contains(z.parent) ||
                    integer(n(input.entity(z.parent),"m_iTeamNum"),-1)!=integer(n(input.entity(m.parent()),"m_iTeamNum"),-2)) continue;
            if (m.caster()!=z.parent && handle(game.reference(input.entity(m.ability()),"m_hOwnerEntity"))!=z.parent &&
                    (m.caster()!=z.cast.source() || m.ability()!=z.cast.ability() || p==null || z.center==null || p.distance(z.center)>64)) continue;
            if (found!=null) return;
            found=z;
        }
        if (found==null) return;
        Object[] row=a(input.now,target,journal.key(m.name()),found.cast.slot(),m.aura(),m.serial(),m.parent(),found.cast.source(),
            journal.key(UD_TOMB),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())),found.parent);
        journal.add(journal.links,row);heroEffects.put(m.serial(),row);
    }
    // The level 25 talent creates a real tombstone without a cast log.
    // Bind its HP modifier to a new tomb and the owner's death in that packet.
    // Reuse Area for its lifetime and visibility, never emit a fabricated cast.
    private boolean deathTomb(Modifier m,int tick) {
        int actor=input.slot(m.caster());
        if (actor<0 || !"undying".equals(game.heroName(actor)) || m.duration()<=0 || !tablesIn.newUnits.contains(m.parent())
                || !castIndex.talents.getOrDefault(m.caster(),Set.of()).contains("special_bonus_unique_undying_3")
                || !UD_TOMB.equals(input.spell(input.entity(m.ability())))) return false;
        Entity tomb=input.entity(m.parent());
        if (handle(game.reference(tomb,"m_hOwnerEntity"))!=m.caster() ||
                !UD_TOMB.equals(rules.summon(game.unitName(tomb),input.definition(tomb)))) return false;
        Cast prior=castIndex.byAbility.get(m.ability());
        if (prior!=null && prior.tick()==tick && prior.source()==m.caster()) return false;
        for (int i=journal.globals.size()-1;i>=0;i--) {
            Object[] r=journal.globals.get(i);
            if ((int)r[5]!=tick) break;
            if ((int)r[1]!=0 || (int)r[2]!=actor) continue;
            Cast source=new Cast(-1,(int)r[0],tick,UD_TOMB,actor,m.caster(),m.ability(),0,m.level(),0,0,null,0,null,null);
            active.put(m.parent(),new Area(source,m.parent(),m.serial(),Math.max(source.time(),input.now),m.duration(),
                position(tomb),BattleRules.ENTITY|BattleRules.SUMMON));
            return true;
        }
        return false;
    }
    private static final String WR_SHACKLE="windrunner_shackleshot", WR_PAIR=WR_SHACKLE+"_pair",
        WR_CONTROL="modifier_windrunner_shackle_shot", WR_RUN="windrunner_windrun",
        WR_FOCUS="windrunner_focusfire", WR_GALE="windrunner_gale_force";
    private final Map<Integer,Float> windTimes=new HashMap<>();
    private final List<WindTarget> windLive=new ArrayList<>();
    private final List<Object[]> windTargets=new ArrayList<>();

    // A pair has two independent controls. The tree variant supplies a
    // world-space CP1 instead of a second handle. Focus Fire uses the same
    // two-endpoint visibility samples but only one self-buff lifetime.
    private final class WindTarget {
        final Cast cast;
        final int kind,from,first,second,one,two,serial,peer;
        final Point tree;
        final List<Integer> track=new ArrayList<>();
        WindTarget(Cast c,int type,int at,Modifier m,int target,int other,Point point) {
            cast=c;kind=type;from=at;first=m.parent();second=target;
            one=input.slot(first);two=input.slot(target);serial=m.serial();peer=other;tree=point;
        }
        boolean sample() throws IOException {
            Entity a=input.entity(first),b=input.entity(second);
            if (tablesIn.endedMods.contains(serial) || peer!=0 && tablesIn.endedMods.contains(peer) ||
                    integer(n(a,"m_iHealth"),0)<=0 || tree==null && integer(n(b,"m_iHealth"),0)<=0)
                return false;
            Point p=position(a),q=tree!=null?tree:position(b);
            if (p==null || q==null) return false;
            int m=input.mask(a),v=input.mask(b),i=track.size()-7;
            // Hero motion already has its own indexed path. Save changes
            // of visibility for both ends, and actual nonhero movement.
            if (i>=0 && (input.now<=track.get(i) || track.get(i+3)==m && track.get(i+6)==v &&
                    (one>=0 || track.get(i+1)==x(p) && track.get(i+2)==y(p)) &&
                    (two>=0 || track.get(i+4)==x(q) && track.get(i+5)==y(q)))) return true;
            journal.point();
            Collections.addAll(track,i<0?from:input.now,x(p),y(p),m,x(q),y(q),v);
            return true;
        }
        void close(int end) throws IOException {
            trimAfter(track,7,end-1);
            if (end>from&&!track.isEmpty()) journal.add(windTargets,from,end,cast.id(),kind,first,one,serial,second,two,peer,track);
        }
    }
    private boolean windState(Modifier m,int j) throws IOException {
        if (j<0 || m.isAura() || m.duration()<=0) return false;
        String k=switch(m.name()) {
            case WR_CONTROL,"modifier_stunned" -> WR_SHACKLE;
            case "modifier_"+WR_RUN -> WR_RUN;
            case "modifier_"+WR_FOCUS -> WR_FOCUS;
            default -> null;
        };
        int owner=input.slot(m.caster());
        if (k==null || owner<0 || !"windrunner".equals(game.heroName(owner)) ||
                !rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability()))) ||
                (k.equals(WR_SHACKLE)?m.parent()==m.caster():m.parent()!=m.caster())) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        boolean self=owner==j && c!=null && c.source()==m.caster() && k.equals(c.key()) && Math.abs(input.now-c.time())<=70;
        Object[] previous=heroEffects.get(m.serial());
        int at=self?c.time():input.now,duration=m.duration();
        if (previous!=null) {
            previous[9]=at;
            Float creation=windTimes.get(m.serial());
            if (creation!=null) duration=Math.max(0,m.duration()+millis(creation-game.startTime())-at);
        }
        Object[] row=a(at,j,journal.key(m.name()),owner,m.aura(),m.serial(),m.parent(),m.caster(),journal.key(k),-1,duration,m.ability(),
            input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())));
        journal.add(journal.links,row);heroEffects.put(m.serial(),row);
        if (self && WR_FOCUS.equals(k)) {
            for (var it=windLive.iterator();it.hasNext();) {
                WindTarget old=it.next();
                if (old.kind==2 && old.first==m.parent()) {old.close(at);it.remove();}
            }
            if (good(c.target()) && c.target()!=m.parent() && (c.flags()&(32|128))==0)
                windLive.add(new WindTarget(c,2,at,m,c.target(),0,null));
        }
        return true;
    }
    private void windPair(Modifier m) {
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || c.source()!=m.caster() || !WR_SHACKLE.equals(c.key()) || c.slot()<0 ||
                !"windrunner".equals(game.heroName(c.slot())) || (int)journal.casts.get(c.id())[7]!=m.parent() ||
                input.now-c.time()>3500 || input.now<c.time() || !rules.enabled(c.key())) return;
        Particle pair=null;
        for (Particle p:particles.values()) if (p.age==0 && p.caster==m.caster() && p.owner==m.parent() &&
                (WR_PAIR.equals(p.name)|| (WR_PAIR+"_tree").equals(p.name))) {
            if (pair!=null) return;
            pair=p;
        }
        if (pair==null) return;
        Float creation=windTimes.get(m.serial());
        int at=creation==null?input.now:millis(creation-game.startTime());
        if (at<c.time() || Math.abs(input.now-at)>70) at=input.now;
        if (pair.name.equals(WR_PAIR+"_tree")) {
            if (pair.end!=null) windLive.add(new WindTarget(c,0,at,m,0,0,pair.end));
            return;
        }
        if (!good(pair.victim)||pair.victim==m.parent()) return;
        for (Modifier target:tablesIn.pendingMods) if (target.parent()==pair.victim && target.caster()==m.caster() &&
                target.ability()==m.ability() && WR_CONTROL.equals(target.name()) && !target.isAura() &&
                !tablesIn.endedMods.contains(target.serial())) {
            windLive.add(new WindTarget(c,1,at,m,target.parent(),target.serial(),null));
            return;
        }
    }
    private void updateWindTargets() throws IOException {
        for (var it=windLive.iterator();it.hasNext();) {
            WindTarget w=it.next();
            if (!w.sample()) {w.close(input.now);it.remove();}
        }
    }

    // The owner's CP3 rotates the particle's local Y axis. Check against
    // the same unit's paired vector and point orders, including very short
    // drags. The caster-to-center vector is unrelated to this direction.
    private void galeAxis(Area z,Particle p) {
        Cast c=z.cast;
        if (!WR_GALE.equals(c.key())||!rules.enabled(c.key())||!(WR_GALE+"_owner").equals(p.name)||
                p.caster!=c.source() || p.origin==null || !p.origin.near(z.center) ||
                p.age!=0 || z.packetStart!=input.now || Math.abs(Math.hypot(p.ux,p.uy)-1)>.001) return;
        Order vector=null;
        for (Order o:commands.orders) {
            if (o.source()!=c.source()||o.ability()!=c.ability()||o.point()==null||o.tick()>c.tick()||c.tick()-o.tick()>BattleCommands.ORDER_TICKS) continue;
            if (o.type()==30) vector=o;
            if (o.type()!=5||vector==null||vector.tick()!=o.tick()||vector.sequence()+1!=o.sequence()||!p.origin.near(o.point())) continue;
            double dx=vector.point().x()-o.point().x(),dy=vector.point().y()-o.point().y(),len=Math.hypot(dx,dy);
            if (len<.1 || dx*p.ux+dy*p.uy<.999*len) continue;
            z.axisEnd=position(z.center.x()+z.radius*p.ux,z.center.y()+z.radius*p.uy);
            if (z.axisEnd!=null) {
                z.evidence|=BattleRules.VECTOR;
                z.radiusAt=z.from;
            }
            return;
        }
    }
    private static final String FISSURE="earthshaker_fissure", TOTEM="earthshaker_enchant_totem",
        SHOCK="earthshaker_aftershock", ECHO="earthshaker_echo_slam";
    private final Map<Integer,Area> ridges=new LinkedHashMap<>();
    private final Map<Integer,Motion> leaps=new HashMap<>();

    // Modifier serials determine identity. Use the combat clock only when the
    // event in this packet agrees with the source, victim and modifier.
    private int statusTime(int tick,int target,int actor,String kind,boolean start,int fallback) {
        if (target<0 || actor<0) return fallback;
        if (!motionTimes.isEmpty()) {
            Integer t=motionTimes.get(new MotionStamp(game.heroName(actor),game.heroName(target),kind,start));
            if (t!=null && t>=0 && Math.abs(t-input.now)<=80) return t;
        }
        // This private motion controller is omitted from the visible event log.
        if (actor==kezSlot && target==actor && KEZ_PULL.equals(kind)) {
            int at=start?kezPullStart:kezPullEnd;
            if (at>=0 && Math.abs(at-input.now)<=80) return at;
        }
        for (int i=game.events().size()-1;i>=0;i--) {
            Object[] e=(Object[])game.events().get(i);
            if ((int)e[0]!=tick) break;
            if (kind.equals(e[5]) && Objects.equals(game.heroName(actor),e[3]) &&
                    Objects.equals(game.heroName(target),e[4]) &&
                    (start?"modifier_add":"modifier_remove").equals(e[2])) {
                int t=millis(((Number)e[1]).doubleValue()-game.startTime());
                if (Math.abs(t-input.now)<=80) return t;
            }
        }
        return fallback;
    }
    private final Map<Integer,Modifier> timedMods=new HashMap<>();
    private void timedLink(Modifier m,int j,int actor,String skill,int tick) throws IOException {
        timedLink(m,j,actor,skill,tick,-1);
    }
    private Object[] timedLink(Modifier m,int j,int actor,String skill,int tick,int cast) throws IOException {
        int from=statusTime(tick,j,actor,m.name(),true,input.now);
        if (cast>=0) from=Math.max(from,(int)journal.casts.get(cast)[0]);
        Object[] prior=heroEffects.get(m.serial());
        if (prior!=null) prior[9]=from;
        Object[] row=a(from,j,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(skill),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())));
        if (cast>=0) {
            row=Arrays.copyOf(row,14);
            row[13]=cast;
        }
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
        timedMods.put(m.serial(),m);
        return row;
    }

    private static final String MAG_WAVE="magnataur_shockwave", SKEWER="magnataur_skewer",
        HORN="magnataur_horn_toss", POLARITY="magnataur_reverse_polarity";
    private boolean nativeMagnus(Cast c) {
        return c!=null && c.slot()>=0 && (c.flags()&33)==0 && good(c.ability()) && c.slot()==input.slot(c.source()) &&
            "magnataur".equals(game.heroName(c.slot())) && rules.enabled(c.key());
    }

    // CP1 carries the radius during the wind-up. Only use the instance
    // attached to this caster and destroyed in the successful cast packet.
    private void polarity(Cast c,Entity unit) throws IOException {
        if (!nativeMagnus(c) || c.origin()==null) return;
        // A purge (e.g. Dark Pact) can finish in the same packet. In that
        // case there is a real pull but no surviving stun serial or timer.
        String stun="modifier_"+POLARITY+"_stun";
        Set<Integer> pulled=new HashSet<>();
        for (Particle p:particles.values()) {
            if (p.age!=0 || !(POLARITY+"_pull").equals(p.name) || p.caster!=c.source() || p.end==null) continue;
            int j=input.slot(p.owner);
            if (j<0 || Objects.equals(game.team(j),game.team(c.slot())) || !pulled.add(j)) continue;
            int from=statusTime(c.tick(),j,c.slot(),stun,true,-1);
            if (from<0 || from!=statusTime(c.tick(),j,c.slot(),stun,false,-1)) continue;
            if (tablesIn.pendingMods.stream().noneMatch(m->m.parent()==p.owner && m.caster()==c.source() &&
                    m.ability()==c.ability() && stun.equals(m.name()) && !tablesIn.endedMods.contains(m.serial())))
                instantPull(c,j,p.end,0);
        }
        int radius=430+areaBonus(c);
        int proof=BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.INSTANT;
        for (int id:endedParticles) {
            Particle p=particles.get(id);
            if (p==null || !POLARITY.equals(p.name) || p.caster!=c.source() || p.chain!=c.source() ||
                    p.ry!=0 || p.rz!=0 || !(p.rx>0)) continue;
            if (p.rx!=radius) return;
            proof|=BattleRules.PARTICLE|BattleRules.SIZE;
            break;
        }
        journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),c.origin().x(),c.origin().y(),radius,0,c.mask()&input.mask(unit),
            proof,c.time(),List.of(),List.of(),BattleRules.RING,c.time(),0);
    }

    // At the hand-off the entity may already be in front of Skewer.
    // The landing attachment still reports the previous controller's end.
    private Point magnusLanding(Cast c,int j) {
        if (j==c.slot() || !(HORN.equals(c.key()) || SKEWER.equals(c.key())) || !nativeMagnus(c)) return null;
        int h=handle(game.hero(j));
        for (Modifier m:tablesIn.pendingMods) if (m.parent()==h && m.caster()==c.source() &&
                "modifier_stunned".equals(m.name()) && HORN.equals(input.spell(input.entity(m.ability()))) &&
                (!HORN.equals(c.key()) || c.ability()==m.ability())) {
            for (Particle p:particles.values()) if (p.age==0 && (HORN+"_land").equals(p.name) &&
                    p.owner==h && p.victim==h) return p.end;
        }
        return null;
    }

    private boolean magnusWaveActive(Cast c) {
        for (Object[] line:linear.values()) if ((int)line[6]==c.id() && (int)line[7]==c.source()) return true;
        for (Linear l:launchData.starts) if (l.source()==c.source() && MAG_WAVE.equals(l.resource())) return true;
        return false;
    }

    private boolean magnusModifier(Modifier m,int tick) throws IOException {
        String skill=switch (m.name()) {
            case "modifier_magnataur_shockwave_pull" -> MAG_WAVE;
            case "modifier_magnataur_skewer_movement","modifier_magnataur_skewer_impact" -> SKEWER;
            case "modifier_magnataur_horn_toss","modifier_stunned" -> HORN;
            case "modifier_magnataur_reverse_polarity_stun" -> POLARITY;
            default -> null;
        };
        if (skill==null || m.isAura() || m.serial()<=0) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        int j=input.slot(m.parent());
        if (j<0 || !nativeMagnus(c) || c.source()!=m.caster() || !skill.equals(c.key()) ||
                !skill.equals(input.spell(input.entity(m.ability())))) return false;
        boolean dash=m.name().endsWith("_movement");
        if (dash ? c.slot()!=j : Objects.equals(game.team(j),game.team(c.slot()))) return false;
        if ("modifier_stunned".equals(m.name())) {
            if (m.duration()<=0 || input.now-c.time()>1200) return false;
            timedLink(m,j,c.slot(),skill,tick,c.id());
            return true;
        }
        if (MAG_WAVE.equals(skill)) {
            if (!magnusWaveActive(c)) return false;
        } else if (SKEWER.equals(skill) && !dash) {
            // The impact controller is distinct from both damage and slow.
            if (input.now-c.time()>3000) return false;
        } else if (c.tick()!=tick) return false;
        // Debuff immunity can leave an ActiveModifiers entry one update
        // after ADD and REMOVE in the same packet. Never tag the next step
        // as a pull or carry. Keep the serial and its true zero interval.
        if (MAG_WAVE.equals(skill) || SKEWER.equals(skill) && !dash) {
            int removed=statusTime(tick,j,c.slot(),m.name(),false,-1);
            if (removed>=0 && removed==statusTime(tick,j,c.slot(),m.name(),true,-1)) {
                Object[] link=timedLink(m,j,c.slot(),skill,tick,c.id());
                link[9]=link[0];
                heroEffects.remove(m.serial(),link);
                timedMods.remove(m.serial());
                return true;
            }
        }
        boolean instant=POLARITY.equals(skill);
        // A same-packet blink finishes before the new Skewer controller.
        Point origin=MAG_WAVE.equals(skill) || SKEWER.equals(skill) && actors.instantCuts.contains(j)
            ?position(game.hero(j)):null;
        if (instant || HORN.equals(skill)) for (Particle p:particles.values()) {
            if (p.age!=0 || p.owner!=m.parent() || p.end==null) continue;
            if (instant ? (POLARITY+"_pull").equals(p.name) && p.caster==c.source() :
                    (HORN+"_debuff").equals(p.name) && p.victim==m.parent()) {
                origin=p.end;
                break;
            }
        }
        displacement(m,c,j,tick,origin,instant);
        return true;
    }

    private boolean shakerModifier(Modifier m,int j,int tick) throws IOException {
        String skill=switch(m.name()) {
            case "modifier_earthshaker_fissure_stun","modifier_earthshaker_fissure_shard" -> FISSURE;
            case "modifier_earthshaker_enchant_totem","modifier_earthshaker_enchant_totem_leap" -> TOTEM;
            case "modifier_stunned" -> SHOCK;
            default -> null;
        };
        if (skill==null || m.isAura() || !rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return false;
        int actor=input.slot(m.caster());
        if (actor<0) return false;
        if (m.name().endsWith("_shard")) return true; // the thinker anchors the wall, not an extra circle
        if (j<0) return false;
        if (m.name().endsWith("_leap")) {
            Cast c=castIndex.byAbility.get(m.ability());
            if (c!=null && c.source()==m.parent() && c.tick()==tick && c.slot()==j && (c.flags()&2)!=0 &&
                    c.target()!=c.source() && c.origin()!=null)
                leaps.put(m.serial(),new Motion(c,j,c.time(),c.origin(),input.mask(input.entity(m.parent())),null));
        } else if (m.duration()>0) timedLink(m,j,actor,skill,tick);
        return true;
    }
    private void shakerPacket(int tick) throws IOException {
        for (var it=leaps.entrySet().iterator();it.hasNext();) {
            var pair=it.next();
            Motion m=pair.getValue();
            if (!tablesIn.endedMods.contains(pair.getKey()) && input.now-m.start()<3000) continue;
            it.remove();
            Point to=position(input.entity(m.cast().source()));
            int end=statusTime(tick,m.target(),m.target(),"modifier_"+TOTEM,true,input.now);
            if (tablesIn.endedMods.contains(pair.getKey()) && to!=null && end>m.start() && m.from().distance(to)>1)
                journal.add(journal.moves,m.start(),end,m.cast().id(),m.target(),x(m.from()),y(m.from()),x(to),y(to),m.visibility());
        }
        for (var it=ridges.entrySet().iterator();it.hasNext();) {
            var pair=it.next();
            Area z=pair.getValue();
            if (input.now>=z.from+z.normal || tablesIn.endedMods.contains(z.serial) || endedParticles.contains(pair.getKey())) {
                z.finish(Math.min(input.now,z.from+z.normal));
                it.remove();
            }
        }
    }
    private void shakerParticle(int id,Particle p) throws IOException {
        if (!good(p.caster)) return;
        if (FISSURE.equals(p.name)) {
            if (p.origin==null || p.end==null || p.origin.distance(p.end)<1 || p.speed<=0 || p.speed>15) return;
            Cast c=castIndex.closest(FISSURE,p.caster,0,100);
            if (c==null || c.slot()<0) return;
            Modifier shard=null;
            for (Modifier m:tablesIn.pendingMods) if (m.caster()==c.source() && m.ability()==c.ability() &&
                    m.name().equals("modifier_earthshaker_fissure_shard")) shard=m;
            // CP0/1 span the rocks, CP2 is their lifetime. FOW radius is
            // not the obstruction width or a list of stunned victims.
            Area z=new Area(c,shard==null?0:shard.parent(),shard==null?0:shard.serial(),c.time(),
                millis(p.speed),p.origin,BattleRules.VECTOR|BattleRules.PARTICLE|BattleRules.SPECIAL);
            z.axisEnd=p.end;
            z.measured=p.fowRadius;
            z.firstMask=input.mask(input.entity(z.parent));
            ridges.put(id,z);
        } else {
            if (p.rx<=0 || p.rx>2000 || p.rx!=p.ry) return;
            if (p.origin!=null && p.owner!=p.caster) {
                // A line of ground pulses starts at the exact CP0 of a
                // live Shard thinker. Coalesce them without refreshing it.
                for (Area z:ridges.values()) if (z.cast.source()==p.caster && z.serial>0 && p.origin.near(z.center))
                    z.waves.addAll(List.of(Math.max(p.created,z.from),x(p.origin),y(p.origin),Math.round(p.rx)));
            } else if (p.owner==p.caster) {
                Cast trigger=null;
                for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
                    Cast c=it.next();
                    if (c.source()!=p.caster || c.slot()<0) continue;
                    if ((FISSURE.equals(c.key())||ECHO.equals(c.key())) && Math.abs(c.time()-input.now)<=80 ||
                            TOTEM.equals(c.key()) && (Math.abs(c.time()-input.now)<=80 ||
                            input.now-c.time()<3000 && tablesIn.pendingMods.stream().anyMatch(m->m.caster()==c.source() &&
                                m.ability()==c.ability() && m.name().equals("modifier_"+TOTEM)))) {
                        trigger=c;break;
                    }
                }
                Point point=position(input.entity(p.owner));
                if (trigger==null || point==null) return;
                int at=TOTEM.equals(trigger.key())?statusTime(input.packetTick,trigger.slot(),trigger.slot(),
                    "modifier_"+TOTEM,true,Math.max(input.now,trigger.time())):trigger.time();
                if (!Objects.equals(lastShock.put(p.owner,at),at)) {
                    journal.add(journal.regions,at,at,trigger.id(),p.owner,point.x(),point.y(),Math.round(p.rx),0,input.mask(input.entity(p.owner)),
                        BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SECONDARY,
                        at,List.of(),List.of(),BattleRules.RING,at,0,0,0,at,-1,p.rx,0,input.now,input.now,-1,journal.key(SHOCK));
                }
            }
        }
        p.used=true;
    }
    private final Map<Integer,Integer> lastShock=new HashMap<>();

    private static final String RIKI_BLINK="riki_blink_strike", TRICKS="riki_tricks_of_the_trade";
    private boolean riki(Cast c) {
        return c.slot()>=0 && "riki".equals(game.heroName(c.slot())) && (c.flags()&(1|32|256))==0 && rules.enabled(c.key());
    }
    static int blinkTarget(int flags,boolean selected,int team,int ownTeam,String unit) {
        if ((flags&128)!=0) return 5;
        if (selected && (team==2 || team==3)) return team==ownTeam?2:1;
        if ("npc_dota_creep_lane".equals(unit) || "npc_dota_creep_siege".equals(unit)) return 3;
        if ("npc_dota_creep_neutral".equals(unit) || "npc_dota_roshan".equals(unit) ||
                "npc_dota_miniboss".equals(unit)) return 4;
        return 6;
    }
    private void rikiBlink(Cast c,Entity unit) throws IOException {
        // CP0 is the departure. CP1 binds the arriving hero and can precede
        // the next movement sample. CP3 identifies the unit jumped to.
        if (c.origin()==null || actors.previousHeroHandle[c.slot()]!=c.source()) return;
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || !RIKI_BLINK.equals(p.name) || p.caster!=c.source() ||
                    p.victim!=c.source() || !good(p.chain) || p.origin==null || p.end==null ||
                    p.origin.distance(p.end)<=1 || p.origin.distance(c.origin())<=1) continue;
            Entity target=input.entity(p.chain);
            int team=integer(n(target,"m_iTeamNum"),0);
            int kind=blinkTarget(c.flags(),input.slot(p.chain)>=0,team,integer(n(unit,"m_iTeamNum"),0),game.unitName(target));
            actors.instantCuts.add(c.slot());
            actors.paths[c.slot()].at(c.time(),p.end,input.mask(unit),true);
            journal.add(journal.moves,c.time(),c.time(),c.id(),c.slot(),x(p.origin),y(p.origin),x(p.end),y(p.end),
                actors.previousHeroMask[c.slot()]&input.mask(unit),team,p.chain,kind);
            p.used=true;
            return;
        }
    }

    private static final String DAGGER="phantom_assassin_stifling_dagger", STRIKE="phantom_assassin_phantom_strike",
        BLUR="phantom_assassin_blur", FAN="phantom_assassin_fan_of_knives";

    private void assassinCast(Cast c,Entity unit) throws IOException {
        int j=c.slot();
        if (j<0 || c.origin()==null || (c.flags()&(32|256))!=0 || !rules.enabled(c.key())) return;
        if (FAN.equals(c.key())) {
            int radius=550+areaBonus(c),flags=BattleRules.ENTITY|BattleRules.SPECIAL;
            for (Particle p:particles.values()) if (p.age==0 && p.caster==c.source() &&
                    p.name.equals("phantom_assassin_shard_fan_of_knives") && Math.round(p.fowRadius)==radius) {
                flags|=BattleRules.PARTICLE;break;
            }
            journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),c.origin().x(),c.origin().y(),radius,0,input.mask(unit),
                flags|BattleRules.INSTANT,c.time(),List.of(),List.of(),BattleRules.RING,c.time(),0);
            return;
        }
        // Use CP0 from the start particle. An order alone also occurs on
        // blocked attempts. The destination is the caster, never the target.
        Point before=null;
        boolean landed=false;
        for (Particle p:particles.values()) if (p.age==0 && p.caster==c.source()) {
            if (p.name.equals(STRIKE+"_start")) before=p.origin;
            if (p.name.equals(STRIKE+"_end")) landed=true;
        }
        if (before==null && landed && actors.previousHeroHandle[j]==c.source()) before=actors.previous[j];
        if (before==null || before.distance(c.origin())<=1) return;
        int team=integer(n(input.entity(c.target()),"m_iTeamNum"),0);
        actors.instantCuts.add(j);
        actors.paths[j].at(c.time(),c.origin(),input.mask(unit),true);
        journal.add(journal.moves,c.time(),c.time(),c.id(),j,x(before),y(before),x(c.origin()),y(c.origin()),
            actors.previousHeroMask[j]&input.mask(unit),team,c.target());
    }

    private static final String VACUUM="dark_seer_vacuum", SHELL="dark_seer_ion_shell",
        SURGE="dark_seer_surge", PUNCH="dark_seer_normal_punch", TRAIL=SURGE+"_trail";
    private static final int SHELL_UNIT=0,WALL_COPY=1,PUNCH_COPY=2,PUNCH_PUSH=3,SURGE_PATCH=4,COPY_PUSH=5,COPY_STUN=6;
    private final List<Object[]> seerUnits=new ArrayList<>();
    private final Map<Integer,SeerUnit> seerLive=new LinkedHashMap<>();
    private final Map<Integer,Motion> pulls=new LinkedHashMap<>();
    private final Map<Integer,Modifier> surging=new LinkedHashMap<>();
    private final Map<Integer,Area> walls=new LinkedHashMap<>();
    private record PunchTrigger(int time,Modifier mod,int model) {}
    private final List<PunchTrigger> punchTriggers=new ArrayList<>();

    // A duplicate is its own entity. Never follow its model's selected hero.
    private final class SeerUnit {
        final int from,kind,actor,target,original,wall;
        final Modifier mod;
        final List<Integer> path=new ArrayList<>();
        SeerUnit(int at,int kind,int actor,int target,Modifier m,int original,int wall) {
            from=at;this.kind=kind;this.actor=actor;this.target=target;
            mod=m;this.original=original;this.wall=wall;
        }
        void sample(int at,Point p,int vis) throws IOException {
            if (p==null) return;
            int n=path.size();
            if (n>0 && (at<=path.get(n-4) ||
                    path.get(n-3)==p.ix() && path.get(n-2)==p.iy() && path.get(n-1)==vis)) return;
            journal.point();
            path.add(at);path.add(p.ix());path.add(p.iy());path.add(vis);
        }
        void finish(int end) throws IOException {
            if (end<=from || path.isEmpty()) return;
            trimAfter(path,4,end);
            if (!path.isEmpty()) journal.add(seerUnits,from,end,kind,actor,target,mod.parent(),original,
                mod.ability(),mod.serial(),wall,path);
        }
    }
    private boolean seerModifier(Modifier m,int tick) throws IOException {
        if (m.isAura()) return false;
        int actor=input.slot(m.caster()),j=input.slot(m.parent());
        if (m.name().equals("modifier_darkseer_wallofreplica_illusion") ||
                m.name().equals("modifier_darkseer_normal_punch_illusion")) {
            if (j<0 && m.parent()==m.caster()) seerCopy(m);
            return true;
        }
        if (actor<0) return false;
        String k=switch(m.name()) {
            case "modifier_dark_seer_vacuum" -> VACUUM;
            case "modifier_dark_seer_surge" -> SURGE;
            case "modifier_dark_seer_ion_shell" -> SHELL;
            case "modifier_stunned","modifier_knockback" -> PUNCH;
            default -> null;
        };
        if (k==null || !rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability())))) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (VACUUM.equals(k)) {
            if (j>=0 && c!=null && c.source()==m.caster() && c.tick()==tick && actors.previous[j]!=null)
                pulls.put(m.serial(),new Motion(c,j,c.time(),actors.previous[j],input.mask(input.entity(m.parent())),null));
        } else if (PUNCH.equals(k) && j<0) {
            int model=integer(n(input.entity(m.parent()),"m_hReplicatingOtherHeroModel"),0);
            if (input.slot(model)>=0 && m.duration()>0) {
                int type=m.name().equals("modifier_knockback")?COPY_PUSH:COPY_STUN;
                seerLive.put(m.serial(),new SeerUnit(input.now,type,actor,input.slot(model),m,model,m.duration()));
            }
        } else if (PUNCH.equals(k) && m.name().equals("modifier_knockback")) {
            if (j>=0 && m.duration()>0) {
                int at=statusTime(tick,j,actor,m.name(),true,input.now);
                SeerUnit u=new SeerUnit(at,PUNCH_PUSH,actor,j,m,m.parent(),0);
                u.sample(at,actors.previous[j],input.mask(input.entity(m.parent())));
                seerLive.put(m.serial(),u);
            }
        } else if (m.duration()>0) {
            if (SURGE.equals(k)) surging.put(m.serial(),m);
            if (j>=0) timedLink(m,j,actor,k,tick);
            else if (SHELL.equals(k)) {
                int at=c!=null && c.tick()==tick && c.source()==m.caster()?c.time():input.now;
                SeerUnit u=new SeerUnit(at,SHELL_UNIT,actor,-1,m,m.parent(),0);
                u.sample(at,position(input.entity(m.parent())),input.mask(input.entity(m.parent())));
                seerLive.put(m.serial(),u);
            }
        }
        return true;
    }
    private void seerCopy(Modifier m) throws IOException {
        boolean wall=m.name().equals("modifier_darkseer_wallofreplica_illusion");
        String skill=wall?"dark_seer_wall_of_replica":PUNCH;
        if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return;
        Entity e=input.entity(m.parent());
        int original=integer(n(e,"m_hReplicatingOtherHeroModel"),0),j=input.slot(original);
        if (j<0 || !Objects.equals(input.definition(e),game.heroName(j))) return;
        int actor=-1,anchor=0;
        if (wall) {
            // CP1 binds original -> replica. Its remaining lifetime selects
            // the source thinker even if several walls share the ability.
            for (Particle p:particles.values()) if (p.age==0 && p.name.equals("dark_seer_wall_of_replica"+"_replicate")
                    && p.owner==original && p.victim==m.parent()) {
                for (Area z:walls.values()) if (z.cast.source()==p.caster && z.cast.ability()==m.ability() &&
                        Math.abs(z.from+z.normal-input.now-m.duration())<=120) {
                    if (anchor!=0) return;
                    actor=z.cast.slot();anchor=z.parent;
                }
                // A contact in the wall's creation packet precedes the
                // particle-area pass. Its thinker is already in this packet.
                for (Modifier w:tablesIn.pendingMods) if (w.name().equals("modifier_"+skill) && w.caster()==p.caster &&
                        w.ability()==m.ability() && Math.abs(w.duration()-m.duration())<=100) {
                    if (anchor!=0) return;
                    actor=input.slot(w.caster());anchor=w.parent();
                }
            }
        } else {
            // Punch can hit an illusion or stun without a knockback.
            for (PunchTrigger hit:punchTriggers) if (hit.model==original && hit.mod.ability()==m.ability() &&
                    input.now-hit.time>=0 && input.now-hit.time<1000) {
                if (actor>=0) return;
                actor=input.slot(hit.mod.caster());anchor=hit.mod.parent();
            }
        }
        if (actor<0 || integer(n(e,"m_iTeamNum"),-1)!=integer(n(game.hero(actor),"m_iTeamNum"),-2) ||
                handle(game.reference(e,"m_hOwnerEntity"))!=handle(game.reference(game.hero(actor),"m_hOwnerEntity"))) return;
        seerLive.put(m.serial(),new SeerUnit(input.now,wall?WALL_COPY:PUNCH_COPY,actor,j,m,original,anchor));
    }
    private void seerPacket(int tick) throws IOException {
        for (var it=pulls.entrySet().iterator();it.hasNext();) {
            var entry=it.next();Motion m=entry.getValue();
            if (!tablesIn.endedMods.contains(entry.getKey()) && input.now-m.start()<1500) continue;
            it.remove();
            Point dest=position(game.hero(m.target()));
            int end=statusTime(tick,m.target(),m.cast().slot(),"modifier_"+VACUUM,false,input.now);
            if (tablesIn.endedMods.contains(entry.getKey()) && dest!=null && end>m.start() && m.from().distance(dest)>1)
                journal.add(journal.moves,m.start(),end,m.cast().id(),m.target(),x(m.from()),y(m.from()),x(dest),y(dest),m.visibility());
        }
        for (var it=seerLive.values().iterator();it.hasNext();) {
            SeerUnit u=it.next();Modifier m=u.mod;
            Entity e=input.entity(m.parent());
            boolean done=tablesIn.endedMods.contains(m.serial()) || tablesIn.deleted.contains(m.parent()) || e==null ||
                integer(n(e,"m_iHealth"),1)<=0;
            int t=done && u.kind==PUNCH_PUSH?statusTime(tick,u.target,u.actor,m.name(),false,input.now):input.now;
            if (!done || u.kind==PUNCH_PUSH || u.kind==COPY_PUSH) u.sample(Math.max(t,u.from),position(e),input.mask(e));
            if (done) {u.finish(t);it.remove();}
        }
        punchTriggers.removeIf(hit->input.now-hit.time>=1000);
        walls.values().removeIf(z->tablesIn.endedMods.contains(z.serial)||tablesIn.deleted.contains(z.parent)||input.now>=z.from+z.normal);
    }
    private void surgePatch(int id,Particle p) throws IOException {
        if (p.origin==null || !good(p.caster) || !(p.speed>0 && p.speed<=15 && p.width>0 && p.width<=1000)) return;
        // Each emitted particle has its own thinker, centre, size and expiry.
        // A toggle-off, Blink or gap in vision never creates an interpolated strip.
        Modifier carrier=null;
        float nearest=100;
        for (Modifier m:surging.values()) {
            Point xy=position(input.entity(m.parent()));
            if (xy==null) continue;
            float distance=xy.distance(p.origin);
            int j=input.slot(m.parent());
            if (j>=0 && actors.previous[j]!=null) distance=Math.min(distance,actors.previous[j].distance(p.origin));
            if (distance<nearest) {nearest=distance;carrier=m;}
        }
        if (carrier==null) return;
        int actor=input.slot(carrier.caster());
        if (actor<0) return;
        int radius=Math.round(p.width);
        journal.add(seerUnits,input.now,input.now+millis(p.speed),SURGE_PATCH,actor,input.slot(carrier.parent()),p.caster,
            carrier.parent(),carrier.ability(),carrier.serial(),radius,
            List.of(input.now,x(p.origin),y(p.origin),input.mask(input.entity(p.caster))));
        p.used=true;
    }

    private static final String SPLINTER="winter_wyvern_splinter_blast", CURSE="winter_wyvern_winters_curse",
        CONTROLLED="modifier_"+CURSE, FROZEN=CONTROLLED+"_aura";
    private static final String LIGHT="keeper_of_the_light_", ILLUMINATE=LIGHT+"illuminate",
        INNER="huskar_inner_fire", BLIND=LIGHT+"blinding_light", FORM=LIGHT+"spirit_form", WISP=LIGHT+"will_o_wisp";
    private record Charge(Cast cast,Modifier mod,Point origin,Point aim,int from) {}
    private final Map<Integer,Charge> charges=new LinkedHashMap<>();
    private final Map<Integer,Object[]> lightWaves=new LinkedHashMap<>();

    private void startCharge(Modifier m,int tick) {
        Cast c=castIndex.byAbility.get(m.ability());
        Point origin=position(input.entity(m.parent()));
        if (origin==null || c==null || c.tick()!=tick || !ILLUMINATE.equals(c.key()) ||
                c.slot()<0 || c.source()!=m.caster() || m.duration()<=0) return;
        Point aim=c.click();
        if (m.parent()!=c.source()) {
            // The independent charge has its own ground anchor and forward vector.
            for (Particle p:particles.values()) if (p.age==0 && p.caster==c.source() &&
                    (ILLUMINATE+"_charge_spirit_form").equals(p.name) && origin.near(p.end) &&
                    Math.abs(Math.hypot(p.ux,p.uy)-1)<.01)
                aim=position(origin.x()+p.ux*1000,origin.y()+p.uy*1000);
        }
        charges.put(m.serial(),new Charge(c,m,origin,aim,Math.max(c.time(),input.now)));
    }

    private boolean waveOf(Particle p,Cast c,Point origin) {
        double speed=Math.hypot(p.ux,p.uy);
        return p.age==0 && !p.used && ILLUMINATE.equals(p.name) && p.caster==c.source() &&
            origin!=null && origin.near(p.origin) && p.width>0 && p.width<=2000 &&
            p.waveDuration>0 && p.waveDuration<=8 && speed>0 && speed<5000;
    }
    private void emitWave(Cast c,int id,Particle p,int start) throws IOException {
        p.used=true;
        Object[] row=a(start,start+millis(p.waveDuration),journal.key(ILLUMINATE),c.slot(),-1,2,c.id(),c.source(),0,id,
            p.origin.x(),p.origin.y(),p.ux,p.uy,0,0,Math.round(Math.hypot(p.ux,p.uy)*p.waveDuration),0,p.width,p.width);
        journal.add(journal.flights,row);
        lightWaves.put(id,row);
    }

    // A stop order does not create a projectile. Only accept the wave emitted
    // by this caster at this charge's anchor, even when the channel was cut.
    private void updateLight(int tick) throws IOException {
        for (var it=charges.values().iterator();it.hasNext();) {
            Charge q=it.next();
            Cast c=q.cast;
            boolean ended=tablesIn.endedMods.contains(q.mod.serial())||tablesIn.deleted.contains(q.mod.parent());
            int release=0,close=input.now;
            for (var pair:particles.entrySet()) {
                Particle p=pair.getValue();
                if (!waveOf(p,c,q.origin)) continue;
                boolean manual=commands.orders.stream().anyMatch(o->o.source()==c.source() && o.tick()>=tick-1 &&
                    o.tick()>=c.tick() && (ILLUMINATE+"_end").equals(o.key()));
                release=input.now-q.from>=q.mod.duration()-35?1:manual?2:3;
                Cast stop=manual?castIndex.closest(ILLUMINATE+"_end",c.source(),0,70):null;
                int start=stop!=null && stop.tick()==tick?Math.max(input.now,stop.time()):input.now;
                emitWave(c,pair.getKey(),p,start);
                close=start;
                break;
            }
            if (!ended && release==0 && input.now-q.from<=q.mod.duration()+100) continue;
            it.remove();
            if (close>q.from) journal.add(journal.channels,q.from,close,c.id(),q.mod.duration(),c.ability(),x(q.origin),y(q.origin),
                -4,q.mod.parent(),x(q.aim),y(q.aim),release);
        }
        // Spirit Form can expire in the cast packet. Match both anchors
        // before the particle loop advances the age of either particle.
        for (var pair:particles.entrySet()) {
            Particle p=pair.getValue();
            if (p.age!=0 || p.used || !ILLUMINATE.equals(p.name) || !good(p.caster)) continue;
            Cast c=castIndex.closest(ILLUMINATE,p.caster,0,70);
            if (c==null || c.slot()<0 || c.tick()!=tick || !waveOf(p,c,c.origin())) continue;
            for (Particle q:particles.values()) if (q.age==0 && q.caster==c.source() &&
                    (ILLUMINATE+"_charge_spirit_form").equals(q.name) && p.origin.near(q.end)) {
                emitWave(c,pair.getKey(),p,Math.max(input.now,c.time()));
                break;
            }
        }
        for (var it=lightWaves.entrySet().iterator();it.hasNext();) {
            var pair=it.next();
            Object[] wave=pair.getValue();
            if (endedParticles.contains(pair.getKey())) wave[1]=input.now;
            if ((int)wave[1]<=input.now) it.remove();
        }
    }

    private static final String TORRENT="kunkka_torrent", MARK="kunkka_x_marks_the_spot", TIDAL="kunkka_tidal_wave";
    private int kunkkaBonus(Cast c) {
        return areaBonus(c)+(castIndex.talents.getOrDefault(c.source(),Set.of()).contains("special_bonus_spell_aoe_75")?75:0);
    }
    private final Map<Integer,Area> xMarks=new LinkedHashMap<>();
    private void kunkkaState(Modifier m,int j,int tick) throws IOException {
        String skill=switch(m.name()) {
            case "modifier_kunkka_torrent" -> TORRENT;
            case "modifier_kunkka_x_marks_the_spot" -> MARK;
            case "modifier_knockback" -> TIDAL;
            default -> null;
        };
        if (skill==null || j<0 || m.isAura() || m.duration()<=0 || !rules.enabled(skill)) return;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || c.slot()<0 || c.source()!=m.caster() || !skill.equals(c.key()) ||
                !skill.equals(input.spell(input.entity(m.ability()))) || input.now-c.time()>4000) return;
        if (MARK.equals(skill) && (c.tick()!=tick || c.target()!=m.parent())) return;
        timedLink(m,j,c.slot(),skill,tick);
        Entity hero=game.hero(j);
        Point at=position(hero);
        if (TIDAL.equals(skill) && at!=null) {
            // Disarm and motion are independent. Only the knockback serial
            // owns displacement, including when it is removed early.
            forced.put(m.serial(),new Motion(c,j,input.now,at,input.mask(hero),null));
        }
        if (!MARK.equals(skill)) return;
        // A moving target may have taken a step by the end of the packet.
        // The CP0 fallback in the X tether is the actual position marked.
        for (Particle p:particles.values()) if (p.age==0 && p.caster==m.caster() && p.binding==m.parent() &&
                "kunkka_spell_x_spot".equals(p.name) && p.origin!=null) {
            int start=(int)heroEffects.get(m.serial())[0];
            Area z=new Area(c,m.parent(),m.serial(),start,m.duration(),p.origin,
                BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL);
            z.firstMask=input.mask(hero);
            xMarks.put(m.serial(),z);
            break;
        }
    }
    private void closeMark(Area z,int end,int tick) throws IOException {
        z.finish(end);
        int j=input.slot(z.parent);
        if (j<0 || actors.previousHeroHandle[j]!=z.parent || !actors.previousHeroAlive[j] || !awake(game.hero(j))) return;
        Point before=actors.previous[j],after=position(game.hero(j));
        if (before==null || after==null || before.near(after)) return;
        // The one-second return marker exists on actual returns, including
        // natural expiry. Dispel, death or a Return order alone is insufficient.
        for (Modifier marker:tablesIn.pendingMods) if (marker.parent()==z.parent && marker.caster()==z.cast.source() &&
                marker.ability()==z.cast.ability() && "modifier_kunkka_x_marks_the_spot_marker".equals(marker.name())) {
            Cast button=castIndex.closest("kunkka_return",z.cast.source(),0,100);
            int manual=button!=null && button.tick()==tick ? button.id() : -1;
            int vis=actors.previousHeroMask[j]&input.mask(game.hero(j));
            journal.add(journal.moves,end,end,z.cast.id(),j,before.ix(),before.iy(),after.ix(),after.iy(),vis,z.serial,manual);
            actors.paths[j].at(end,after,input.mask(game.hero(j)),true);
            actors.instantCuts.add(j);
            return;
        }
    }
    private void torrentSplash(Particle p) {
        if (p.origin==null) return;
        Area candidate=null;
        for (Area z:active.values()) {
            if (!TORRENT.equals(z.cast.key()) || z.cast.source()!=p.caster || !p.origin.near(z.center) ||
                    Math.abs(input.now-z.from-1600)>150 || (z.evidence&BattleRules.PARTICLE)!=0) continue;
            if (candidate!=null) return;
            candidate=z;
        }
        if (candidate!=null) {
            candidate.activated=input.now;
            candidate.residual=Math.round(p.origin.distance(candidate.center)*1000);
            candidate.evidence|=BattleRules.PARTICLE;
            p.used=true;
        }
    }

    // The Aghanim's hull resource itself is called "...ship_cannons".
    // Each launch has its own marker; the cannonballs have none. Keep
    // the first hull alive to bind a second even after a refresh or steal.
    private record Ship(Cast cast,Point origin,Point end,int radius,int start) {}
    private final Map<Integer,Ship> ships=new HashMap<>();
    private void shipLaunch(Linear l,int tick) {
        boolean upgraded="kunkka_ghost_ship_cannons".equals(l.resource());
        if (!upgraded && !"kunkka_ghost_ship".equals(l.resource())) return;
        double speed=Math.hypot(l.vx(),l.vy());
        if (Math.abs(speed-650)>1 || Math.abs(l.distance()-2000)>1 || l.ax()!=0 || l.ay()!=0) return;
        Point end=position((float)(l.origin().x()+l.distance()*l.vx()/speed),(float)(l.origin().y()+l.distance()*l.vy()/speed));
        if (end==null) return;
        Cast c=castIndex.closest("kunkka_ghostship",l.source(),0,100);
        if (c!=null && (c.tick()!=tick || ((c.flags()&2)!=0)!=upgraded)) c=null;
        if (upgraded) for (Ship prior:ships.values()) if (prior.cast.source()==l.source() && (prior.cast.flags()&2)!=0 &&
                Math.abs(input.now-prior.start-2500)<100 && prior.origin.near(l.origin()) && prior.end.near(end)) {
            if (c!=null) return;
            c=prior.cast;
        }
        if (c==null || c.slot()<0 || c.source()!=l.source() || !good(c.ability())) return;
        for (Particle p:particles.values()) if (!p.used && p.age==0 && p.caster==c.source() &&
                "kunkka_ghostship_marker".equals(p.name) && end.near(p.origin) &&
                p.rx>=450 && p.rx<2000 && p.rx==p.ry && p.rx==p.rz && Math.abs(l.fowRadius()-p.rx)<1) {
            ships.put(l.id(),new Ship(c,l.origin(),p.origin,Math.round(p.rx),input.now));
            p.used=true;
            return;
        }
    }
    private void shipImpact(Ship ship,int id) throws IOException {
        if (Math.abs(input.now-ship.start-2000000d/650)>100) return;
        int flags=BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.INSTANT;
        journal.add(journal.regions,input.now,input.now,ship.cast.id(),id,ship.end.x(),ship.end.y(),ship.radius,0,0,flags,input.now,
            List.of(),List.of(),0,input.now,0,0,0,input.now,-1,ship.radius,ship.radius,ship.start,input.now,-1);
    }

    private void heroLink(Modifier m,int target,String ability) throws IOException {
        Object[] row=a(input.now,target,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(ability),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())));
        if (FROZEN.equals(m.name())) {
            row=java.util.Arrays.copyOf(row,14);
            row[13]=525+areaBonus(m.caster());
        }
        journal.add(journal.links,row);
        heroEffects.put(m.serial(),row);
    }

    private static final String ASSASSINATE="sniper_assassinate", GRENADE="sniper_concussive_grenade",
        GRENADE_MODEL="sniper_shard_concussive_grenade_model", GRENADE_SLOW="modifier_"+GRENADE+"_slow";
    private static final long UNIT_DISARMED=1L<<1;
    private record SniperTarget(Modifier mod,Cast cast,int slot,int start,int mask,Point origin,Area copy) {}
    private final Map<Integer,SniperTarget> sniperTargets=new LinkedHashMap<>();
    private final List<Particle> grenadeLaunches=new ArrayList<>();

    private boolean meepoCopy(Entity unit) {
        int owner=input.ownerSlot(unit);
        return owner>=0 && "meepo".equals(game.heroName(owner)) && "meepo".equals(game.unitName(unit))
            && Boolean.TRUE.equals(p(unit,"m_bIsClone")) && Boolean.FALSE.equals(p(unit,"m_bIsIllusion"));
    }
    private boolean sniperModifier(Modifier m,int tick) throws IOException {
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if (actor<0 || m.isAura()) return false;
        if (("modifier_"+ASSASSINATE).equals(m.name())) {
            Entity button=input.entity(m.ability());
            if (!rules.enabled(ASSASSINATE) || !ASSASSINATE.equals(input.spell(button)) ||
                    !Boolean.TRUE.equals(p(button,"m_bInAbilityPhase"))) return false;
            int aim=game.hasUpgrade(m.caster(),true)?500:2000;
            if (target<0) {
                Entity unit=input.entity(m.parent());
                if (!meepoCopy(unit)) return false;
                Point origin=position(unit);
                if (origin==null) return true;
                // The cast is recorded only at release. Sample the actual
                // copy now and bind it only after a matching successful cast.
                Cast pending=new Cast(-1,input.now,tick,ASSASSINATE,actor,m.caster(),m.ability(),m.parent(),m.level(),0,0,null,0,null,null);
                Area copy=new Area(pending,m.parent(),m.serial(),input.now,aim,origin,BattleRules.ENTITY|BattleRules.SPECIAL);
                copy.bindingName=journal.key(m.name());
                sniperTargets.put(m.serial(),new SniperTarget(m,pending,target,input.now,input.mask(unit),copy.center,copy));
                return true;
            }
            // The lock can outlive the cast phase. Its advertised lifetime
            // includes travel and must not be used as the aim duration.
            Object[] row=a(input.now,target,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
                journal.key(ASSASSINATE),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())),aim);
            journal.add(journal.links,row);heroEffects.put(m.serial(),row);
            return true;
        }
        boolean slow=GRENADE_SLOW.equals(m.name());
        if ((!slow && !"modifier_knockback".equals(m.name())) || !rules.enabled(GRENADE) ||
                !GRENADE.equals(input.spell(input.entity(m.ability())))) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || !GRENADE.equals(c.key()) || c.source()!=m.caster() || Math.abs(c.time()-input.now)>1000) return true;
        Entity unit=input.entity(m.parent());
        Point origin=position(unit);
        if (origin==null || target<0 && !meepoCopy(unit)) return true;
        if (slow && (m.parent()==m.caster() || !disarmed(unit))) return true;
        int start=c.tick()==tick?c.time():Math.max(c.time(),input.now);
        if (target>=0) start=Math.max(c.time(),modifierTime(target,tick,m.name(),"modifier_add",start));
        Area copy=null;
        if (target<0) {
            // Copies share a combat-log name. Keep their actual positions,
            // visibility and serials, never the selected hero's path.
            copy=new Area(c,m.parent(),m.serial(),start,m.duration(),origin,BattleRules.ENTITY|BattleRules.SPECIAL);
            copy.bindingName=journal.key(m.name());
        }
        sniperTargets.put(m.serial(),new SniperTarget(m,c,target,start,input.mask(unit),origin,copy));
        return true;
    }
    private static boolean disarmed(Entity unit) {
        Number flags=n(unit,"m_nUnitState64");
        return flags!=null && (flags.longValue()&UNIT_DISARMED)!=0;
    }
    private void updateSniper(int tick) throws IOException {
        for (var it=sniperTargets.values().iterator();it.hasNext();) {
            SniperTarget z=it.next();
            Modifier m=z.mod;
            Entity u=input.entity(m.parent());
            boolean slow=GRENADE_SLOW.equals(m.name());
            boolean ended=tablesIn.endedMods.contains(m.serial())||!awake(u)||slow&&!disarmed(u);
            if (z.copy!=null && u!=null) z.copy.sample();
            if (!ended && game.active()) continue;
            it.remove();
            int end=ended?input.now:input.now+1;
            if (z.slot>=0 && tablesIn.endedMods.contains(m.serial()))
                end=modifierTime(z.slot,tick,m.name(),"modifier_remove",end);
            if (ASSASSINATE.equals(z.cast.key())) {
                Cast shot=castIndex.byAbility.get(m.ability());
                if (shot!=null && ASSASSINATE.equals(shot.key()) && shot.source()==m.caster() &&
                        shot.target()==m.parent() && shot.time()>=z.start && shot.time()<end)
                    z.copy.finish(end,shot.id());
            } else if (z.copy!=null) {
                if (!ended) z.copy.evidence|=BattleRules.CLIPPED;
                z.copy.finish(end);
            } else if (slow) {
                journal.add(journal.links,z.start,z.slot,journal.key(m.name()),z.cast.slot(),m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key(GRENADE),end,m.duration(),m.ability(),z.mask,z.cast.id());
            } else {
                Point dest=position(u);
                if (tablesIn.endedMods.contains(m.serial())&&z.slot==input.slot(m.parent())&&end>z.start&&dest!=null&&!z.origin.near(dest))
                    journal.add(journal.moves,z.start,end,z.cast.id(),z.slot,x(z.origin),y(z.origin),x(dest),y(dest),
                        z.mask&input.mask(u),-1,0,m.parent());
            }
        }
    }

    // The transition is a separate modifier, absent from the combat
    // log. Its removal need not mean the hero actually transformed.
    private void wolfShift(Modifier m,int tick) throws IOException {
        // Bite applies the caster's Shapeshift ability to the ally.
        // Keep the source cast and native modifier distinct.
        if (!SHIFT.equals(input.spell(input.entity(m.ability())))) return;
        Cast c=m.parent()==m.caster()?castIndex.byAbility.get(m.ability()):castIndex.closest(WOLF_BITE,m.caster(),0,1800);
        boolean prep=WOLF_PREP.equals(m.name());
        if (m.isAura() || c==null || c.slot()<0 || c.source()!=m.caster() || !rules.enabled(c.key()) ||
                (c.flags()&(1|32))!=0 || !"lycan".equals(game.heroName(c.slot())) ||
                !(SHIFT.equals(c.key())?m.parent()==c.source():WOLF_BITE.equals(c.key())&&m.parent()==c.target()) ||
                (prep?c.tick()!=tick:Math.abs(c.time()-input.now)>1800)) return;
        int target=input.slot(m.parent());
        if (target>=0) {
            if (prep) {
                Object[] link=a(c.time(),target,journal.key(m.name()),c.slot(),m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key(c.key()),-1,m.duration(),c.ability(),input.mask(input.entity(m.parent())),c.id());
                journal.add(journal.links,link);
                heroEffects.put(m.serial(),link);
                timedMods.put(m.serial(),m);
            }
            return; // the hero's successful form is already in events
        }
        // A Bear or a second hero body must keep its own path even
        // when its combat-log name matches a selected hero.
        if (!WOLF_BITE.equals(c.key()) || !good(m.parent()) || !awake(input.entity(m.parent()))) return;
        Area z=new Area(c,m.parent(),m.serial(),Math.max(input.now,c.time()),m.duration(),position(input.entity(m.parent())),
            BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.CLONE_BUFF);
        z.bindingName=journal.key(m.name());
        cloneBuffs.put(m.serial(),z);
    }

    private static final String ODDS="legion_commander_overwhelming_odds", DUEL="legion_commander_duel",
        PRESS="legion_commander_press_the_attack", PRESS_MOD="modifier_"+PRESS;

    // The area particle has no owner. Require a matching ground order or
    // self-cast, or a victory on the same unit as the new self buff.
    private void pressArea(Modifier m,int tick) throws IOException {
        if (!game.hasUpgrade(m.caster(),true)) return;
        Cast c=castIndex.byAbility.get(m.ability());
        boolean manual=c!=null && c.tick()==tick && c.source()==m.caster() && PRESS.equals(c.key());
        Point center=position(input.entity(m.caster()));
        if (manual) {
            if (c.click()!=null) center=c.click();
            else if (c.target()!=m.caster()) return;
        } else {
            c=castIndex.closest(DUEL,m.caster(),0,10000);
            if (c==null) return;
            boolean won=false;
            for (Particle p:particles.values()) if (p.age==0 && p.owner==m.caster() &&
                    "legion_commander_duel_victory".equals(p.name)) won=true;
            if (!won) return;
        }
        int radius=500+areaBonus(m.caster());
        for (Particle p:particles.values()) if (p.age==0 && !p.used && (PRESS+"_aoe").equals(p.name) &&
                p.origin!=null && p.origin.near(center) && p.rx==radius && p.ry==0 && p.rz==0) {
            int at=(int)heroEffects.get(m.serial())[0];
            int flags=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
            if (!manual) flags|=BattleRules.SECONDARY;
            journal.add(journal.regions,at,at,c.id(),m.caster(),p.origin.x(),p.origin.y(),radius,0,input.mask(input.entity(m.caster())),flags,
                at,List.of(),List.of(),0,at,m.serial(),0,0,at,-1,p.rx,radius,input.now,input.now,c.clickError(p.origin),journal.key(PRESS));
            p.used=true;
            return;
        }
    }

    private static final String TB_IMAGE="terrorblade_conjure_image", TB_REFLECT="terrorblade_reflection",
        TB_WAVE="terrorblade_terror_wave", TB_META="terrorblade_metamorphosis", TB_SUNDER="terrorblade_sunder",
        TB_AURA="modifier_"+TB_META+"_transform_aura", TB_SLOW="modifier_"+TB_REFLECT+"_slow";
    private boolean terrorRoster;
    private final Map<Integer,Integer> mirrors=new HashMap<>();
    private final List<Object[]> sunders=new ArrayList<>();
    private final Set<String> otherHealthChanges=new HashSet<>();
    private final int[] priorHealth=new int[10],priorMax=new int[10];
    private int healthTick=-1;
    private final Map<Integer,Integer> reflectionStart=new HashMap<>();
    private record ExchangeHealth(int tick,String actor,String target,boolean copy,int before,int after) {}
    private final List<ExchangeHealth> sunderHealth=new ArrayList<>();
    private void terrorPacket(int tick) {
        if (!mirrors.isEmpty()) mirrors.entrySet().removeIf(e->tablesIn.endedMods.contains(e.getValue())||tablesIn.deleted.contains(e.getKey()));
        for (Modifier m:tablesIn.pendingMods)
            if (m.name().equals("modifier_terrorblade_reflection_invulnerability")) mirrors.put(m.parent(),m.serial());
        for (int i=0;i<10;i++) {
            priorHealth[i]=integer(n(game.hero(i),"m_iHealth"),0);
            priorMax[i]=integer(n(game.hero(i),"m_iMaxHealth"),0);
        }
        healthTick=tick;
        otherHealthChanges.clear();sunderHealth.clear();
    }
    // Require the two reciprocal beam bindings in the cast packet. An
    // order, a health change or a visible cast alone could be a blocked spell.
    private void sunder(Cast c) throws IOException {
        if (c.slot()<0||!good(c.ability())||!rules.enabled(TB_SUNDER)||c.tick()!=input.packetTick) return;
        int forward=0,back=0;
        for (Particle p:particles.values()) if (p.age==0&&p.owner==c.source()&&p.name.equals(TB_SUNDER)) {
            if (p.binding==c.source()) {
                if (forward!=0) return;
                forward=p.victim;
            } else if (p.victim==c.source()) {
                if (back!=0) return;
                back=p.binding;
            }
        }
        if (!good(forward)||forward!=back||forward==c.source()||good(c.target())&&c.target()!=forward) return;
        int target=input.slot(forward);
        Replica copy=copies.get(forward);
        if (target<0&&(copy==null||tablesIn.endedMods.contains(copy.birth.serial()))||
                (target<0)!=((c.flags()&128)!=0)) return;
        Entity a=input.entity(c.source()),b=input.entity(forward);
        if (!awake(a)||!awake(b)||!input.sameSource(c.targetName(),b)) return;
        int j=c.slot();
        boolean prior=healthTick==input.packetTick-1;
        boolean src=prior&&actors.previousHeroHandle[j]==c.source()&&!otherHealthChanges.contains(game.heroName(j));
        boolean dst=prior&&(copy!=null||actors.previousHeroHandle[target]==forward)&&!otherHealthChanges.contains(c.targetName());
        int prevTargetMask=copy==null?actors.previousHeroMask[target]:copy.flags&15;
        int[] sourceHp=exchangeValues(c,a,src?priorHealth[j]:0,priorMax[j],false);
        int[] targetHp=exchangeValues(c,b,dst?(copy==null?priorHealth[target]:copy.hp):0,
            copy==null?priorMax[target]:copy.max,copy!=null);
        journal.add(sunders,Math.max(input.now,c.time()),c.id(),forward,copy==null?0:copy.birth.serial(),
            input.mask(a)&actors.previousHeroMask[j],input.mask(b)&prevTargetMask,
            sourceHp[0],sourceHp[1],sourceHp[2],sourceHp[3],targetHp[0],targetHp[1],targetHp[2],targetHp[3]);
    }
    // Prefer a Sunder-specific health event, especially when a ward hit
    // or heal precedes it in this packet. Never swap rounded percentages.
    private int[] exchangeValues(Cast c,Entity unit,int before,int max,boolean copy) {
        int after=integer(n(unit,"m_iHealth"),0),endMax=integer(n(unit,"m_iMaxHealth"),0);
        ExchangeHealth match=null;
        for (ExchangeHealth row:sunderHealth) if (row.tick==c.tick()&&row.copy==copy&&
                game.heroName(c.slot()).equals(row.actor)&&input.sameSource(row.target,unit)) {
            if (match!=null) return new int[4];
            match=row;
        }
        if (match!=null&&max==endMax&&match.before>0&&match.before<=max&&match.after>0&&match.after<=max) {
            before=match.before;after=match.after;
        }
        return new int[]{before,max,after,endMax};
    }
    // Reflection's hand particles are bound to the caster. As with Lion
    // AoE Hex, corroborate the target order against the actual recipients.
    // The hand effect starts the cast phase. Ignore the stream of new
    // orders during that phase, even orders received on the release tick.
    private void reflection(Cast c) throws IOException {
        if (!rules.enabled(TB_REFLECT)||c.slot()<0||!good(c.ability())) return;
        int expected=400+areaBonus(c);
        List<Point> victims=new ArrayList<>();
        for (Modifier m:tablesIn.pendingMods) if (m.caster()==c.source()&&m.ability()==c.ability()&&m.name().equals(TB_SLOW)) {
            Point p=position(input.entity(m.parent()));
            if (p!=null) victims.add(p);
        }
        int phase=reflectionStart.getOrDefault(c.source(),-1);
        if (phase<0||phase>c.tick()||c.tick()-phase>18) return;
        Point center=null;
        int selected=-1;
        for (Order o:commands.orders) {
            if (o.source()!=c.source()||o.ability()!=c.ability()||o.tick()>phase||phase-o.tick()>BattleCommands.ORDER_TICKS||
                    o.type()!=5||o.point()==null||!TB_REFLECT.equals(o.key())) continue;
            if (selected==o.tick()&&!center.near(o.point())) return;
            center=o.point();selected=o.tick();
        }
        if (center==null||victims.isEmpty()&&selected!=phase) return;
        for (Point victim:victims) if (victim.distance(center)>expected+48) return;
        int at=Math.max(c.time(),input.now);
        journal.add(journal.regions,at,at,c.id(),0,center.x(),center.y(),expected,0,0,
            BattleRules.SPECIAL|BattleRules.INSTANT|BattleRules.SIZE,at,List.of(),List.of(),0,at,0);
    }
    private void terrorWave(Particle p) throws IOException {
        if (p.used||p.origin==null||p.binding!=p.owner||!good(p.owner)||!rules.enabled(TB_WAVE)||
                p.rx<100||p.rx>4000||p.rx!=p.ry||p.rx!=p.rz||p.width<=0||p.width>4000) return;
        Cast c=castIndex.closest(TB_WAVE,p.owner,0,900);
        if (c==null||c.slot()<0||input.now<c.time()||!flashes.add(c.id())) return;
        p.used=true;
        int duration=millis(p.width/p.rx);
        journal.add(journal.regions,input.now,input.now,c.id(),p.owner,p.origin.x(),p.origin.y(),p.width,duration,input.mask(input.entity(p.owner)),
            BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT,
            input.now,List.of(),List.of(),BattleRules.RING,input.now,0);
    }
    private boolean terrorModifier(Modifier m,int tick) throws IOException {
        String key=switch(m.name()) {
            case TB_SLOW -> TB_REFLECT;
            case "modifier_terrorblade_fear" -> TB_WAVE;
            case TB_AURA,"modifier_"+TB_META -> TB_META;
            default -> null;
        };
        if (key==null||!key.equals(input.spell(input.entity(m.ability())))||!rules.enabled(key)) return false;
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if (actor>=0&&target>=0) timedLink(m,target,actor,key,tick);
        else if (m.name().equals("modifier_"+TB_META)&&m.parent()==m.caster())
            timedLink(m,-1,-1,key,tick);
        return true;
    }

    private static final String LIFT="rubick_telekinesis", LAND=LIFT+"_land", FADE_BOLT="rubick_fade_bolt",
        STEAL="rubick_spell_steal", LIFT_MOD="modifier_"+LIFT;
    private final Map<Integer,Area> lifts=new LinkedHashMap<>();
    private final List<Object[]> fadeBolts=new ArrayList<>(),spellSteals=new ArrayList<>();
    private record Bounce(Cast cast,int target,int at) {}
    private final List<Bounce> boltHeads=new ArrayList<>();
    private record Theft(Cast cast,int flight,int first,int second) {}
    private final Map<Integer,Theft> returningSpells=new HashMap<>();

    // The land buttons can be pressed several times. The marker supplies a
    // direction and a revised throw clock, never the actual impact position.
    private void updateLifts(int tick) throws IOException {
        for (var it=lifts.values().iterator();it.hasNext();) {
            Area lift=it.next();
            Cast c=lift.cast;
            int target=input.slot(lift.parent);
            Particle landed=null;
            for (Particle p:particles.values()) {
                if (p.age!=0 || p.caster!=c.source() || p.origin==null) continue;
                if (LAND.equals(p.name) && p.binding==lift.parent) landed=p;
                if (!(LIFT+"_marker").equals(p.name) || p.rx<=0 || p.rx>3) continue;
                Cast direction=castIndex.closest(c.source()==lift.parent?LAND+"_self":LAND,c.source(),0,120);
                if (direction==null || direction.tick()!=tick || direction.time()<c.time()) continue;
                journal.point();
                lift.waves.add(direction.time());lift.waves.add(p.origin.ix());lift.waves.add(p.origin.iy());
                lift.waves.add(millis(p.rx));
            }
            if (!tablesIn.endedMods.contains(lift.serial) && !tablesIn.deleted.contains(lift.parent) && landed==null) {
                lift.sample();
                continue;
            }
            int stop=statusTime(tick,target,c.slot(),LIFT_MOD,false,input.now);
            if (target<0 && landed!=null) for (Modifier m:tablesIn.pendingMods) {
                if (m.ability()==c.ability() && m.caster()==c.source() && "modifier_stunned".equals(m.name())
                        && input.slot(m.parent())>=0) {
                    stop=statusTime(tick,input.slot(m.parent()),c.slot(),m.name(),true,input.now);
                    break;
                }
            }
            lift.finish(stop);
            it.remove();
            if (landed==null || stop<=lift.from || c.level()<1 || c.level()>4) continue;
            Point q=landed.origin;
            int radius=275+c.level()*25+areaBonus(c);
            journal.add(journal.regions,stop,stop,c.id(),lift.parent,q.x(),q.y(),radius,0,input.mask(input.entity(lift.parent)),
                BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.INSTANT,
                stop,List.of(),List.of(),0,stop,lift.serial);
        }
    }

    // The first bolt binds both endpoints. Each subsequent particle binds
    // only CP1; CP0 supplies its measured launch position. Match exactly one
    // live chain, never interpolate over a missing bounce or a second cast.
    private void fadeBolt(Particle p,int tick) throws IOException {
        boolean first=(FADE_BOLT+"_head").equals(p.name);
        if (p.age!=0 || !good(p.victim) || !good(p.caster) || !rules.enabled(FADE_BOLT)) return;
        int previous=p.binding;
        Cast c;
        if (first) {
            c=castIndex.closest(FADE_BOLT,p.caster,0,120);
            if (c==null || c.tick()!=tick || c.slot()<0 || c.source()!=previous) return;
        } else {
            if (p.owner!=p.victim || p.origin==null) return;
            Bounce prior=null;
            for (Bounce b:boltHeads) {
                if (b.cast.source()!=p.caster || input.now-b.at<150 || input.now-b.at>350 || b.target==p.victim) continue;
                if (prior!=null) {journal.note("ambiguousFadeBolt");return;}
                prior=b;
            }
            if (prior==null) {journal.note("unmatchedFadeBolt");return;}
            c=prior.cast;
            previous=prior.target;
            boltHeads.remove(prior);
        }
        boltHeads.add(new Bounce(c,p.victim,input.now));
        if (p.origin==null || p.end==null || previous==p.victim) return;
        int at=first?c.time():statusTime(tick,input.slot(p.victim),c.slot(),"modifier_"+FADE_BOLT+"_debuff",true,input.now);
        journal.add(fadeBolts,Math.max(at,c.time()),c.id(),previous,p.victim,input.slot(previous),input.slot(p.victim),
            p.origin.ix(),p.origin.iy(),p.end.ix(),p.end.iy(),input.mask(input.entity(previous)),input.mask(input.entity(p.victim)));
    }

    // Slot 3 receives the new spell. With Scepter slot 4 may receive
    // the previous spell; optional companion buttons can change as well.
    private int stolenSlot(Entity unit,int i) {
        return handle(game.reference(unit,"m_vecAbilities."+SHORT[i]));
    }
    private void spellReceived(Modifier m,int tick) throws IOException {
        Theft theft=returningSpells.get(m.ability());
        if (theft==null || m.caster()!=m.parent() || m.parent()!=theft.cast.source() || m.serial()<=0 ||
                m.duration()<=0 || m.isAura() || tablesIn.endedMods.contains(m.serial())) return;
        Entity owner=input.entity(m.parent());
        int primary=stolenSlot(owner,3);
        Entity button=input.entity(primary);
        String k=input.spell(button);
        if (!good(primary) || k==null || k.startsWith("rubick_") || k.startsWith("item_") ||
                !Boolean.TRUE.equals(p(button,"m_bStolen")) || Boolean.TRUE.equals(p(button,"m_bHidden")) ||
                integer(n(button,"m_iLevel"),0)<=0 || integer(n(owner,"m_iHealth"),0)<=0 ||
                primary==theft.first || primary==theft.second) return;
        Cast c=theft.cast;
        int at=statusTime(tick,c.slot(),c.slot(),m.name(),true,input.now);
        if (at<c.time() || at-c.time()>5000 || journal.key(k)<0) return;
        journal.add(spellSteals,at,c.id(),journal.key(k),primary,m.serial(),theft.flight);
        returningSpells.remove(m.ability());
    }

    private void rubickPacket(int tick) throws IOException {
        if (!boltHeads.isEmpty()) boltHeads.removeIf(b->input.now-b.at>350);
        if (!returningSpells.isEmpty()) returningSpells.values().removeIf(s->input.now-s.cast.time()>5000);
        for (Launch l:launchData.launches) {
            if (l.attack() || !good(l.ability()) || !good(l.source())) continue;
            Cast c=castIndex.byAbility.get(l.ability());
            if (c==null || !STEAL.equals(c.key()) || c.tick()!=tick || c.target()!=l.source() ||
                    c.source()!=l.target() || c.slot()<0 || !"rubick".equals(game.heroName(c.slot())) ||
                    !rules.enabled(STEAL)) continue;
            Entity r=input.entity(c.source());
            returningSpells.put(l.ability(),new Theft(c,l.id(),stolenSlot(r,3),stolenSlot(r,4)));
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (("modifier_"+STEAL).equals(m.name())) spellReceived(m,tick);
            if (!LIFT_MOD.equals(m.name()) || m.isAura() || m.serial()<=0 || !rules.enabled(LIFT)) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null || c.tick()!=tick || c.source()!=m.caster() || c.slot()<0 || !LIFT.equals(c.key())) continue;
            lifts.put(m.serial(),new Area(c,m.parent(),m.serial(),c.time(),m.duration(),position(input.entity(m.parent())),
                BattleRules.ENTITY|BattleRules.SPECIAL));
        }
        if (!lifts.isEmpty()) updateLifts(tick);
    }

    private static final String DK_FIREBALL="dragon_knight_fireball", DK_TAIL="dragon_knight_dragon_tail",
        DK_FORM="dragon_knight_elder_dragon_form", DK_DRAGON="modifier_dragon_knight_dragon_form";
    private int dkSlot=-1;
    private boolean dragonModifier(Modifier m,int tick) throws IOException {
        if (dkSlot<0 || m.isAura() || m.caster()!=handle(game.hero(dkSlot))) return false;
        String skill=input.spell(input.entity(m.ability()));
        if (DK_FORM.equals(skill) && m.parent()==m.caster() && DK_DRAGON.equals(m.name()) && rules.enabled(DK_FORM)) {
            timedLink(m,dkSlot,dkSlot,DK_FORM,tick);
            return true;
        }
        if (!DK_TAIL.equals(skill) || !"modifier_stunned".equals(m.name()) || !rules.enabled(DK_TAIL)) return false;
        int victim=input.slot(m.parent());
        if (victim>=0) timedLink(m,victim,dkSlot,DK_TAIL,tick);
        Cast c=castIndex.byAbility.get(m.ability());
        Point point=position(input.entity(m.parent()));
        if (point!=null && c!=null && DK_TAIL.equals(c.key()) && c.source()==m.caster() && c.target()==m.parent() &&
                c.time()<=input.now && input.now-c.time()<=2500 && flashes.add(c.id())) {
            int at=statusTime(tick,victim,dkSlot,m.name(),true,input.now),radius=50+areaBonus(c);
            at=Math.max(at,c.time());
            journal.add(journal.regions,at,at,c.id(),m.parent(),point.x(),point.y(),radius,0,input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())),
                BattleRules.INSTANT|BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE,at,
                List.of(),List.of(),0,at,m.serial(),0,0,at,-1,0,radius,input.now,input.now,-1);
        }
        return victim>=0;
    }
    private void dragonFireballs(int tick) throws IOException {
        if (dkSlot<0 || !rules.enabled(DK_FIREBALL)) return;
        final int h=handle(game.hero(dkSlot));
        Modifier born=null;
        Cast c=null;
        for (Modifier m:tablesIn.pendingMods) {
            if (!("modifier_"+DK_FIREBALL).equals(m.name())||m.duration()<=0||!good(m.parent())||tablesIn.endedMods.contains(m.serial())) continue;
            Cast candidate=castIndex.byAbility.get(m.ability());
            if (candidate==null || !DK_FIREBALL.equals(candidate.key()) || candidate.source()!=m.caster() ||
                    Math.abs(candidate.time()-input.now)>100 || (candidate.flags()&4)==0) continue;
            // A copy or stolen cast in the same packet makes an unbound
            // ground particle ambiguous. Do not assign it by proximity.
            if (born!=null) return;
            born=m;c=candidate;
        }
        if (born==null || c.source()!=h || active.containsKey(born.parent())) return;
        Particle ground=null;
        boolean castMarker=false;
        int particle=-1;
        for (var e:particles.entrySet()) {
            Particle p=e.getValue();
            if (p.age!=0 || p.origin==null) continue;
            if ("dragon_knight_shard_fireball_cast".equals(p.name) && p.caster==h && p.binding==h)
                castMarker=true;
            if (!"dragon_knight_shard_fireball".equals(p.name) || p.used ||
                    p.end==null || !p.origin.near(p.end) || endedParticles.contains(e.getKey())) continue;
            if (ground!=null) return;
            ground=p;particle=e.getKey();
        }
        if (!castMarker || ground==null) return;
        int at=Math.max(c.time(),input.now),radius=radius(c);
        if (radius<275 || radius>900) return;
        Area zone=new Area(c,born.parent(),born.serial(),at,born.duration(),ground.origin,
            BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL);
        zone.radius=zone.expected=radius;
        zone.threadParticle=particle;
        active.put(born.parent(),zone);
        ground.used=true;
    }

    private static final String SB_CHARGE="spirit_breaker_charge_of_darkness",
        SB_BASH="spirit_breaker_greater_bash", SB_NET="spirit_breaker_nether_strike",
        SB_POCKET="spirit_breaker_planar_pocket";
    private int sbSlot=-1,sbWindup=-1,sbWindHandle;
    private Point sbPrevious;
    private int sbPreviousMask;

    private boolean breakerModifier(Modifier m,int tick) throws IOException {
        if (sbSlot<0 || m.isAura() || m.caster()!=handle(game.hero(sbSlot))) return false;
        String key=switch(m.name()) {
            case "modifier_spirit_breaker_charge_of_darkness" -> SB_CHARGE;
            case "modifier_spiritbreaker_greater_bash_knockback" -> SB_BASH;
            case "modifier_spirit_breaker_planar_pocket" -> SB_POCKET;
            default -> null;
        };
        int target=input.slot(m.parent());
        if (key==null || target<0 || !rules.enabled(key) || !key.equals(input.spell(input.entity(m.ability())))) return false;
        timedLink(m,target,sbSlot,key,tick);
        return true;
    }
    private void breakerPacket(int tick) throws IOException {
        Entity hero=game.hero(sbSlot),ability=input.findButton(hero,SB_NET);
        int h=handle(hero);
        if (!good(h) || !rules.enabled(SB_NET)) return;
        Point pt=position(hero);
        int vis=input.mask(hero);
        boolean preparing=Boolean.TRUE.equals(p(ability,"m_bInAbilityPhase")) &&
            integer(n(hero,"m_iHealth"),0)>0;
        Cast cast=castIndex.byAbility.get(handle(ability));
        if (cast!=null && cast.source()==h && SB_NET.equals(cast.key()) && cast.tick()==tick) {
            if (sbWindup>=0 && sbWindHandle==h && cast.time()>sbWindup)
                phase(sbWindup,cast.time(),sbSlot,SB_NET,h,-1,null,null,0,1000,0);
            if (input.slot(cast.target())>=0 && sbPrevious!=null && pt!=null && sbPrevious.distance(pt)>=22 &&
                    (sbWindHandle==h || actors.previousHeroHandle[sbSlot]==h))
                phase(cast.time(),cast.time()+1,sbSlot,SB_NET,h,input.slot(cast.target()),sbPrevious,pt,
                    sbPreviousMask&vis,cast.id(),1);
            sbWindup=-1;
        } else if (preparing) {
            if (sbWindup<0 || sbWindHandle!=h) {sbWindup=input.now;sbWindHandle=h;}
        } else if (sbWindup>=0) {
            if (sbWindHandle==h && input.now>sbWindup)
                phase(sbWindup,input.now,sbSlot,SB_NET,h,-1,null,null,vis,1000,0);
            sbWindup=-1;
        }
        sbPrevious=pt;sbPreviousMask=vis;
    }

    private boolean alchemistModifier(Modifier m,int tick) throws IOException {
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if (actor<0 || target<0 || m.isAura() || !"alchemist".equals(game.heroName(actor))) return false;
        String skill=input.spell(input.entity(m.ability()));
        if (skill==null || !rules.enabled(skill)) return false;
        boolean self=target==actor && m.parent()==m.caster();
        if (!(self && (skill.equals("alchemist_unstable_concoction") && m.name().equals("modifier_"+skill) ||
                        skill.equals("alchemist_chemical_rage") && m.name().equals("modifier_"+skill)) ||
              m.name().equals("modifier_stunned") && (skill.equals("alchemist_unstable_concoction_throw") ||
                        self && skill.equals("alchemist_unstable_concoction")))) return false;
        timedLink(m,target,actor,skill,tick);
        return true;
    }

    private static final String DISPOSE="marci_grapple",REBOUND="marci_companion_run",UNLEASH="marci_unleash",
        HOP="enchantress_bunny_hop",IMPETUS="enchantress_impetus",FRIENDS="enchantress_little_friends",
        ENCHANT="enchantress_enchant",MALEFICE="enigma_malefice";
    private static final String DISPOSE_FX="marci_dispose_land_aoe",REBOUND_FX="marci_rebound_bounce_impact",
        PULSE_FX="marci_unleash_pulse";
    private record ArcOrigin(Point point,int visibility) {}
    private record ArcMotion(Cast cast,Modifier mod,int stage,int target,int start,ArcOrigin origin,Area track) {}
    private final Map<Integer,ArcOrigin> arcOrigins=new HashMap<>();
    private final Map<Integer,ArcMotion> arcs=new LinkedHashMap<>();
    private Cast unleash;
    private int unleashSerial;

    private static int arcStage(Modifier m) {
        return switch(m.name()) {
            case "modifier_marci_grapple_victim_motion" -> 1;
            case "modifier_marci_lunge_tracking_motion" -> 2;
            case "modifier_marci_lunge_arc" -> m.parent()==m.caster()?3:4;
            case "modifier_enchantress_bunny_hop" -> 5;
            default -> 0;
        };
    }
    private void startArc(Modifier m,int tick) throws IOException {
        int stage=arcStage(m);
        ArcOrigin origin=arcOrigins.remove(m.serial());
        Cast c=castIndex.byAbility.get(m.ability());
        if (origin==null || origin.point==null || c==null || c.source()!=m.caster() || c.slot()<0 ||
                (c.flags()&33)!=0 || !rules.enabled(c.key()) || input.now-c.time()>2000 ||
                !(stage==5?"enchantress":"marci").equals(game.heroName(c.slot())) ||
                !(stage==5?HOP:stage==1?DISPOSE:REBOUND).equals(c.key())) return;
        if (stage==1 || stage==4) {
            if (good(c.target()) && c.target()!=m.parent() || m.parent()==m.caster()) return;
        } else if (m.parent()!=m.caster()) return;
        int target=input.slot(m.parent()),start=tick==c.tick()?c.time():Math.max(c.time(),input.now);
        // The tracking modifier sometimes lingers for another packet after
        // the second leap starts. Both legs share the observed turning point.
        if (stage==3) for (var it=arcs.values().iterator();it.hasNext();) {
            ArcMotion leg=it.next();
            if (leg.cast!=c || leg.stage!=2) continue;
            Entity unit=input.entity(m.parent());
            Point pivot=position(unit);
            if (pivot==null) break;
            it.remove();
            origin=new ArcOrigin(pivot,input.mask(unit));
            finishArc(leg,start,pivot,origin.visibility);
            break;
        }
        Area track=target<0?new Area(c,m.parent(),m.serial(),start,0,origin.point,BattleRules.ENTITY|BattleRules.SPECIAL):null;
        arcs.put(m.serial(),new ArcMotion(c,m,stage,target,start,origin,track));
    }
    private void finishArc(ArcMotion a,int end,Point to,int visibility) throws IOException {
        Point from=a.origin.point;
        Modifier m=a.mod;
        if (to==null || end<=a.start || from.near(to)) return;
        if (a.track!=null)
            journal.add(journal.regions,a.start,end,a.cast.id(),m.parent(),x(from),y(from),0,0,a.origin.visibility,
                a.track.evidence,a.start,a.track.changes,List.of(),BattleRules.BAND,a.start,m.serial());
        journal.add(journal.moves,a.start,end,a.cast.id(),a.target,x(from),y(from),x(to),y(to),
            visibility&a.origin.visibility,m.parent(),a.stage,m.serial());
    }
    private void updateArcs() throws IOException {
        arcOrigins.clear();
        if (unleash!=null && tablesIn.endedMods.contains(unleashSerial)) unleash=null;
        for (var it=arcs.values().iterator();it.hasNext();) {
            ArcMotion a=it.next();
            Modifier m=a.mod;
            if (a.track!=null && input.now>=a.start) a.track.sample();
            if (!tablesIn.endedMods.contains(m.serial()) && !tablesIn.deleted.contains(m.parent()) && input.now-a.start<3000) continue;
            it.remove();
            Entity unit=input.entity(m.parent());
            if (tablesIn.endedMods.contains(m.serial())) finishArc(a,input.now,position(unit),input.mask(unit));
        }
    }
    private void marciImpact(int particle,Particle p,int tick) throws IOException {
        String skill=switch(p.name) {
            case DISPOSE_FX -> DISPOSE;
            case REBOUND_FX -> REBOUND;
            case PULSE_FX -> UNLEASH;
            default -> null;
        };
        if (skill==null || !rules.enabled(skill) || p.origin==null || !(p.width>0 && p.width<4000)) return;
        // A chain can finish well after the ten-second recent cast queue.
        // The live Unleash modifier also covers Scepter's extra pulses.
        Cast c=UNLEASH.equals(skill)?unleash:castIndex.closest(skill,p.caster,0,2000);
        if (c==null || c.source()!=p.caster || c.slot()<0 || (c.flags()&33)!=0 ||
                !"marci".equals(game.heroName(c.slot()))) return;
        int at=Math.max(input.now,c.time());
        for (int i=journal.hits.size()-1;i>=0;i--) {
            Object[] h=journal.hits.get(i);
            if ((int)h[7]!=tick) break;
            if ((int)h[2]==c.slot() && h[1].equals(journal.casts.get(c.id())[1])) {at=(int)h[0];break;}
        }
        journal.add(journal.regions,at,at,c.id(),c.source(),p.origin.x(),p.origin.y(),Math.round(p.width),0,input.mask(input.entity(c.source())),
            BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.INSTANT,at,List.of(),List.of(),0,at,particle);
        p.used=true;
    }
    private boolean arcOrTimedEffect(Modifier m,int tick) throws IOException {
        if (arcStage(m)>0) {startArc(m,tick);return true;}
        if (m.isAura() || m.duration()<=0) return false;
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if (actor<0 || target<0) return false;
        String skill=switch(m.name()) {
            case "modifier_marci_unleash","modifier_marci_unleash_pulse_silence" -> UNLEASH;
            case "modifier_enchantress_enchant_slow" -> ENCHANT;
            case "modifier_rooted_undispellable","modifier_enchantress_little_friends_aura" -> FRIENDS;
            case "modifier_enigma_malefice" -> MALEFICE;
            case "modifier_stunned" -> "marci".equals(game.heroName(actor))?REBOUND:MALEFICE;
            default -> null;
        };
        if (skill==null || !skill.startsWith(game.heroName(actor)+"_") || !rules.enabled(skill) ||
                !skill.equals(input.spell(input.entity(m.ability())))) return false;
        if (UNLEASH.equals(skill) && actor==target && ("modifier_"+UNLEASH).equals(m.name())) {
            Cast c=castIndex.byAbility.get(m.ability());
            if (c!=null && c.source()==m.caster() && c.key().equals(skill)) {unleash=c;unleashSerial=m.serial();}
        }
        timedLink(m,target,actor,skill,tick);
        return true;
    }

    private static final String REBUKE="mars_gods_rebuke", BASH="mars_shield_bash",
        ARENA="mars_arena_of_blood", ARENA_MOD="modifier_"+ARENA, ARENA_PUSH=ARENA_MOD+"_spear",
        BULWARK="mars_bulwark", SHIELD_UP="modifier_"+BULWARK+"_active";
    private boolean nativeMars(Cast c) {
        return c!=null && c.slot()>=0 && (c.flags()&33)==0 && good(c.ability()) && input.slot(c.source())==c.slot() &&
            "mars".equals(game.heroName(c.slot())) && rules.enabled(c.key());
    }

    // CP0 is the original swing, including its rotation. Body rotation after
    // the packet may already reflect the next order. CP1 includes AoE bonuses.
    private void rebuke(Cast c,Entity unit) throws IOException {
        if (!nativeMars(c) || c.level()<1 || c.level()>4) return;
        int expected=475+25*c.level()+areaBonus(c);
        for (Particle p:particles.values()) {
            if (p.age!=0 || !BASH.equals(p.name) || p.owner!=c.source() || p.origin==null ||
                    !(Math.abs(Math.hypot(p.ux,p.uy)-1)<.01) || p.width!=expected) continue;
            Point end=position(p.origin.x()+p.width*p.ux,p.origin.y()+p.width*p.uy);
            if (end==null) return;
            int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|
                BattleRules.INSTANT|BattleRules.VECTOR;
            journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),p.origin.x(),p.origin.y(),expected,0,c.mask()&input.mask(unit),
                proof,c.time(),List.of(),List.of(),BattleRules.CONE,c.time(),0,x(end),y(end),c.time(),
                -1,p.width,expected,input.now,input.now,c.clickError(end));
            return;
        }
    }

    // Arena's initial thinker also covers the formation period. The second
    // modifier on that same handle starts the wall, even for overlapping casts.
    private void formArena(int parent,int source,int ability,float created) {
        Area z=active.get(parent);
        if (z==null || !ARENA.equals(z.cast.key()) || z.cast.source()!=source ||
                z.cast.ability()!=ability || !nativeMars(z.cast)) return;
        int at=millis(created-game.startTime());
        if (at<z.from || at>z.from+z.normal) return;
        z.activated=at;
        z.evidence|=BattleRules.SPECIAL|BattleRules.WARNING;
    }

    // CP0 of the wall attack lies on the actual ring. In a packet with
    // several victims use each hero's closest matching contact. A tied
    // angle cannot establish the point. Never choose the latest arena.
    private record WallStrike(Area area,Point point) {}
    // A damage barrier can absorb the entire strike. The real push
    // controller and its particle still identify the point on the ring.
    // A damage record for the same contact must not add a second point.
    private void wallContact(WallStrike wall,int at,int target) throws IOException {
        if (wall.point==null) return;
        List<Integer> contacts=wall.area.waves;
        int offset=contacts.size();
        while (offset>=4 && contacts.get(offset-4)>at) offset-=4;
        for (int i=offset-4;i>=0 && contacts.get(i)==at;i-=4)
            if (contacts.get(i+3)==target) return;
        journal.point();
        contacts.addAll(offset,List.of(at,x(wall.point),y(wall.point),target));
    }

    private WallStrike wallStrike(int source,int ability,int aura,Point target) {
        if (target==null) return null;
        WallStrike match=null;
        for (Area z:active.values()) {
            Cast c=z.cast;
            if (!ARENA.equals(c.key()) || c.source()!=source || good(ability) && c.ability()!=ability ||
                    z.activated>input.now || !nativeMars(c) || z.center==null || z.radius<=0) continue;
            Point tip=null;
            float best=Float.POSITIVE_INFINITY;
            for (Particle p:particles.values()) {
                if (p.age!=0 || !(ARENA+"_spear").equals(p.name) || p.origin==null ||
                        Math.abs(p.origin.distance(z.center)-z.radius)>1) continue;
                float d=target.distance(p.origin);
                if (d<best) {tip=p.origin;best=d;}
                else if (d==best && tip!=null && !tip.near(p.origin)) tip=null;
            }
            if (good(aura) && aura==z.parent) return new WallStrike(z,tip);
            if (!Float.isFinite(best)) continue;
            if (match!=null) return null;
            match=new WallStrike(z,tip);
        }
        return match;
    }

    private boolean marsControl(Modifier m,int j,int tick) throws IOException {
        if (m.isAura() || !(SHIELD_UP.equals(m.name()) || ARENA_PUSH.equals(m.name()) || "modifier_knockback".equals(m.name())))
            return false;
        if (SHIELD_UP.equals(m.name())) {
            if (m.parent()!=m.caster() || !"mars".equals(game.heroName(j)) ||
                    !BULWARK.equals(input.spell(input.entity(m.ability()))) || !rules.enabled(BULWARK)) return false;
            Cast c=castIndex.byAbility.get(m.ability());
            int id=nativeMars(c) && c.tick()==tick && c.source()==m.caster() && BULWARK.equals(c.key())?c.id():-1;
            Object[] row=timedLink(m,j,j,BULWARK,tick,id);
            shieldsUp.add(new RaisedShield(row));
            return true;
        }
        Point start=null;
        Cast c;
        WallStrike wall=null;
        if (ARENA_PUSH.equals(m.name())) {
            wall=wallStrike(m.caster(),m.ability(),m.aura(),position(game.hero(j)));
            if (wall==null) return false;
            c=wall.area.cast;
        } else {
            c=castIndex.byAbility.get(m.ability());
            if (!nativeMars(c) || !REBUKE.equals(c.key()) || c.source()!=m.caster() || c.tick()!=tick) return false;
            for (Particle p:particles.values()) if (p.age==0 && p.caster==c.source() && p.binding==m.parent() &&
                    (BASH+"_crit").equals(p.name) && p.end!=null) {start=p.end;break;}
        }
        if (Objects.equals(game.team(j),game.team(c.slot())) || !c.key().equals(input.spell(input.entity(m.ability())))) return false;
        displacement(m,c,j,tick,start,false);
        if (wall!=null && timedMods.get(m.serial())==m)
            wallContact(wall,(int)heroEffects.get(m.serial())[0],j);
        return true;
    }

    // Encode the actual yaw in thousandths of a degree. A single segment
    // covers movement in any direction while the hero keeps facing forward.
    private final List<RaisedShield> shieldsUp=new ArrayList<>();
    private final class RaisedShield {
        final Object[] link;
        int from,yaw=-1,vision;
        boolean sampled;
        Point origin;
        RaisedShield(Object[] link){this.link=link;from=(int)link[0];}
        void close(int end) throws IOException {
            if (origin==null || yaw<0 || from>=end) return;
            double rad=Math.toRadians(yaw/1000.);
            Point axis=position(origin.x()+1000*(float)Math.cos(rad),origin.y()+1000*(float)Math.sin(rad));
            int j=(int)link[1];
            if (axis!=null) phase(from,end,j,BULWARK,(int)link[6],j,origin,axis,vision,(int)link[5],yaw);
        }
        boolean sample(int tick) throws IOException {
            Entity hero=input.entity((int)link[6]);
            int end=(int)link[9];
            if (end<0 && (!awake(hero) || tablesIn.deleted.contains((int)link[6]))) {
                // Death and removal can share a log time one tick past
                // the packet clock. A later serial deletion must not move it.
                int j=(int)link[1],serial=(int)link[5];
                link[9]=end=Math.max(from,statusTime(tick,j,j,SHIELD_UP,false,input.now));
                if (heroEffects.remove(serial,link)) timedMods.remove(serial);
            }
            if (end>=0 && origin!=null) {close(end);return true;}
            Object value=hero==null?null:ReplayFields.p(hero,"CBodyComponent.m_angRotation");
            int angle=-1;
            if (value instanceof skadistats.clarity.model.Vector v && v.getDimension()>=2 &&
                    Float.isFinite(v.getElement(1))) angle=Math.floorMod(Math.round(v.getElement(1)*1000),360000);
            if (yaw!=angle || origin==null) {
                if (sampled) {close(input.now);from=Math.max(from,input.now);}
                yaw=angle;origin=position(hero);vision=input.mask(hero);
            }
            sampled=true;
            if (end<0) return false;
            close(end);
            return true;
        }
    }

    private void marsPacket(int tick) throws IOException {
        // A toggle can begin and end inside a single packet, leaving no
        // ActiveModifiers entry. Require BOTH clocks and the actual cast.
        if (shieldsUp.isEmpty() && !motionTimes.isEmpty() && rules.enabled(BULWARK)) {
            Integer on=motionTimes.get(new MotionStamp("mars","mars",SHIELD_UP,true));
            Integer off=motionTimes.get(new MotionStamp("mars","mars",SHIELD_UP,false));
            if (on!=null && off!=null && on>=0 && off>on && Math.abs(off-input.now)<=80) {
                for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
                    Cast c=it.next();
                    if (c.tick()!=tick) break;
                    if (BULWARK.equals(c.key()) && nativeMars(c) && c.time()==on && BULWARK.equals(input.spell(input.entity(c.ability())))) {
                        Object[] row=a(on,c.slot(),journal.key(SHIELD_UP),c.slot(),0,0,c.source(),c.source(),journal.key(BULWARK),off,
                            off-on,c.ability(),c.mask()&input.mask(input.entity(c.source())),c.id());
                        journal.add(journal.links,row);
                        shieldsUp.add(new RaisedShield(row));
                        break;
                    }
                }
            }
        }
        for (var it=shieldsUp.iterator();it.hasNext();) if (it.next().sample(tick)) it.remove();
        for (int i=journal.hits.size()-1;i>=0;i--) {
            Object[] h=journal.hits.get(i);
            if ((int)h[7]!=tick) break;
            boolean bash=h[1].equals(journal.names.get(REBUKE));
            if (!bash && !h[1].equals(journal.names.get(ARENA))) continue;
            int actor=(int)h[2],target=(int)h[3];
            if (actor<0 || target<0 || Objects.equals(game.team(actor),game.team(target)) || (int)h[9]<=0 ||
                    !"mars".equals(game.heroName(actor)) || input.slot((int)h[8])!=target) continue;
            int source=handle(game.hero(actor));
            if (bash) {
                for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
                    Cast c=it.next();
                    if (c.tick()!=tick) break;
                    if (REBUKE.equals(c.key()) && c.source()==source && nativeMars(c)) {h[13]=c.id();break;}
                }
            } else {
                WallStrike wall=wallStrike(source,0,0,position(game.hero(target)));
                if (wall==null) continue;
                h[13]=wall.area.cast.id();
                wallContact(wall,(int)h[0],target);
            }
        }
    }

    private static final String MARS_SPEAR="mars_spear", MARS_IMPALE="modifier_mars_spear_impale",
        MARS_PIN="modifier_mars_spear_stun", MARS_IMPACT="mars_spear_impact",
        MARS_BURN="modifier_special_mars_spear_burning_trail_burn";
    private final List<Particle> marsImpacts=new ArrayList<>();
    private final Set<Integer> endedBurns=new HashSet<>();

    private boolean marsSpearModifier(Modifier m,int j,int tick) throws IOException {
        if (m.isAura() || !(MARS_PIN.equals(m.name())||MARS_IMPALE.equals(m.name())||"modifier_knockback".equals(m.name()))) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || !MARS_SPEAR.equals(c.key()) || c.source()!=m.caster() || c.slot()<0 || Objects.equals(game.team(j),game.team(c.slot())) ||
                !"mars".equals(game.heroName(c.slot())) || !rules.enabled(c.key()) || input.now-c.time()>1500 ||
                !MARS_SPEAR.equals(input.spell(input.entity(m.ability())))) return false;
        if (MARS_PIN.equals(m.name())) timedLink(m,j,c.slot(),c.key(),tick,c.id());
        else displacement(m,c,j,tick,null,false);
        return true;
    }

    // Two simulation ticks can share one packet. Test the measured segment
    // within that interval, clamped to the launch and to the reported range.
    static boolean marsSweep(double x,double y,double vx,double vy,int elapsed,double distance,double tolerance) {
        double speed=Math.hypot(vx,vy);
        if (!(speed>0 && distance>0 && elapsed>=0)) return false;
        double lo=Math.max(0,(elapsed-70)*speed/1000),hi=Math.min(distance,(elapsed+70)*speed/1000);
        double along=Math.max(lo,Math.min(hi,(x*vx+y*vy)/speed));
        return lo<=hi && Math.hypot(x-vx*along/speed,y-vy*along/speed)<=tolerance;
    }
    private boolean marsSweep(Object[] f,double x,double y,int tolerance) {
        return marsSweep(x-(float)f[10],y-(float)f[11],(float)f[12],(float)f[13],input.now-(int)f[0],(float)f[16],tolerance);
    }

    // The Shard's periodic damage shares the inflictor. A contact needs
    // a unique hit and a live flight. For damage without a controller
    // (e.g. a lethal hit), also require a measured sweep and no burn.
    private void marsSpearHits() {
        for (int i=journal.hits.size()-1;i>=0;i--) {
            Object[] h=journal.hits.get(i);
            if ((int)h[7]!=input.packetTick) break;
            int actor=(int)h[2],j=(int)h[3],victim=(int)h[8];
            if (!h[1].equals(journal.names.get(MARS_SPEAR)) || actor<0 || j<0 || Objects.equals(game.team(actor),game.team(j)) || (int)h[9]<=0 ||
                    !"mars".equals(game.heroName(actor)) || input.slot(victim)!=j) continue;
            Object[] flight=null;
            for (Object[] f:linear.values()) if (f[2].equals(h[1]) && f[3].equals(actor) && (int)f[6]>=0 &&
                    f[7].equals(handle(game.hero(actor)))) {
                if (flight!=null) {flight=null;break;}
                flight=f;
            }
            if (flight==null) continue;
            boolean unique=true;
            for (int q=journal.hits.size()-1;q>=0;q--) {
                Object[] other=journal.hits.get(q);
                if ((int)other[7]!=input.packetTick) break;
                if (q!=i && h[1].equals(other[1]) && h[2].equals(other[2]) && h[8].equals(other[8]) &&
                        (int)other[9]>0) {unique=false;break;}
            }
            if (!unique) continue;
            Object[] c=journal.casts.get((int)flight[6]);
            boolean carried=false;
            for (Modifier m:tablesIn.pendingMods) if (m.parent()==victim && c[5].equals(m.caster()) && c[6].equals(m.ability()) &&
                    (MARS_IMPALE.equals(m.name()) || "modifier_knockback".equals(m.name()))) {carried=true;break;}
            if (!carried) {
                // The hero hull adds 24 units, integer rounding at most one.
                int width=(int)flight[18];
                if (width<=0 || !marsSweep(flight,(int)h[5],(int)h[6],width+25) || endedBurns.contains(victim) ||
                        tablesIn.modifiers.values().stream().anyMatch(m->m.parent()==victim && MARS_BURN.equals(m.name()))) continue;
            }
            h[13]=flight[6];
        }
    }

    // The combat log can be a tick on either side of the packet clock.
    // Use this same contact for the projectile and all its passengers.
    private int marsPinTime(int actor,int source,int ability) {
        int at=-1;
        for (Modifier pin:tablesIn.pendingMods) if (MARS_PIN.equals(pin.name()) && pin.caster()==source &&
                pin.ability()==ability && input.slot(pin.parent())>=0) {
            int t=statusTime(input.packetTick,input.slot(pin.parent()),actor,MARS_PIN,true,input.now);
            if (at<0 || t<at) at=t;
        }
        return at;
    }

    // CP0 is the spear tip (not a passenger's body), CP1 the velocity.
    // A double pin sends two copies of the very same collision particle.
    private void marsSpearImpact(Object[] f) throws IOException {
        int cast=(int)f[6],actor=(int)f[3];
        if (cast<0 || actor<0 || !"mars".equals(game.heroName(actor)) || !f[2].equals(journal.names.get(MARS_SPEAR))) return;
        int pin=marsPinTime(actor,(int)f[7],(int)journal.casts.get(cast)[6]);
        int at=Math.max((int)f[0],pin<0?input.now:pin);
        f[1]=at;
        Point point=null;
        for (Particle p:marsImpacts) if (p.origin!=null && f[7].equals(p.caster) &&
                Math.hypot(p.ux-(float)f[12],p.uy-(float)f[13])<1 && marsSweep(f,p.origin.x(),p.origin.y(),1)) {
            if (point!=null && !point.near(p.origin)) return;
            point=p.origin;
        }
        if (point==null) return;
        int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.INSTANT|BattleRules.TERMINAL;
        journal.add(journal.regions,at,at,cast,f[9],point.x(),point.y(),0,0,0,proof,at,List.of(),List.of(),0,at,0,0,0,at,-1,0,0,f[0],input.now,-1);
    }

    // Lucent Beam and Eclipse both log damage as luna_lucent_beam.
    // Keep the original key, distinguish the two with the particle's two
    // full handles and link the result to the real cast via hits[13].
    private static final String LUCENT="luna_lucent_beam", LUNAR_ORBIT="luna_lunar_orbit",
        ORBIT_FX="luna_moon_glaive_shield", ECLIPSE="luna_eclipse";
    private static final int ECLIPSE_OVERLAP=1<<27;
    private final Map<Integer,Area> lunaAreas=new LinkedHashMap<>();

    // During Pulverize CBodyComponent stores a local offset. The orbit
    // blades remain in world space. Fit a circle (an incomplete set need
    // not have its centroid on the caster) and check every blade against
    // the radius already measured before pickup.
    private final Map<Integer,int[]> orbitBlades=new HashMap<>();
    private int heldLuna=-1;
    private Point heldLunaPoint;
    private void rememberOrbit(Area z,Particle first) {
        if (input.slot("primal_beast")<0) return;
        int[] blades=new int[5];
        int count=0;
        for (Particle p:particles.values()) if (p.age==0 && p.caster==first.caster &&
                p.owner==p.binding && good(p.owner) && ORBIT_FX.equals(p.name) &&
                p.ry==first.ry && p.rz==first.rz) {
            if (count==blades.length) return;
            for (int i=0;i<count;i++) if (blades[i]==p.owner) return;
            blades[count++]=p.owner;
        }
        if (count>=4) orbitBlades.put(z.serial,Arrays.copyOf(blades,count));
    }
    private void heldOrbit(Area z,int[] blades) {
        Entity unit=input.entity(z.parent);
        int parent=integer(n(unit,"CBodyComponent.m_hParent"),0),actor=input.slot(parent);
        if (actor<0 || !"primal_beast".equals(game.heroName(actor)) || z.waves.isEmpty()) return;
        Entity beast=input.entity(parent);
        if (input.mask(unit)!=15 || input.mask(beast)!=15) return;
        Point host=position(beast);
        if (host==null) return;
        Point[] pts=new Point[blades.length];
        for (int i=0;i<pts.length;i++) if ((pts[i]=position(input.entity(blades[i])))==null) return;
        Point a=pts[0],b=pts[1],c=pts[2];
        double u=b.x()-a.x(),v=b.y()-a.y(),x=c.x()-a.x(),y=c.y()-a.y(),d=2*(u*y-v*x);
        if (Math.abs(d)<1) return;
        double ab=u*u+v*v,ac=x*x+y*y;
        Point center=position((float)(a.x()+(ab*y-ac*v)/d),(float)(a.y()+(ac*u-ab*x)/d));
        if (center==null || center.distance(host)>512) return;
        int radius=z.waves.get(z.waves.size()-1)-z.radius;
        for (Point p:pts) if (Math.abs(p.distance(center)-radius)>1) return;
        heldLuna=z.cast.slot();
        heldLunaPoint=center;
    }

    private boolean nativeLuna(Cast c) {
        return c!=null && c.slot()>=0 && "luna".equals(game.heroName(c.slot()))
            && (c.flags()&(1|32))==0 && rules.enabled(c.key());
    }
    private void lunaArea(Modifier m,int tick) {
        boolean orbit=m.name().equals("modifier_"+ORBIT_FX);
        Cast c=castIndex.byAbility.get(m.ability());
        if (!nativeLuna(c) || m.isAura() || m.serial()<=0 || c.tick()!=tick || c.source()!=m.caster()
                || !(orbit?LUNAR_ORBIT:ECLIPSE).equals(c.key())) return;
        boolean scepter=(c.flags()&2)!=0;
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || p.caster!=c.source()) continue;
            int flags=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE;
            Area z;
            if (orbit) {
                if (!ORBIT_FX.equals(p.name) || m.parent()!=c.source() || c.origin()==null ||
                        !good(p.binding) || p.owner!=p.binding || !(p.ry>0 && p.ry<=500) ||
                        m.duration()<=0 || millis(p.rz)!=m.duration()) continue;
                z=new Area(c,m.parent(),m.serial(),c.time(),m.duration(),c.origin(),flags|BattleRules.FOLLOW);
                z.peer=p.binding;
                rememberOrbit(z,p);
                z.measured=p.ry;
            } else {
                if (!(ECLIPSE+"_cast").equals(p.name) || p.origin==null ||
                        !(p.rx>0 && p.rx<=2000) || c.level()<1 || c.level()>3) continue;
                if (good(p.binding)) {
                    if (m.parent()!=p.binding || !scepter && m.parent()!=c.source()) continue;
                    flags|=BattleRules.FOLLOW;
                } else if (p.binding!=0 || !scepter || m.parent()!=c.source()) continue;
                // This modifier has no announced duration. Estimate with
                // the 7.42 pulse count and the sampled packet cadence
                // (0.625/0.3125 s). Actual removal only clips the window.
                int normal=1875*(scepter?c.level():c.level()+1);
                z=new Area(c,m.parent(),m.serial(),c.time(),normal,p.origin,flags);
                z.measured=p.rx;
            }
            z.radius=Math.round(z.measured);
            if ((z.evidence&BattleRules.FOLLOW)!=0) z.firstMask=input.mask(input.entity(z.parent));
            lunaAreas.put(m.serial(),z);
            p.used=true;
            return;
        }
    }
    private boolean lunaStun(Modifier m,int tick) {
        int actor=input.slot(m.caster()),target=input.slot(m.parent());
        if (m.isAura() || m.duration()<=0 || actor<0 || target<0 || !good(m.ability()) || !rules.enabled(LUCENT)) return false;
        if ("luna".equals(game.heroName(actor))) return LUCENT.equals(input.spell(input.entity(m.ability())));
        if (!"luna".equals(game.heroName(target))) return false;
        // Counterspell can remove its temporary button before the packet
        // ends. Require the original cast and a beam with reversed handles.
        String skill=input.spell(input.entity(m.ability()));
        if (skill!=null && !LUCENT.equals(skill)) return false;
        for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()!=tick) break;
            if (!LUCENT.equals(c.key()) || !nativeLuna(c) || c.source()!=m.parent() || c.target()!=m.caster()) continue;
            for (Particle p:particles.values()) if (p.age==0 && LUCENT.equals(p.name) &&
                    p.caster==m.caster() && p.binding==m.caster() && p.victim==m.parent()) return true;
        }
        return false;
    }
    private void lunaHit(Object[] hit,int tick) {
        int actor=(int)hit[2],target=(int)hit[3],victim=(int)hit[8],time=(int)hit[0];
        if (actor<0 || target<0 || (int)hit[9]<=0 || ((int)hit[12]&(32|128))!=0 || input.slot(victim)!=target) return;
        int source=handle(game.hero(actor));
        Particle beam=null,impact=null;
        boolean firstImpact=false;
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || p.caster!=source || p.binding!=source || p.victim!=victim) continue;
            if (LUCENT.equals(p.name) && beam==null) beam=p;
            if ((ECLIPSE+"_impact").equals(p.name) && impact==null) {
                impact=p;
                firstImpact=beam==null;
            }
        }
        if (beam!=null && !firstImpact) for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()!=tick) break;
            if (!LUCENT.equals(c.key()) || c.time()!=time || !nativeLuna(c)) continue;
            // CP1 identifies each additional target of the level 25
            // talent. Reflections have the two original handles reversed.
            if (c.source()!=source && !(c.source()==victim && c.target()==source)) continue;
            hit[13]=c.id();beam.used=true;
            return;
        }
        if (impact==null) return;
        Area match=null;
        for (Area z:lunaAreas.values()) {
            if (!ECLIPSE.equals(z.cast.key()) || z.cast.source()!=source || z.from>time) continue;
            if (match!=null) {
                // Refresher can leave two Eclipses in progress. The impact
                // particle identifies the victim and spell, but carries no
                // modifier serial. Preserve the unassigned cast reference.
                hit[12]=(int)hit[12]|ECLIPSE_OVERLAP;
                impact.used=true;
                return;
            }
            match=z;
        }
        if (match!=null) {hit[13]=match.cast.id();impact.used=true;return;}
        // A same-packet death can leave no live modifier serial. The
        // launch and the first impact still prove that single hit.
        for (var it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()!=tick) break;
            if (!ECLIPSE.equals(c.key()) || c.source()!=source || c.time()!=time || !nativeLuna(c)) continue;
            for (Particle p:particles.values()) if (p.age==0 && p.caster==source &&
                    (ECLIPSE+"_cast").equals(p.name) && p.origin!=null && p.rx>0) {
                hit[13]=c.id();impact.used=true;
                return;
            }
        }
    }
    // Prophet's Pendulum pays old damage before reducing its balance,
    // then banks part of the incoming hit before that damage is logged.
    // Require the full drop/rise sequence on the same hero. A damage
    // threshold would discard real hits on a nearly dead target.
    static int releasedBeams(List<?> events,int tick,String target) {
        int bank=-1,low=-1,paid=0;
        boolean incoming=false;
        for (int i=events.size()-1;i>=0;i--) {
            Object[] e=(Object[])events.get(i);
            boolean current=(int)e[0]==tick;
            if (!current && (low<0 || paid==0)) break;
            if (!target.equals(e[4])) continue;
            if ("modifier_item_prophets_pendulum".equals(e[5])) {
                if (!"modifier_stack_event".equals(e[2]) || !(e[6] instanceof Number value)) break;
                int balance=value.intValue();
                if (low>=0) return balance>low?paid:0;
                if (incoming && bank>balance) low=balance;
                bank=balance;
            } else if (current && "damage".equals(e[2]) && LUCENT.equals(e[5]) && "luna".equals(e[3]) &&
                    e[6] instanceof Number amount && amount.intValue()>0) {
                if (low>=0) paid++;
                else {incoming=true;bank=-1;}
            }
        }
        return 0;
    }
    private boolean deferredBeam(int first,int i,int tick) {
        Object[] h=journal.hits.get(i);
        int source=(int)h[2],target=(int)h[3],prior=0;
        if (source<0 || target<0 || !"luna".equals(game.heroName(source))) return false;
        for (int j=first;j<journal.hits.size();j++) {
            Object[] other=journal.hits.get(j);
            if (j==i || !h[1].equals(other[1]) || !h[2].equals(other[2]) || !h[8].equals(other[8]) ||
                    ((int)other[12]&(32|128))!=0) continue;
            if (j>i) return releasedBeams(game.events(),tick,game.heroName(target))>prior;
            prior++;
        }
        return false;
    }
    private void lunaPacket(int tick) throws IOException {
        Integer key=journal.names.get(LUCENT);
        if (key!=null) {
            // Both beams can strike one target in the same millisecond.
            // Consume matching particles in combat-log order: the lethal
            // second hit may have a different amount.
            int first=journal.hits.size();
            while (first>0 && (int)journal.hits.get(first-1)[7]==tick) first--;
            for (int i=first;i<journal.hits.size();i++) {
                Object[] h=journal.hits.get(i);
                if (key.equals(h[1]) && !deferredBeam(first,i,tick)) lunaHit(h,tick);
            }
        }
        for (var it=lunaAreas.values().iterator();it.hasNext();) {
            Area z=it.next();
            boolean orbit=LUNAR_ORBIT.equals(z.cast.key());
            if (tablesIn.endedMods.contains(z.serial) || tablesIn.deleted.contains(z.parent)) {
                int end=statusTime(tick,input.slot(z.parent),z.cast.slot(),
                    "modifier_"+(orbit?ORBIT_FX:ECLIPSE),false,input.now);
                trimAfter(z.waves,4,end-1);
                trimAfter(z.changes,4,end-1);
                orbitBlades.remove(z.serial);
                z.finish(end);
                it.remove();
            } else if (orbit) {
                int[] blades=orbitBlades.get(z.serial);
                if (blades!=null) heldOrbit(z,blades);
                // Sample one expanding blade up to its plateau. CP1.y is
                // collision size. Never duplicate the hero's full path.
                if (input.now-z.from>1000) continue;
                Point hero=position(input.entity(z.parent)),blade=position(input.entity(z.peer));
                if (hero==null || blade==null) continue;
                int distance=Math.round(hero.distance(blade)),i=z.waves.size();
                int outer=z.radius+distance;
                if (distance<=0 || distance>350 || i>0 && outer<=z.waves.get(i-1)) continue;
                int t=Math.max(input.now,z.from);
                if (i>0 && z.waves.get(i-4)==t) z.waves.subList(i-4,i).clear();
                else journal.point();
                z.waves.add(t);z.waves.add(blade.ix());z.waves.add(blade.iy());z.waves.add(outer);
            } else if ((z.evidence&BattleRules.FOLLOW)!=0 && input.slot(z.parent)<0) {
                z.sample();
            }
        }
    }

    private void modifierStart(Modifier m,int tick) throws IOException {
        if (axeTaunt(m,tick) || phoenixModifier(m,tick) || arcOrTimedEffect(m,tick)) return;
        if (vsMissileStun(m,tick)) return;
        if (alchemistModifier(m,tick) || breakerModifier(m,tick) || dragonModifier(m,tick)) return;
        if (WOLF_PREP.equals(m.name()) || WOLF_FORM.equals(m.name())) {
            wolfShift(m,tick);
            return;
        }
        if (magnusModifier(m,tick)) return;
        if (m.name().equals("modifier_"+ORBIT_FX) || m.name().equals("modifier_"+ECLIPSE))
            lunaArea(m,tick);
        if ("modifier_stunned".equals(m.name()) && lunaStun(m,tick)) {
            timedLink(m,input.slot(m.parent()),input.slot(m.caster()),LUCENT,tick);
            return;
        }
        if (kezSlot>=0 && kezModifier(m,tick)) return;
        if (!m.isAura() && (PRESS_MOD.equals(m.name()) || ("modifier_"+DUEL).equals(m.name()))) {
            String skill=PRESS_MOD.equals(m.name())?PRESS:DUEL;
            int actor=input.slot(m.caster()),target=input.slot(m.parent());
            if (actor>=0 && target>=0 && m.duration()>0 && rules.enabled(skill) &&
                    skill.equals(input.spell(input.entity(m.ability())))) {
                timedLink(m,target,actor,skill,tick);
                if (PRESS.equals(skill) && m.parent()==m.caster()) pressArea(m,tick);
                return;
            }
        }
        if (!m.isAura() && (m.name().equals("modifier_"+FAN) || m.name().equals("modifier_phantom_assassin_blurred"))) {
            int actor=input.slot(m.caster()),victim=input.slot(m.parent());
            String skill=m.name().endsWith("blurred")?BLUR:FAN;
            if (actor>=0 && victim>=0 && (skill.equals(FAN)?m.duration()>0:actor==victim) &&
                    skill.equals(input.spell(input.entity(m.ability()))) && rules.enabled(skill)) {
                timedLink(m,victim,actor,skill,tick);
                return;
            }
        }
        if (!m.isAura() && m.duration()>0 && input.slot(m.parent())>=0 && input.slot(m.caster())>=0 &&
                (CLOAK_MOD.equals(m.name()) && m.parent()==m.caster() || "modifier_stunned".equals(m.name()))) {
            String skill=CLOAK_MOD.equals(m.name())?FLAME_CLOAK:LIGHT_STRIKE;
            if (skill.equals(input.spell(input.entity(m.ability()))) && rules.enabled(skill)) {
                timedLink(m,input.slot(m.parent()),input.slot(m.caster()),skill,tick);
                return;
            }
        }
        if (terrorRoster && terrorModifier(m,tick)) return;
        kunkkaState(m,input.slot(m.parent()),tick);
        if (seerModifier(m,tick) || shakerModifier(m,input.slot(m.parent()),tick)) return;
        if ((m.name().equals("modifier_"+ASSASSINATE)||m.name().equals(GRENADE_SLOW)||m.name().equals("modifier_knockback"))
                && sniperModifier(m,tick)) return;
        if ("modifier_stunned".equals(m.name()) && input.slot(m.parent())>=0 && input.slot(m.caster())>=0 &&
                FROGSTOMP.equals(input.spell(input.entity(m.ability()))) && rules.enabled(FROGSTOMP)) {
            timedLink(m,input.slot(m.parent()),input.slot(m.caster()),FROGSTOMP,tick);
            return;
        }
        if ((BALL_MOD.equals(m.name()) || VORTEX_PULL.equals(m.name()) || REMNANT_THINKER.equals(m.name()))
                && stormModifier(m,tick)) return;
        if ((FROZEN.equals(m.name())||CONTROLLED.equals(m.name())) && input.slot(m.parent())>=0 && input.slot(m.caster())>=0 &&
                rules.enabled(CURSE) && CURSE.equals(input.spell(input.entity(m.ability())))) {
            if (FROZEN.equals(m.name())) {
                Cast cast=castIndex.byAbility.get(m.ability());
                if (cast==null || !CURSE.equals(cast.key()) || cast.source()!=m.caster() || cast.target()!=m.parent() ||
                        Math.abs(cast.time()-input.now)>6500) return;
            } else if (!m.isAura() || !good(m.aura()) || m.aura()==m.parent()) return;
            Object[] prior=heroEffects.get(m.serial());
            if (prior!=null) prior[9]=input.now;
            heroLink(m,input.slot(m.parent()),CURSE);
            return;
        }
        if (("modifier_"+ILLUMINATE).equals(m.name()) && rules.enabled(ILLUMINATE)) {
            startCharge(m,tick);
            return;
        }
        if (("modifier_"+FORM).equals(m.name()) && m.parent()==m.caster() && input.slot(m.parent())>=0 &&
                FORM.equals(input.spell(input.entity(m.ability()))) && rules.enabled(FORM)) {
            heroLink(m,input.slot(m.parent()),FORM);
            return;
        }
        if ("modifier_tombstone_hp".equals(m.name())&&deathTomb(m,tick)) return;
        boolean graspRoot=false;
        if (m.name().equals("modifier_"+GORGON+"_root") && !m.isAura() && rules.enabled(GORGON)
                && GORGON.equals(input.spell(input.entity(m.ability())))) {
            int sourceSlot=input.slot(m.caster());
            graspRoot=sourceSlot>=0 && "medusa".equals(game.heroName(sourceSlot));
            // Non-selected entities may share the same combat log name.
            if (graspRoot) journal.note("gorgonRootEvidence");
        }
        int j=input.slot(m.parent());
        if (j>=0 && (marsSpearModifier(m,j,tick) || marsControl(m,j,tick))) return;
        if (j>=0 && m.parent()==m.caster() && ("modifier_"+RAZOR_EYE).equals(m.name()) &&
                RAZOR_EYE.equals(input.spell(input.entity(m.ability()))) && rules.enabled(RAZOR_EYE)) {
            // Refresher can leave two independent serials on the same hero.
            timedLink(m,j,j,RAZOR_EYE,tick);
            return;
        }
        if ((m.name().startsWith("modifier_tusk_") || m.name().equals("modifier_stunned")) && tuskModifier(m,j)) return;
        if (WR_CONTROL.equals(m.name()) && !m.isAura()) windPair(m);
        if (windState(m,j) || brewModifier(m,j,tick)) return;
        if (SS_WARD_MOD.equals(m.name())&&rules.enabled(SS_URN)) return; // bind once from the authentic new entity
        if (j>=0&&!m.isAura()&&(m.name().equals("modifier_"+DZ_GRAVE)||m.name().equals("modifier_hexxed"))) {
            String k=m.name().equals("modifier_hexxed")?DZ_POISON:DZ_GRAVE;
            DazzleProjection projection=dazzleSpirit(m.caster());
            int actor=projection==null?input.slot(m.caster()):projection.actor;
            if (actor>=0&&"dazzle".equals(game.heroName(actor))&&k.equals(input.spell(input.entity(m.ability())))&&
                    rules.enabled(k)&&m.duration()>0&&(k.equals(DZ_GRAVE)||projection!=null)) {
                Object[] row=a(input.now,j,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key(k),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())));
                journal.add(journal.links,row);heroEffects.put(m.serial(),row);return;
            }
        }
        if (snapModifier(m,j,tick)) return;
        if (clockRoster && clockModifier(m,j)) return;
        if (batriderStatus(m,j)) return;
        if (ringmasterState(m,j) || shamanStatus(m,j) || shadowDemonStatus(m,j) || nightModifier(m,j) || centaurModifier(m,j,tick) || tidehunterModifier(m,j) || exactMaledict(m,j)) return;
        if (j>=0) {
            Cast c=castIndex.byAbility.get(m.ability());
            if (morphlingState(m,j,c)) return;
            if (BattleProviders.displacement(m.name()) && !m.isAura() &&
                    rules.enabled("invoker_deafening_blast") && "invoker_deafening_blast".equals(input.spell(input.entity(m.ability())))) {
                Object[] row=a(input.now,j,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key("invoker_deafening_blast"),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
                journal.add(journal.links,row);
                heroEffects.put(m.serial(),row);
            }
            if (c!=null && c.source()==m.caster() && !m.isAura() && rules.enabled(c.key())) {
                // Self-cast cookies hop directly. An ally first receives a
                // projectile. Only the recipient's hop starts the movement.
                boolean hop="snapfire_firesnap_cookie".equals(c.key()) && c.target()==m.parent()
                    && m.name().equals("modifier_snapfire_firesnap_cookie_short_hop")
                    && input.now>=c.time()-100 && input.now-c.time()<2000;
                boolean cushion=RM_CUSHION.equals(c.key()) && m.parent()==m.caster() &&
                    m.name().equals("modifier_"+RM_CUSHION+"_active") && Math.abs(c.time()-input.now)<=70;
                boolean push=BattleRules.push(c.key()) && !c.key().equals("item_tpscroll")
                    && input.now-c.time()<300 && (c.target()==m.parent() || c.source()==m.parent())
                    && BattleRules.motion(m.name());
                boolean reverse="faceless_void_time_walk_reverse".equals(c.key()) &&
                    "faceless_void".equals(game.heroName(j)) &&
                    c.tick()==tick && c.source()==m.parent() && c.ability()==m.ability() &&
                    m.name().equals("modifier_faceless_void_time_walk");
                // A serial proves the victim entered this specific motion
                // controller. Never derive the push from direction or damage.
                boolean blast="invoker_deafening_blast".equals(c.key()) && c.source()!=m.parent() &&
                    m.name().equals("modifier_invoker_deafening_blast_knockback") &&
                    input.now>=c.time() && input.now-c.time()<=1500;
                boolean flame=FLAMEBREAK.equals(c.key()) && c.source()!=m.parent() &&
                    m.name().equals("modifier_flamebreak_knockback") && FLAMEBREAK.equals(input.spell(input.entity(m.ability()))) &&
                    input.now>=c.time() && input.now-c.time()<=1500;
                boolean pull=BattleRules.pullMotion(c.key(),m.name()) && c.target()==m.parent()
                    && Math.abs(input.now-c.time())<300;
                boolean knock=(BLIND.equals(c.key()) && "modifier_blinding_light_knockback".equals(m.name())
                    || INNER.equals(c.key()) && "modifier_huskar_inner_fire_knockback".equals(m.name()) && c.ability()==m.ability())
                    && c.source()!=m.parent() && c.tick()==tick;
                boolean esSmash=ES_SMASH.equals(c.key()) && ES_SMASH_MOD.equals(m.name())
                    && isEarthSpirit(c.slot()) && ES_SMASH.equals(input.spell(input.entity(m.ability())))
                    && Math.abs(input.now-c.time())<=150;
                boolean esGrip=ES_GRIP.equals(c.key()) && ES_GRIP_MOD.equals(m.name())
                    && isEarthSpirit(c.slot()) && ES_GRIP.equals(input.spell(input.entity(m.ability())))
                    && Math.abs(input.now-c.time())<=150;
                Point startPos=(actors.previous[j]!=null || esSmash || esGrip)
                    ?(knock || actors.previous[j]==null ? position(game.hero(j)) : actors.previous[j]) : null;
                if ((hop||push||reverse||blast||flame||pull||cushion||knock||esSmash||esGrip) && startPos!=null) {
                    Point origin=startPos, requested=null;
                    if (reverse) {
                        // CP0 corroborates the last observed location before
                        // this return; CP1 is a goal, never an observed end.
                        for (Particle p:particles.values()) if (p.age==0 && p.caster==c.source() &&
                                p.name.equals("faceless_void_time_walk_preimage") && origin.near(p.origin)) {
                            if (requested!=null && !requested.near(p.end)) {requested=null;break;}
                            requested=p.end;
                        }
                    }
                    forced.put(m.serial(),new Motion(c,j,hop||reverse||blast||flame||pull||esSmash||esGrip?Math.max(input.now,c.time()):c.time(),
                        origin,input.mask(game.hero(j)),requested));
                }
            }

            if (m.caster()==m.parent() && c!=null && rules.enabled("troll_warlord_whirling_axes_melee")
                    && c.source()==m.parent() && Math.abs(c.tick()-tick)<=2 && "troll_warlord_whirling_axes_melee".equals(c.key())
                    && m.name().equals("modifier_"+"troll_warlord_whirling_axes_melee") && !m.isAura()
                    && ("troll_warlord".equals(game.heroName(j)) || stolenCast(c))) {
                Area axes=new Area(c,m.parent(),m.serial(),input.now,m.duration(),position(input.entity(m.parent())),
                    BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE);
                axes.radius=radius(c);
                if (axes.radius>0) trollAxes.put(m.serial(),axes);
            }
            // The modifier's parent must be a selected hero. Do not count
            // illusions, wards, bears or the caster merely standing inside.
            String toggle=m.caster()==m.parent() && !m.isAura()?rules.toggleSource(m.name()):null;
            boolean switched=toggle!=null && toggle.equals(input.spell(input.entity(m.ability()))) &&
                (tick==game.startTick() || c!=null && c.tick()==tick && c.source()==m.parent() &&
                    (c.flags()&24)==8 && toggle.equals(c.key()));
            String ability=input.spell(input.entity(m.ability()));
            boolean coldSnap=(m.name().equals("modifier_invoker_cold_snap") ||
                    m.name().equals("modifier_invoker_cold_snap_freeze")) &&
                    "invoker_cold_snap".equals(ability);
            boolean ghostWalk=m.name().equals("modifier_invoker_ghost_walk_self") &&
                    m.caster()==m.parent() && "invoker_ghost_walk".equals(ability);
            int casterSlot=input.slot(m.caster());
            boolean weaver=casterSlot>=0 && "weaver".equals(game.heroName(casterSlot));
            if (weaver && WEAVER_SHUKUCHI_MOD.equals(m.name()) && m.caster()==m.parent() &&
                    WEAVER_SHUKUCHI.equals(ability) && rules.enabled(WEAVER_SHUKUCHI)) {
                if (n(input.entity(m.parent()),"m_nUnitState64")!=null) {
                    journal.diagnostics.put("weaverShukuchiNative",1);
                    stealth.put(m.serial(),new Stealth(m,input.now,j,null));
                }
                return;
            }
            if (WALK_STATE.equals(m.name()) && m.parent()==m.caster() && !m.isAura() &&
                    "clinkz".equals(game.heroName(j)) && SKELETON_WALK.equals(ability) &&
                    rules.enabled(ability) && c!=null && c.source()==m.caster() && c.tick()==tick && ability.equals(c.key())) {
                int start=statusTime(tick,j,j,m.name(),true,c.time());
                // [13] is the first native invisible packet. An interrupted
                // fade can end with -1; never fill in a nominal delay.
                Object[] link=a(start,j,journal.key(m.name()),j,m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key(ability),-1,m.duration(),m.ability(),input.mask(input.entity(m.parent())),-1);
                journal.add(journal.links,link);
                heroEffects.put(m.serial(),link);
                timedMods.put(m.serial(),m);
                stealth.put(m.serial(),new Stealth(m,start,j,c));
                return;
            }
            boolean weaverSwarm=weaver && WEAVER_SWARM_MOD.equals(m.name()) && m.caster()!=m.parent() &&
                WEAVER_SWARM.equals(ability) && rules.enabled(WEAVER_SWARM);
            if (weaverSwarm) journal.diagnostics.put("weaverSwarmNative",1);
            if (switched || coldSnap || ghostWalk || weaverSwarm || BattleRules.control(m.name()) || (m.isAura() && good(m.aura())) ||
                    (m.name().equals("modifier_faceless_void_timelock_freeze") &&
                        "faceless_void_time_lock".equals(input.spell(input.entity(m.ability())))) ||
                    m.name().equals("modifier_stunned") || m.name().equals("modifier_teleporting") ||
                    m.name().contains("silence") || m.name().endsWith("_root") || m.name().endsWith("_hex") ||
                    m.name().endsWith("_black_king_bar_immune") || m.name().endsWith("_active") ||
                    (c!=null && c.source()==m.parent() && c.source()==m.caster() && rules.selfBuff(c.key(),m.name()))) {
                Object[] row=a(input.now,j,journal.key(m.name()),input.slot(m.caster()),m.aura(),m.serial(),m.parent(),m.caster(),
                    journal.key(ability),-1,m.duration(),m.ability());
                if (coldSnap || ghostWalk || graspRoot || weaverSwarm ||
                        m.name().equals("modifier_stunned") && ADAPTIVE.equals(ability) && rules.enabled(ADAPTIVE)) {
                    row=Arrays.copyOf(row,13);
                    row[12]=weaverSwarm ? input.mask(input.entity(m.parent())) : input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster()));
                }
                journal.add(journal.links,row);
                heroEffects.put(m.serial(),row);
            }
            return;
        }
        if (!good(m.caster()) || !good(m.ability()) || m.isAura()) return;
        // The caster speed aura has its own co-located parent. Only the
        // freeze aura's parent corresponds to the public boundary.
        if (m.name().equals("modifier_faceless_void_chronosphere_selfbuff")) return;
        // The spirit can live for the entire match, hidden on its owner
        // between uses. A return may be well outside the cast match window.
        if (m.name().equals("modifier_elder_titan_ancestral_spirit_hidden")) {
            Area spirit=active.get(m.parent());
            if (spirit!=null && spirit.cast.key().equals("elder_titan_ancestral_spirit")
                    && spirit.cast.source()==m.caster() && spirit.cast.ability()==m.ability()) {
                active.remove(m.parent());
                spirit.finish(input.now);
            }
            return;
        }
        Entity parent=input.entity(m.parent());
        String unit=game.unitName(parent);
        // Strafe buffs old archers. Only unitStart can establish a birth,
        // after all the packet's thinkers have been registered.
        if (SKELETON_ARCHER.equals(unit) && (rules.enabled(SKELETON_WALK)||rules.enabled(BURNING_ARMY))) return;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null || c.source()!=m.caster() || input.now-c.time()>4500) return;
        if (CALL_DOWN.equals(c.key())) return;
        // The point thinker is created during the charge. The eventual
        // landing particle is the effect and may be absent on interruption.
        if (monkeySpring(c) && m.name().equals("modifier_monkey_king_spring_thinker")) return;
        if ("monkey_king_wukongs_command".equals(c.key()) && (isMonkey(c.slot()) || stolenCast(c)) && rules.enabled(c.key())
                && "modifier_monkey_king_fur_army_thinker".equals(m.name())) {
            if (c.tick()==tick && m.duration()>0)
                active.putIfAbsent(m.parent(),new Area(c,m.parent(),m.serial(),input.now,m.duration(),null,
                    BattleRules.ENTITY|BattleRules.SPECIAL));
            return;
        }
        if (c.key().equals("elder_titan_ancestral_spirit")) {
            // An active modifier, its exact cast and the spirit owner's
            // handle also identify copies made by Morphling or Rubick.
            String specific=input.definition(parent);
            if (c.tick()!=tick || !m.name().equals("modifier_elder_titan_ancestral_spirit")
                    || !"npc_dota_elder_titan_ancestral_spirit".equals(specific)
                    || !rules.enabled(c.key()) || handle(game.reference(parent,"m_hOwnerEntity"))!=m.caster()) return;
            Area prior=active.get(m.parent());
            if (prior!=null) {
                if (prior.cast==c) return;
                prior.finish(input.now);
            }
            Area spirit=new Area(c,m.parent(),m.serial(),Math.max(input.now,c.time()),m.duration(),position(parent),
                BattleRules.ENTITY|BattleRules.SUMMON|BattleRules.SPECIAL);
            spirit.bindingName=journal.key(specific);
            active.put(m.parent(),spirit);
            return;
        }
        // A clone shares its roster name. Spirit Bear has its own name and
        // inventory. In both cases the carrier must own the self modifier.
        if (c.slot()<0 && m.caster()==m.parent() && input.now-c.time()<100 && rules.selfBuff(c.key(),m.name())) {
            Object[] use=journal.casts.get(c.id());
            int owner=(int)use[24];
            boolean clone=owner>=0&&use[22].equals(owner);
            // m_hOwnerEntity can point to the player controller. ownerSlot
            // resolves that case using the unique team/player pair.
            boolean spiritBear=owner>=0&&"lone_druid".equals(game.heroName(owner))
                &&"npc_dota_lone_druid_bear".equals(unit)&&bears.contains(m.parent())
                &&input.ownerSlot(parent)==owner&&handle(input.findButton(parent,c.key()))==m.ability();
            if (!clone&&!spiritBear) return;
            Area z=new Area(c,m.parent(),m.serial(),Math.max(input.now,c.time()),m.duration(),position(parent),
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.CLONE_BUFF);
            z.bindingName=journal.key(m.name());
            cloneBuffs.put(m.serial(),z);
            return;
        }
        if (c.key().equals("invoker_ice_wall") && rules.enabled(c.key()) && (c.flags()&2)!=0
                && m.name().equals("modifier_invoker_ice_wall_vectortarget_thinker")) {
            Area z=new Area(c,m.parent(),m.serial(),Math.max(c.time(),input.now),m.duration(),null,
                BattleRules.ENTITY|BattleRules.GLACIER|BattleRules.WARNING);
            z.activated=Integer.MAX_VALUE; // only the second particle confirms activation
            active.putIfAbsent(m.parent(),z);
            return;
        }
        boolean thinker="npc_dota_thinker".equals(unit) ||
            (unit==null && m.name().endsWith("_thinker") && BattleRules.sameCast(c.key(),m.name()));
        if (!thinker) {
            // An inherited buff can be attached before the summon's own
            // creation callback. It must never claim the unit's lifetime.
            String specific=input.definition(parent);
            if (BattleRules.ward(specific) || "npc_dota_techies_innate_mine".equals(specific)) return;
            // A Shard ward also carries the Ward ability. An arbitrary
            // recent Ward modifier would claim the wrong manual cast.
            if (PLAGUE_UNIT.equals(specific) && rules.enabled(PLAGUE_WARD)) return;
            String creator=rules.summon(unit,specific);
            if (creator!=null ? !creator.equals(c.key()) : !BattleRules.mapObject(c.key(),unit,m.name())) return;
            if (handle(game.reference(parent,"m_hOwnerEntity"))!=m.caster()) return;
            if (ES_STONE.equals(c.key()) && (integer(n(parent,"m_iHealth"),1)==0 || integer(n(parent,"m_lifeState"),0)!=0)) {
                Point sp=position(parent);
                if (sp!=null) esConsumedStones.put(m.caster(),sp);
                return;
            }
        }
        // The last few units of a short throw are still in flight.
        int start=CHAKRAM.equals(c.key())&&rules.enabled(CHAKRAM)?input.now:Math.abs(c.time()-input.now)<=70?c.time():input.now;
        // The combat clock can lead the spawn packet by one tick.
        // On resummon, wait for creation of the new handles.
        if (WOLVES.equals(c.key())) start=Math.max(input.now,c.time());
        Area old=active.get(m.parent());
        if (old!=null) {
            if (old.cast==c && m.name().equals("modifier_kill") && m.duration()>0) old.normal=m.duration();
            return;
        }
        int evidence=BattleRules.ENTITY;
        if (!thinker && !c.key().equals("zuus_cloud")) evidence|=BattleRules.SUMMON;
        // Unit-bound objects live until their own removal. Auxiliary
        // modifiers (e.g. health pips) need not live for the whole spell.
        int serial=thinker?m.serial():0;
        if (c.key().equals("enigma_black_hole") && !m.name().equals("modifier_enigma_black_hole_thinker")) return;
        if (rules.auxiliary(c.key(),m.name())) return;
        if ((c.key().equals("invoker_ice_wall") || c.key().equals("dark_seer_wall_of_replica")) && rules.enabled(c.key())) return; // use both measured endpoints
        Area z=new Area(c,m.parent(),serial,start,m.duration(),position(parent),evidence);
        // The thinker gives a warning even if the terminal particle is absent.
        // Leave radius and radiusAt to the independently measured explosion.
        if (LIGHT_STRIKE.equals(c.key()) && thinker && ("modifier_"+LIGHT_STRIKE).equals(m.name()) &&
                rules.enabled(c.key()) && c.tick()==tick && c.radius()>0)
            z.expected=radius(c);
        if (leshrac>=0 && c.slot()==leshrac && c.tick()==tick && EARTH.equals(c.key()) && rules.enabled(EARTH) &&
                m.name().equals("modifier_"+EARTH+"_thinker")) {
            z.radius=z.expected=leshracRadius(c.source(),c.radius());
            z.normal=350;
            z.evidence|=BattleRules.WARNING|BattleRules.SPECIAL;
            if (z.radius>0) z.evidence|=BattleRules.SIZE;
        }
        if (TORRENT.equals(c.key()) && thinker && "modifier_kunkka_torrent_thinker".equals(m.name()) &&
                rules.enabled(TORRENT) && c.tick()==tick && c.radius()>0) {
            z.radius=z.expected=c.radius()+kunkkaBonus(c);
            z.evidence|=BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.WARNING;
            z.activated=Integer.MAX_VALUE; // wait for the splash at this thinker
        }
        Warning warning=hammerWarnings.get(c.id());
        if (FROGSTOMP.equals(c.key()) && rules.enabled(c.key()) && z.center!=null) {
            for (Particle p:particles.values()) if (p.age==0 && FROG_THROW.equals(p.name) &&
                    p.binding==c.source() && p.caster==c.source() && z.center.near(p.end) &&
                    p.width>0 && p.width<4000) {
                z.radius=Math.round(p.width);z.measured=p.width;z.expected=radius(c);
                z.residual=Math.round(z.center.distance(p.end)*1000);
                z.evidence|=BattleRules.SPECIAL|BattleRules.PARTICLE|BattleRules.SIZE;
                break;
            }
        }
        if (warning!=null && m.name().equals("modifier_item_meteor_hammer_land") && warning.point.near(z.center)) {
            z.radius=warning.radius;
            z.expected=warning.radius;z.measured=warning.radius;
            z.residual=Math.round(z.center.distance(warning.point)*1000);
            z.evidence|=BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL;
        }
        active.put(m.parent(),z);
    }
    private void skeletonArcher(Entity unit,int tick) {
        int owner=handle(game.reference(unit,"m_hOwnerEntity"));
        Point point=position(unit);
        if (input.slot(owner)<0 || point==null || integer(n(unit,"m_iTeamNum"),-1)!=
                integer(n(input.entity(owner),"m_iTeamNum"),0)) return;
        Modifier m=null;
        for (Modifier mod:tablesIn.pendingMods) if (mod.parent()==unit.getHandle() && mod.caster()==owner &&
                ("modifier_"+BURNING_ARMY).equals(mod.name()) && mod.duration()>0 && !mod.isAura()) {
            if (m!=null) return;
            m=mod;
        }
        if (m==null || !SKELETON_WALK.equals(input.spell(input.entity(m.ability())))) return;
        // In 7.42 even the Scepter archers carry Skeleton Walk's ability
        // handle. The real army starts at the thinker's exact position;
        // its final archer arrives in the packet removing that thinker.
        Cast c=null;
        for (Area z:active.values()) if (BURNING_ARMY.equals(z.cast.key()) && z.cast.source()==owner &&
                (z.evidence&BattleRules.SUMMON)==0 && z.center!=null && z.serial>0) {
            if (z.cast.tick()==tick && !point.near(z.center)) continue;
            if (c!=null) return;
            c=z.cast;
        }
        if (c==null || c.tick()!=tick) for (Stealth s:stealth.values()) if (s.walk!=null &&
                s.walk.ability()==m.ability() && s.walk.source()==owner && tablesIn.endedMods.contains(s.modifier.serial())) {
            c=s.walk;
            break;
        }
        if (c==null || !rules.enabled(c.key())) return;
        Area z=new Area(c,m.parent(),m.serial(),input.now,m.duration(),point,
            BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SUMMON);
        z.bindingName=journal.key(SKELETON_ARCHER);
        active.putIfAbsent(m.parent(),z);
    }
    // A dispenser toggle also produces an item log. Only an actual new
    // ward of the right kind in the same server packet proves placement.
    private Cast placedWard(String type,Entity owner,int tick) {
        if ("CDOTAPlayerController".equals(name(owner))) owner=game.reference(owner,"m_hAssignedHero");
        if (owner==null) return null;
        Cast only=null;
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()!=tick || c.source()!=owner.getHandle() || !rules.placedWard(c.key(),type)) continue;
            if (only!=null) return null;
            only=c;
        }
        return only;
    }
    private final List<Object[]> plagueWards=new ArrayList<>();
    private int plagueHero(Entity unit) {
        int target=input.slot(handle(unit));
        if (target>=0) return target;
        if (!"meepo".equals(game.unitName(unit)) || !Boolean.TRUE.equals(ReplayFields.p(unit,"m_bIsClone"))
                || !Boolean.FALSE.equals(ReplayFields.p(unit,"m_bIsIllusion"))) return -1;
        int owner=input.ownerSlot(unit);
        return owner>=0 && "meepo".equals(game.heroName(owner))?owner:-1;
    }
    private void plagueWard(Entity ward,int tick) {
        int actor=input.ownerSlot(ward),h=ward.getHandle();
        if (actor<0||endedUnit(h)||!Objects.equals(game.team(actor),integer(n(ward,"m_iTeamNum"),0))) return;
        int owner=handle(game.hero(actor)),trigger=0,duration=0;
        if (owner!=handle(game.reference(ward,"m_hOwnerEntity"))) return;
        Cast manual=castIndex.closest(PLAGUE_WARD,owner,0,100);
        if (manual!=null && manual.tick()!=tick) manual=null;
        Cast gale=null;
        // Require a Shard cast, a fresh modifier on an enemy hero using
        // that exact ability, and the new ward in the same packet.
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=owner) continue;
            if (m.parent()==h && m.name().equals("modifier_kill") && m.duration()>0) duration=m.duration();
            if (!("modifier_"+GALE).equals(m.name()) || !rules.enabled(GALE)) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null||!GALE.equals(c.key())||c.source()!=owner||(c.flags()&4)==0||input.now-c.time()>1500) continue;
            Entity unit=input.entity(m.parent());
            if (plagueHero(unit)<0 || !galeContact(m.parent())) continue;
            if (gale!=null && (gale!=c || trigger!=m.parent())) {trigger=0;break;}
            gale=c;trigger=m.parent();
        }
        Cast cause=gale==null?manual:manual==null?gale:null;
        // A real ward at the horn or a simultaneous ambiguous placement
        // has a lifetime but no attributable spell cast.
        if (cause==null) cause=new Cast(-1,input.now,tick,PLAGUE_WARD,actor,owner,0,0,0,0,0,null,0,null,null);
        int start=manual==cause?manual.time():input.now;
        Area z=new Area(cause,h,0,start,duration,position(ward),BattleRules.ENTITY|BattleRules.SUMMON);
        z.bindingName=journal.key(PLAGUE_UNIT);
        if (cause==gale) z.plagueTrigger=trigger;
        active.put(h,z);
    }
    private void unitStart(int handle,int tick) throws IOException {
        if (input.slot(handle)>=0) return;
        Entity e=input.entity(handle);
        if (e==null) return;
        String unit=game.unitName(e);
        if ("npc_dota_lone_druid_bear".equals(unit)) bears.add(handle);
        String specific=input.definition(e);
        if (PLAGUE_UNIT.equals(specific) && rules.enabled(PLAGUE_WARD)) {
            plagueWard(e,tick);
            return;
        }
        if (SKELETON_ARCHER.equals(specific) && (rules.enabled(SKELETON_WALK)||rules.enabled(BURNING_ARMY))) {
            skeletonArcher(e,tick);
            return;
        }
        registerWardFlightOrigin(e,tick);
        Area attached=active.get(handle);
        if (attached!=null) {
            if ((attached.evidence&BattleRules.SUMMON)!=0 && specific!=null) attached.bindingName=journal.key(specific);
            return;
        }
        boolean ward=BattleRules.ward(specific);
        String ability=rules.summon(unit,specific);
        if ("elder_titan_ancestral_spirit".equals(ability)) return; // starts on the active modifier
        if (!ward && ability==null) return;
        Entity owner=game.reference(e,"m_hOwnerEntity");
        if (owner==null && "npc_dota_lone_druid_bear".equals(unit)) {
            int j=input.ownerSlot(e);
            if (j>=0) owner=game.hero(j);
        }
        if (owner==null) return;
        if (ES_STONE.equals(ability) && (integer(n(e,"m_iHealth"),1)==0 || integer(n(e,"m_lifeState"),0)!=0)) {
            Point sp=position(e);
            if (sp!=null) esConsumedStones.put(owner.getHandle(),sp);
            return;
        }
        Cast c=SS_WARDS.equals(ability)&&rules.enabled(SS_URN)?shamanWard(e,owner)
                :ward?placedWard(specific,owner,tick):castIndex.closest(ability,owner.getHandle(),0,2000);
        if (c==null || !ward && BattleRules.samePacketSpawn(ability) && c.tick()!=tick) return;
        if (ward && integer(n(e,"m_iTeamNum"),-1)!=integer(n(input.entity(c.source()),"m_iTeamNum"),0)) return;
        int life=0;
        if (SS_WARDS.equals(ability)&&rules.enabled(SS_URN)) for (Modifier m:tablesIn.pendingMods)
            if (m.parent()==handle&&m.caster()==owner.getHandle()&&SS_WARD_MOD.equals(m.name())) {life=m.duration();break;}
        Area z=new Area(c,handle,0,Math.max(c.time(),input.now),life,position(e),BattleRules.ENTITY|BattleRules.SUMMON);
        if (specific!=null) z.bindingName=journal.key(specific);
        active.put(handle,z);
    }

    private static final String GORGON="medusa_gorgon_grasp", GORGON_TELL=GORGON+"_tell";
    private static final String PH_DIVE="phoenix_icarus_dive", PH_RAY="phoenix_sun_ray",
        PH_RAY_FX="phoenix_sunray", PH_NOVA="phoenix_supernova", PH_FIRE="phoenix_launch_fire_spirit",
        PH_FIRE_LAUNCH="phoenix_fire_spirit_launch", PH_FIRE_GROUND="phoenix_fire_spirit_ground",
        PH_REBORN="phoenix_supernova_reborn", PH_BROKEN="phoenix_supernova_death";
    private final List<Object[]> phoenixCues=new ArrayList<>();
    private final Map<Integer,PhoenixCue> phoenixDives=new HashMap<>(),phoenixEggs=new HashMap<>();
    private final Map<Integer,PhoenixRay> phoenixRays=new HashMap<>();
    private final ArrayDeque<PhoenixSpirit> phoenixSpirits=new ArrayDeque<>();
    private int phoenixSlot=-1;
    private record PhoenixSpirit(Cast cast,Point point) {}
    private final class PhoenixCue {
        final int from,kind,actor,cast,handle,serial,normal,radius,other;
        final List<Integer> track=new ArrayList<>();
        PhoenixCue(int from,int kind,int actor,int cast,int handle,int serial,int normal,int radius,int other) {
            this.from=from; this.kind=kind; this.actor=actor; this.cast=cast; this.handle=handle;
            this.serial=serial; this.normal=normal; this.radius=radius; this.other=other;
        }
        int maxEggHits;
        int last(int offset) {return track.isEmpty()?0:track.get(track.size()-6+offset);}
        Point point() {return position(last(1),last(2));}
        void sample(int time,Point pt,int vis,int a,int b) throws IOException {
            if (pt==null||time<from||!track.isEmpty()&&time<last(0)) return;
            int x=pt.ix(),y=pt.iy();
            if (!track.isEmpty()&&time==last(0)) {
                int j=track.size()-6;
                track.set(j+1,x);track.set(j+2,y);track.set(j+3,vis);
                track.set(j+4,a);track.set(j+5,b);return;
            }
            if (!track.isEmpty()&&last(1)==x&&last(2)==y&&last(3)==vis&&last(4)==a&&last(5)==b) return;
            journal.point();
            track.add(time);track.add(x);track.add(y);track.add(vis);track.add(a);track.add(b);
        }
        void close(int end,int result) throws IOException {
            trimAfter(track,6,end-1);
            if (!track.isEmpty() && end>from) journal.add(phoenixCues,from,end,kind,cast,actor,handle,normal,radius,other,result,track);
        }
    }
    private static final class PhoenixRay {
        final int source,from;
        int originUnit,tipUnit,visRadius;
        Point origin,tip;
        PhoenixCue cue;
        PhoenixRay(int source,int from) {this.source=source;this.from=from;}
    }
    private void phoenixRayParticle(int id,CUserMsg_ParticleManager m) {
        // Unlike a nominal ray reconstructed from the cast cursor, these control
        // points move with the head and with the invisible endpoint thinker.
        PhoenixRay r=phoenixRays.get(id);
        if (r==null) return;
        if (m.hasUpdateParticleEnt()) {
            var p=m.getUpdateParticleEnt();
            if (p.getControlPoint()==0) r.originUnit=p.getEntityHandle();
            else if (p.getControlPoint()==1) r.tipUnit=p.getEntityHandle();
        } else if (m.hasUpdateParticleFallback()) {
            var p=m.getUpdateParticleFallback();
            if (!p.hasPosition()) return;
            Point pt=world(p.getPosition().getX(),p.getPosition().getY());
            if (p.getControlPoint()==0) r.origin=pt;
            else if (p.getControlPoint()==1) r.tip=pt;
        } else if (m.hasSetParticleFowProperties()) {
            var p=m.getSetParticleFowProperties();
            if (p.getFowControlPoint()==0&&p.getFowControlPoint2()==1&&p.getFowRadius()>0&&p.getFowRadius()<800)
                r.visRadius=Math.round(p.getFowRadius());
        }
    }
    private Cast phoenixCast(String key,int source,int ability,int window) {
        Cast c=castIndex.closest(key,source,ability,window);
        return c!=null&&c.slot()==phoenixSlot&&c.source()==source&&(c.flags()&33)==0?c:null;
    }
    private boolean phoenixModifier(Modifier m,int tick) throws IOException {
        if (phoenixSlot<0||m.caster()!=handle(game.hero(phoenixSlot))||m.isAura()) return false;
        if (m.name().equals("modifier_"+PH_DIVE)&&m.parent()==m.caster()&&rules.enabled(PH_DIVE)) {
            Cast c=phoenixCast(PH_DIVE,m.caster(),m.ability(),160);
            if (c!=null&&m.duration()>0&&m.duration()<=10000) {
                PhoenixCue z=new PhoenixCue(c.time(),0,c.slot(),c.id(),m.parent(),m.serial(),m.duration(),0,-1);
                // The previous packet is the release point only when we still have
                // the same entity and the first displacement was not a teleport.
                Point first=position(input.entity(m.parent())),prior=actors.previous[c.slot()];
                if (first!=null&&prior!=null&&actors.previousHeroHandle[c.slot()]==m.parent()&&prior.distance(first)<150)
                    z.sample(c.time(),prior,actors.previousHeroMask[c.slot()],0,0);
                else z.sample(c.time(),first,input.mask(input.entity(m.parent())),0,0);
                phoenixDives.put(m.serial(),z);
            }
            return true;
        }
        if (m.name().equals("modifier_phoenix_sun")&&rules.enabled(PH_NOVA)
                &&"npc_dota_phoenix_sun".equals(input.definition(input.entity(m.parent())))&&m.duration()>0&&m.duration()<=15000) {
            Cast c=phoenixCast(PH_NOVA,m.caster(),m.ability(),160);
            if (c!=null) {
                int other=-1;
                for (Modifier p:tablesIn.pendingMods) if (p.parent()!=m.caster()&&p.caster()==m.caster()&&
                        p.ability()==m.ability()&&p.name().equals("modifier_phoenix_supernova_hiding")&&input.slot(p.parent())>=0) {
                    if (other>=0&&other!=input.slot(p.parent())) {other=-1;break;}
                    other=input.slot(p.parent());
                }
                PhoenixCue z=new PhoenixCue(c.time(),2,c.slot(),c.id(),m.parent(),m.serial(),m.duration(),
                    1200+areaBonus(c.source()),other);
                int rank=Math.min(3,Math.max(1,c.level()))-1;
                z.maxEggHits=((c.flags()&2)!=0?new int[]{7,10,13}:new int[]{6,8,10})[rank];
                if (castIndex.talents.getOrDefault(c.source(),Set.of()).contains("special_bonus_unique_phoenix_1")) z.maxEggHits+=2;
                phoenixEggs.put(m.parent(),z);
            }
            return true;
        }
        if (m.name().equals("modifier_stunned")&&m.duration()>0&&PH_NOVA.equals(input.spell(input.entity(m.ability())))&&
                rules.enabled(PH_NOVA)&&input.slot(m.parent())>=0) {
            timedLink(m,input.slot(m.parent()),phoenixSlot,PH_NOVA,tick);
            return true;
        }
        return false;
    }
    private void updatePhoenix(int tick) throws IOException {
        if (phoenixSlot<0) return;
        int source=handle(game.hero(phoenixSlot));
        for (var it=phoenixDives.values().iterator();it.hasNext();) {
            PhoenixCue z=it.next();
            Entity hero=input.entity(z.handle);
            Point at=position(hero);
            Cast stop=phoenixCast(PH_DIVE+"_stop",source,0,100),egg=phoenixCast(PH_NOVA,source,0,100);
            boolean transformed=egg!=null&&egg.tick()==tick,halted=stop!=null&&stop.tick()==tick;
            boolean end=tablesIn.endedMods.contains(z.serial)||tablesIn.deleted.contains(z.handle)||transformed||halted||
                integer(n(hero,"m_iHealth"),0)<=0||input.now-z.from>z.normal+200;
            if (end) {
                if (!transformed&&at!=null&&z.point()!=null&&at.distance(z.point())<190)
                    z.sample(Math.max(z.from,input.now-1),at,input.mask(hero),0,0);
                z.close(input.now,transformed?2:halted?1:Math.abs(input.now-z.from-z.normal)<=100?0:3);
                it.remove();
            } else z.sample(input.now,at,input.mask(hero),0,0);
        }
        phoenixSpirits.removeIf(x->input.now-x.cast.time()>4500);
        List<Particle> events=null;
        for (Particle p:particles.values()) if (!p.used&&
                (p.name.equals(PH_FIRE_LAUNCH)||p.name.equals(PH_FIRE_GROUND)||p.name.equals(PH_REBORN)||p.name.equals(PH_BROKEN))) {
            if (events==null) events=new ArrayList<>();
            events.add(p);
        }
        if (events!=null) for (Particle p:events) {
            if (p.name.equals(PH_FIRE_LAUNCH)&&p.caster==source&&p.axis!=null&&rules.enabled(PH_FIRE)) {
                Cast c=phoenixCast(PH_FIRE,source,0,150);
                if (c!=null&&phoenixSpirits.stream().noneMatch(x->x.cast.id()==c.id()))
                    phoenixSpirits.add(new PhoenixSpirit(c,p.axis));
                p.used=true;
            }
            if (p.name.equals(PH_FIRE_GROUND)&&p.caster==source&&p.origin!=null&&p.end!=null&&rules.enabled(PH_FIRE)) {
                int radius=p.end.ix()-16384;
                if (radius<=0||radius>900) continue;
                PhoenixSpirit match=null;
                // Ground particle is the impact proof; launch point only identifies
                // which concurrent spirit arrived. Identical endpoints consume FIFO.
                for (PhoenixSpirit q:phoenixSpirits)
                    if (q.point.distance(p.origin)<2f) {match=q;break;}
                if (match==null) continue;
                phoenixSpirits.remove(match);
                int at=Math.max(match.cast.time(),input.now);
                PhoenixCue impact=new PhoenixCue(at,3,phoenixSlot,match.cast.id(),source,0,0,radius,-1);
                impact.sample(at,p.origin,0,0,0);
                impact.close(at+1,0);
                p.used=true;
            }
        }
        for (var it=phoenixEggs.values().iterator();it.hasNext();) {
            PhoenixCue z=it.next();
            Entity egg=input.entity(z.handle);
            Point pos=position(egg);
            int hp=integer(n(egg,"m_iHealth"),0),max=integer(n(egg,"m_iMaxHealth"),0),vis=input.mask(egg);
            Particle outcome=null;
            if (events!=null) for (Particle p:events) if (!p.used&&p.origin!=null&&(
                p.name.equals(PH_BROKEN)&&p.caster==z.handle||
                p.name.equals(PH_REBORN)&&p.caster==source&&z.point()!=null&&p.origin.distance(z.point())<4)) {
                outcome=p;break;
            }
            if (outcome!=null||tablesIn.endedMods.contains(z.serial)||tablesIn.deleted.contains(z.handle)||hp<=0||input.now-z.from>z.normal+200) {
                if (outcome!=null) {
                    boolean success=PH_REBORN.equals(outcome.name);
                    PhoenixCue impact=new PhoenixCue(input.now,success?4:5,phoenixSlot,z.cast,z.handle,0,0,
                        success?z.radius:0,z.other);
                    impact.sample(input.now,outcome.origin,z.last(3),0,0);
                    impact.close(input.now+1,0);
                    outcome.used=true;
                }
                z.close(input.now,0);
                it.remove();
            } else if (max>0&&hp<=max) {
                // Replay exposes integer percent HP; invert the published attack
                // count (including Scepter/talent) into quarter-attack units.
                int quanta=z.maxEggHits*4;
                z.sample(input.now,pos,vis,Math.max(1,Math.round((float)hp*quanta/max)),quanta);
            }
        }
        for (var it=phoenixRays.entrySet().iterator();it.hasNext();) {
            var entry=it.next();
            PhoenixRay r=entry.getValue();
            if (r.source!=source) {it.remove();continue;}
            if (endedParticles.contains(entry.getKey())||input.now-r.from>12000) {
                if (r.cue!=null) r.cue.close(input.now,0);
                it.remove();continue;
            }
            Point origin=r.origin!=null?r.origin:position(input.entity(r.originUnit));
            Point tip=r.tip!=null?r.tip:position(input.entity(r.tipUnit));
            if (origin==null||tip==null||origin.distance(tip)<150||origin.distance(tip)>2300) continue;
            PhoenixCue egg=phoenixEggs.values().stream().filter(e->e.point()!=null&&e.point().distance(origin)<100).findFirst().orElse(null);
            int vis=egg==null?input.mask(input.entity(r.originUnit)):egg.last(3);
            if (r.cue==null) {
                Cast c=phoenixCast(PH_RAY,source,0,350);
                r.cue=new PhoenixCue(input.now,1,phoenixSlot,c==null?-1:c.id(),source,0,0,r.visRadius,-1);
            }
            // Endpoint is routinely a non-public thinker. Only show the beam
            // to enemies when both its origin and endpoint are actually visible.
            r.cue.sample(input.now,origin,vis&input.mask(input.entity(r.tipUnit)),tip.ix(),tip.iy());
        }
    }

    private record GraspRing(Area area,int launch,int expected) {}
    private final Map<Integer,GraspRing> graspRings=new HashMap<>();

    private static final class Particle {
        final String name;
        final int caster,owner;
        Point origin,end,axis;
        Point[] shards;
        float rx,ry,rz,width,waveDuration,startZ,endZ,ux,uy,speed,fowRadius,springCharge=-1;
        int binding,victim,chain,age,created,plasmaTurn;
        int song=-1;
        float graspDelay,graspRadius;
        boolean dirty=true,used;
        Curve curve;
        Shot shot;
        Particle(String name,int caster,int owner){this.name=name;this.caster=caster;this.owner=owner;}
    }

    private static final String PLASMA="razor_plasma_field", PLASMA_FX="razor_plasmafield",
        PLASMA_TALENT="special_bonus_unique_razor_plasmafield_second_ring",
        STATIC_LINK="razor_static_link", RAZOR_EYE="razor_eye_of_the_storm";

    // Both thinkers are created at cast time. Their particles are staggered
    // and end in the same packets as their respective thinkers. CP1 carries
    // speed, outer radius and direction (+1 outward, -1 inward).
    static int plasmaStart(int cast,int spawn,int particle,boolean talent) {
        int delay=particle-spawn;
        if (delay==0 || talent && Math.abs(delay-800)<=70) return cast+delay;
        return -1;
    }
    private void plasmaField(Particle p,boolean ended) {
        if (p.age==0) p.created=input.now;
        if (p.binding!=p.caster || !good(p.caster) || !(p.rx>0 && p.rx<4000 && p.ry>0 && p.ry<4000)) return;
        if (p.rz==-1 && p.plasmaTurn==0) {
            p.plasmaTurn=input.now;
            p.axis=position(input.entity(p.caster));
        }
        if (!ended || p.plasmaTurn<=p.created || p.plasmaTurn>=input.now) return;
        Area match=null;
        for (Area z:active.values()) if (z.cast.source()==p.caster && PLASMA.equals(z.cast.key()) &&
                (tablesIn.deleted.contains(z.parent)||integer(n(input.entity(z.parent),"m_iHealth"),1)==0)) {
            if (match!=null) return;
            match=z;
        }
        if (match==null) return;
        int start=plasmaStart(match.cast.time(),match.packetStart,p.created,
            castIndex.talents.getOrDefault(p.caster,Set.of()).contains(PLASMA_TALENT));
        if (start<0 || start>=p.plasmaTurn) return;
        match.activated=match.radiusAt=start;
        match.radius=Math.round(p.ry);
        match.measured=p.ry;
        match.evidence|=BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL;
        match.waves.addAll(List.of(p.plasmaTurn,x(p.axis),y(p.axis),Math.round(p.rx)));
    }

    // Only the caster's drain modifier and the beam describe the live
    // connection. The damage modifiers can linger and the vision modifier
    // may disappear a packet later. CP1 is a full handle, even on illusions.
    private final Map<Integer,StaticLink> staticLinks=new LinkedHashMap<>();
    private final class StaticLink {
        final Cast cast;
        final int target,slot,serial,initial;
        int from,visibility;
        Point dest;
        StaticLink(Cast c,int target,int serial) {
            this.cast=c;this.target=target;this.slot=input.slot(target);this.serial=serial;
            from=c.time();
            initial=visibility=c.mask() & input.mask(input.entity(c.source())) & input.mask(input.entity(target));
            dest=position(input.entity(target));
        }
        void close(int end) throws IOException {
            if (slot>=0 || dest!=null)
                phase(from,end,cast.slot(),STATIC_LINK,target,slot,cast.origin(),dest,visibility,cast.time(),cast.id());
        }
        void sample() throws IOException {
            if (slot>=0 || input.now<=from) return;
            Entity unit=input.entity(target);
            Point next=position(unit);
            int vis=initial & input.mask(unit);
            if (visibility==vis && Objects.equals(next,dest)) return;
            close(input.now);
            from=input.now;dest=next;visibility=vis;
        }
    }
    private void staticLink(int id,Particle p,int tick) {
        if (p.age!=0 || p.caster!=p.binding || !good(p.victim) || endedParticles.contains(id)) return;
        Cast c=castIndex.closest(STATIC_LINK,p.caster,0,80);
        if (c==null || c.slot()<0 || c.tick()!=tick || good(c.target())&&c.target()!=p.victim) return;
        for (Modifier m:tablesIn.pendingMods) if (("modifier_"+STATIC_LINK).equals(m.name()) &&
                m.parent()==p.caster && m.caster()==p.caster && (!good(c.ability())||c.ability()==m.ability())) {
            staticLinks.put(id,new StaticLink(c,p.victim,m.serial()));
            return;
        }
    }
    private void sampleStaticLinks() throws IOException {
        for (var it=staticLinks.entrySet().iterator();it.hasNext();) {
            var entry=it.next();
            StaticLink s=entry.getValue();
            if (endedParticles.contains(entry.getKey()) || tablesIn.endedMods.contains(s.serial) ||
                    endedUnit(s.cast.source()) || endedUnit(s.target)) {
                s.close(input.now);it.remove();
            } else s.sample();
        }
    }
    // The vector form of Illusory Orb has no linear projectile message.
    // CP1 gives its origin, CP0 is repeatedly updated until destruction.
    private final class Curve {
        final Cast cast;
        final Point origin;
        final int from;
        final Path trail=new Path(journal);
        Curve(Cast c,Point origin) {
            this.cast=c;this.origin=origin;
            from=Math.max(c.time(),input.now);
        }
        void finish(int id,int end,boolean clipped) throws IOException {
            if (end<=from || trail.data.size()<6) {journal.note("shortTrail");return;}
            journal.add(journal.flights,from,end,journal.key(cast.key()),cast.slot(),-1,1,cast.id(),cast.source(),0,id,
                origin.ix(),origin.iy(),0,trail.data,0,clipped?5:6,cast.ability(),BattleRules.PARTICLE);
        }
    }
    private static final String CG="rattletrap_", CG_HOOK=CG+"hookshot", CG_COG=CG+"power_cogs",
        CG_AMBIENT=CG+"cog_ambient", CG_FLARE=CG+"rocket_flare", CG_LIGHT=CG_FLARE+"_illumination",
        CG_JET=CG+"jetpack", CG_BATTERY=CG+"battery_assault", CG_OVERCLOCK=CG+"overclocking";
    private final Map<Integer,Area> cogCharges=new HashMap<>(), clockCreeps=new HashMap<>();
    private record Latch(Cast cast,int handle,Point location,int from,Point origin,int mask) {}
    private final Map<Integer,Latch> latches=new HashMap<>();
    private int pullFrom=-1,pullEnd=-1;
    private static final int CG_BUMP=1<<22,CG_ARRIVAL=1<<23;
    private boolean clockRoster;

    private int hookContact(Log log,int actor) {
        if (!clockRoster || !CG_HOOK.equals(log.name()) || !rules.enabled(CG_HOOK) || actor<0||!"rattletrap".equals(game.heroName(actor))) return 0;
        if (pullEnd>=0) return CG_ARRIVAL;
        return latches.containsKey(actor)?CG_BUMP:0;
    }

    private int clockVictim(Log log,int actor) {
        if (actor<0 || !CG_HOOK.equals(log.name())) return 0;
        int victim=0;
        for (Modifier m:tablesIn.pendingMods) if ("modifier_stunned".equals(m.name()) && input.slot(m.caster())==actor &&
                input.slot(m.parent())<0 && input.sameSource(log.target(),input.entity(m.parent())) && CG_HOOK.equals(input.spell(input.entity(m.ability())))) {
            if (victim!=0 && victim!=m.parent()) return 0;
            victim=m.parent();
        }
        return victim;
    }

    private boolean overclocked(int h) {
        for (Modifier m:tablesIn.modifiers.values()) if (m.caster()==h && m.parent()==h &&
                m.name().equals("modifier_"+CG_OVERCLOCK)) return true;
        return false;
    }
    // The toggle tracker lasts for the full six seconds, even while grounded.
    // Follow only the actual flight modifier, including later re-enables.
    private boolean clockModifier(Modifier m,int target) throws IOException {
        boolean stun=m.name().equals("modifier_stunned");
        if (!stun && !m.name().startsWith("modifier_rattletrap_")) return false;
        int actor=input.slot(m.caster());
        if (actor<0 || !"rattletrap".equals(game.heroName(actor)) || m.isAura()) return false;
        String k=switch(m.name()) {
            case "modifier_"+CG_JET -> CG_JET;
            case "modifier_"+CG_BATTERY -> CG_BATTERY;
            case "modifier_"+CG_OVERCLOCK, "modifier_rattletrap_overheated" -> CG_OVERCLOCK;
            case "modifier_rattletrap_cog_push" -> CG_COG;
            case "modifier_stunned" -> CG_HOOK;
            case "modifier_"+CG_FLARE+"_slow" -> CG_FLARE;
            default -> null;
        };
        if (k==null || !rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability())))) return false;
        boolean push=k.equals(CG_COG);
        if (push||stun) {
            Cast c=castIndex.closest(k,m.caster(),m.ability(),push?10000:2000);
            Point at=position(input.entity(m.parent()));
            if (c!=null && at!=null) {
                if (target<0) {
                    Area area=new Area(c,m.parent(),m.serial(),input.now,m.duration(),at,BattleRules.ENTITY|BattleRules.SPECIAL);
                    area.bindingName=journal.key(input.definition(input.entity(m.parent())));
                    clockCreeps.put(m.serial(),area);
                } else if (push)
                    forced.put(m.serial(),new Motion(c,target,input.now,at,input.mask(input.entity(m.parent())),null));
            }
        } else if (!k.equals(CG_FLARE) && m.parent()!=m.caster()) return false;
        if (target>=0) {
            Cast c=castIndex.byAbility.get(m.ability());
            int start=c!=null&&k.equals(c.key())&&target==actor&&!m.name().equals("modifier_rattletrap_overheated")&&
                    Math.abs(input.now-c.time())<=70?c.time():input.now;
            Object[] row=a(start,target,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),journal.key(k),
                    -1,m.duration(),m.ability(),input.mask(input.entity(m.parent()))&input.mask(input.entity(m.caster())));
            journal.add(journal.links,row);heroEffects.put(m.serial(),row);
        }
        return true;
    }
    private void hookImpact(int time,Cast c,int h,Point p,float radius,int proof) throws IOException {
        if (p==null) return;
        int flags=BattleRules.INSTANT|BattleRules.SPECIAL|proof;
        Object[] row=a(time,time,c.id(),h,p.x(),p.y(),radius,0,input.mask(input.entity(h)),flags,time,
            List.of(),List.of(),0,time,0,0,0,time,-1,0,radius,input.now,input.now,-1);
        if (good(h)) {
            int binding=journal.key(input.definition(input.entity(h)));
            if (binding>=0) {row=Arrays.copyOf(row,26);row[25]=binding;}
        }
        journal.add(journal.regions,row);
    }

    // CP1 is initially a world-space launch vector. Rebinding it to the
    // launcher signals a miss. Rebinding to another unit identifies the latch,
    // even if the friendly anchor receives no damage or stun.
    private void hookLatch(Particle p,int id) throws IOException {
        Shot launch=p.shot;
        Cast c=launch.cast;
        boolean miss=p.victim==c.source();
        int h=miss?0:p.victim;
        Point anchor=miss?launch.aim:p.axis;
        if (anchor==null) anchor=position(input.entity(h));
        int turn=!miss && pullFrom>=launch.from?pullFrom:input.now;
        finishShot(launch,id,turn,false);
        Object[] flight=journal.flights.get(journal.flights.size()-1);
        flight[4]=input.slot(h);flight[8]=h;
        p.shot=null;p.used=true;
        hookImpact(turn,c,h,anchor,0,BattleRules.PARTICLE);
        if (miss||anchor==null) return;
        Point from=turn==launch.from?launch.origin:position(input.entity(c.source()));
        if (pullFrom==turn&&from!=null) latches.put(c.slot(),new Latch(c,h,anchor,turn,from,input.mask(input.entity(c.source()))));
    }
    // The combat log also covers sub-packet pulls which never survive in the
    // active-modifier table. Arrival needs both a removal and sampled proximity.
    private void endLatch() throws IOException {
        for (var it=latches.values().iterator();it.hasNext();) {
            Latch a=it.next();
            if (pullEnd<a.from && input.now-a.from<2000) continue;
            it.remove();
            Cast c=a.cast;
            Entity caster=input.entity(c.source());
            Point at=position(caster);
            if (pullEnd<a.from||at==null||integer(n(caster,"m_iHealth"),0)<=0) continue;
            if (a.origin.distance(at)>1) journal.add(journal.moves,a.from,pullEnd,c.id(),c.slot(),x(a.origin),y(a.origin),x(at),y(at),
                    a.mask & input.mask(caster));
            Point anchor=position(input.entity(a.handle));
            if (at.distance(anchor==null?a.location:anchor)<=175)
                hookImpact(pullEnd,c,0,at,(overclocked(c.source())?262.5f:175)+areaBonus(c),BattleRules.ENTITY|BattleRules.SIZE);
        }
        pullFrom=pullEnd=-1;
    }
    private void clockObjects() throws IOException {
        for (var it=clockCreeps.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (tablesIn.endedMods.contains(z.serial)||tablesIn.deleted.contains(z.parent)) {z.finish(input.now);it.remove();}
            else z.sample();
        }
        for (var pair:particles.entrySet()) {
            Particle p=pair.getValue();
            int id=pair.getKey();
            if (p.used) continue;
            if (CG_AMBIENT.equals(p.name)&&rules.enabled(CG_COG)) {
                Area z=active.get(p.binding);
                if (z!=null && z.cast.source()==p.caster && z.cast.key().equals(CG_COG) && z.center!=null) {
                    z.evidence|=BattleRules.PARTICLE|BattleRules.SPECIAL;
                    z.waves.addAll(List.of(z.from,x(z.center),y(z.center),overclocked(p.caster)?115:185));
                    cogCharges.put(id,z);
                    p.used=true;
                }
                continue;
            }
            boolean hook=p.name.equals(CG_HOOK);
            if ((!hook&&!p.name.equals(CG_FLARE))||!rules.enabled(p.name)) continue;
            if (p.shot==null && p.origin!=null && p.end!=null && p.speed>0 && p.binding==p.caster) {
                Cast c=castIndex.closest(p.name,p.caster,0,hook?120:470);
                if (c!=null && c.slot()>=0 && "rattletrap".equals(game.heroName(c.slot())) && p.origin.distance(p.end)>0)
                    p.shot=new Shot(c,input.now-c.time()<=70?c.time():input.now,p.origin,p.end,p.speed,radius(c));
            }
            if (p.shot==null) continue;
            if (hook && good(p.victim)) hookLatch(p,id);
            if (hook||!endedParticles.contains(id)) continue;
            // Side rockets have separate CP0s, endpoints and death ticks.
            // CP0 of the illumination must agree with this particular CP1.
            for (Particle glow:particles.values()) if (!glow.used && glow.age==0 && CG_LIGHT.equals(glow.name) &&
                    glow.caster==p.caster && p.end.near(glow.origin) && glow.rx>0 && glow.rx<30) {
                int ms=millis(glow.rx),r=p.shot.radius;
                journal.add(journal.regions,input.now,input.now+ms,p.shot.cast.id(),0,glow.origin.x(),glow.origin.y(),r,ms,0,
                    BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE,input.now,List.of(),List.of(),
                    0,input.now,0,0,0,input.now,-1,0,r,input.now,input.now+ms,-1);
                glow.used=true;
                break;
            }
        }
        endLatch();
        for (int id:endedParticles) {
            Area z=cogCharges.remove(id);
            if (z!=null && active.get(z.parent)==z && z.lastMask>=0)
                z.waves.addAll(List.of(input.now,z.lastX,z.lastY,0));
        }
        cogCharges.values().removeIf(z->active.get(z.parent)!=z);
    }

    private static final class Hook {
        final int id;
        int caster, seenTick=-1, startTime=-1, turnTime=-1, victim;
        Cast cast;
        Point origin, maxEnd, catchPoint, returnAnchor;
        float speed, maxDist, width;
        boolean caught, turned, dropped, dropEmitted, ended, outEmitted;
        Hook(int id,int caster) {this.id=id;this.caster=caster;}
    }
    private final Map<Integer,Hook> hooks=new LinkedHashMap<>();
    private final Set<Integer> usedHookCasts=new HashSet<>();
    private final Map<Integer,Particle> particles=new LinkedHashMap<>();
    private final Set<Integer> endedParticles=new HashSet<>();
    @OnMessage(CUserMsg_ParticleManager.class)
    public void particle(CUserMsg_ParticleManager m) {
        if (!game.active()) return;
        int id=m.getIndex();
        Hook hk=hooks.get(id);
        if (hk!=null) {
            if (m.hasDestroyParticle()) {hk.ended=true;return;}
            if (m.hasUpdateParticleEnt()) {
                var cp=m.getUpdateParticleEnt();
                int i=cp.getControlPoint();
                Point fb=cp.hasFallbackPosition()?world(cp.getFallbackPosition().getX(),cp.getFallbackPosition().getY()):null;
                if (i==0 && hk.origin==null) {
                    if (good(cp.getEntityHandle())) hk.caster=cp.getEntityHandle();
                    hk.origin=fb!=null?fb:position(input.entity(hk.caster));
                } else if (i==1 && !hk.turned) {
                    hk.turned=true;
                    hk.victim=cp.getEntityHandle();
                    hk.catchPoint=fb!=null?fb:position(input.entity(hk.victim));
                } else if (i==1 && hk.turned && hk.caught && cp.getEntityHandle()==hk.caster) {
                    hk.dropped=true;
                }
            } else if (m.hasUpdateParticleTransform() && m.getUpdateParticleTransform().hasPosition()) {
                var cp=m.getUpdateParticleTransform();
                var v=cp.getPosition();
                int i=cp.getControlPoint();
                if (i==0 && hk.turned) hk.returnAnchor=world(v.getX(),v.getY());
                else if (i==1 && !hk.turned) hk.maxEnd=world(v.getX(),v.getY());
                else if (i==2) {hk.speed=v.getX();hk.maxDist=v.getY();hk.width=v.getZ();}
                else if (i==5 && v.getX()>=0.5f) hk.caught=true;
            }
            return;
        }
        if (m.hasDestroyParticle()) {endedParticles.add(id);return;}
        if (m.hasCreateParticle()) {
            var cr=m.getCreateParticle();
            String res=input.resource(cr.getParticleNameIndex());
            if (res.isEmpty() || particles.size()>=4096) return;
            if (PH_RAY_FX.equals(res)&&phoenixSlot>=0&&rules.enabled(PH_RAY)&&phoenixRays.size()<32) {
                int src=good(cr.getEntityHandleForModifiers())?cr.getEntityHandleForModifiers():cr.getEntityHandle();
                phoenixRays.put(id,new PhoenixRay(src,input.now));
            }
            if (res.equals("pudge_meathook") && rules.enabled("pudge_meat_hook")) {
                int owner=cr.getEntityHandle(),source=cr.getEntityHandleForModifiers();
                hooks.put(id,new Hook(id,good(source)?source:owner));
                return;
            }
            if (res.equals("dropped_aegis") && good(cr.getEntityHandle())) groundShields.add(cr.getEntityHandle());
            int owner=cr.getEntityHandle(),source=cr.getEntityHandleForModifiers();
            if (res.equals("immunity_sphere") && good(owner) && rules.enabled("item_sphere"))
                sphereEffects.add(owner);
            Particle created=new Particle(res,good(source)?source:owner,owner);
            created.created=input.now;
            particles.put(id,created);
        }
        if (!phoenixRays.isEmpty()) phoenixRayParticle(id,m);
        Particle p=particles.get(id);
        if (p==null || p.used) return;
        p.dirty=true;
        boolean fan="phantom_assassin_shard_fan_of_knives".equals(p.name);
        if (m.hasSetParticleFowProperties() && (fan||FISSURE.equals(p.name)||"monkey_king_strike".equals(p.name)||p.name.startsWith("jakiro_"))) {
            var f=m.getSetParticleFowProperties();
            int end=p.name.startsWith("jakiro_dual_breath")?3:fan?-1:1;
            if (f.hasFowControlPoint() && f.getFowControlPoint()==0 && f.getFowControlPoint2()==end
                    && f.getFowRadius()>0 && f.getFowRadius()<4000)
                p.fowRadius=f.getFowRadius();
        } else if (m.hasUpdateParticleTransform()) {
            var cp=m.getUpdateParticleTransform();
            if (cp.getControlPoint()==3 && (WR_GALE+"_owner").equals(p.name) && cp.hasOrientation()) {
                var q=cp.getOrientation();
                p.ux=-2*q.getZ()*q.getW();
                p.uy=1-2*q.getZ()*q.getZ();
            }
            int i=cp.getControlPoint();
            if (SONG_RING.equals(p.name) && i==3) {
                // Red sends the CP3 update with its zero vector omitted.
                float code=cp.getPosition().getX();
                if (code==0 || code==1 || code==3) p.song=(int)code;
            }
            if (!cp.hasPosition()) return;
            var v=cp.getPosition();
            if (DISPOSE_FX.equals(p.name) || PULSE_FX.equals(p.name) || REBOUND_FX.equals(p.name)) {
                boolean rebound=REBOUND_FX.equals(p.name);
                if (i==(rebound?10:0)) p.origin=world(v.getX(),v.getY());
                if (i==(rebound?9:1) && v.getX()==v.getY() && v.getY()==v.getZ()) p.width=v.getX();
                return;
            }
            if (SHARDS.equals(p.name)) {
                if (p.shards==null) p.shards=new Point[8];
                if (i>=1 && i<=7) p.shards[i]=world(v.getX(),v.getY());
                if (i==20) p.origin=world(v.getX(),v.getY());
                if (i==21 && v.getX()==v.getY() && v.getX()==v.getZ()) p.waveDuration=v.getX();
                return;
            }
            if (i==1 && BASH.equals(p.name) && v.getX()==v.getY() && v.getY()==v.getZ()) p.width=v.getX();
            if (MARS_IMPACT.equals(p.name) && i==1) {p.ux=v.getX();p.uy=v.getY();}
            if (SONG_RING.equals(p.name) && i==1) p.width=v.getX();
            if (PH_FIRE_LAUNCH.equals(p.name)) {
                if (i==2) p.axis=world(v.getX(),v.getY());
                return;
            }
            if (i==2 && FROG_THROW.equals(p.name)) p.width=v.getY();
            if (i==2 && lickParticle(p.name)) p.speed=v.getX();
            if (i==2 && KEZ_STRIKE.equals(p.name)) p.width=v.getY();
            if (i==2 && KEZ_WAVE.equals(p.name)) p.width=v.getX();
            if (i==2 && KEZ_HOOK.equals(p.name)) p.speed=v.getX();
            if (i==1 && KEZ_GUARD.equals(p.name) && p.axis==null) p.axis=world(v.getX(),v.getY());
            if (i==1 && KEZ_SMOKE.equals(p.name)) {p.width=v.getX();p.speed=v.getZ();}
            if (ILLUMINATE.equals(p.name)) {
                if (i==1) {p.ux=v.getX();p.uy=v.getY();}
                if (i==2) p.width=v.getX();
                if (i==10) p.waveDuration=v.getX();
            } else if (i==2 && (ILLUMINATE+"_charge_spirit_form").equals(p.name)) {
                p.ux=v.getX();p.uy=v.getY();
            }
            if (p.name.startsWith("jakiro_dual_breath")) {
                // CP2 expands repeatedly, including twice in the first packet.
                if (i==2 && p.width==0 && v.getX()==v.getY()) p.width=v.getX();
                if (i==4) p.speed=v.getX()-1;
            } else if ("jakiro_ice_path".equals(p.name)||p.name.startsWith("jakiro_macropyre")) {
                if (i==2) {p.speed=v.getX();p.ux=v.getZ();}
                if (i==4 && v.getX()==v.getY()) p.width=v.getX();
            }
            // The afterimage requires CP4 and CP7. CP0 must neither
            // supply a missing value nor overwrite either one.
            if (i==0 && !"kez_sai_afterimage_tracking".equals(p.name)) {
                p.origin=world(v.getX(),v.getY());p.startZ=v.getZ();
                if (cp.hasOrientation() && (p.name.startsWith("invoker_glacierwall") || BASH.equals(p.name))) {
                    var q=cp.getOrientation();
                    p.ux=1-2*q.getZ()*q.getZ();
                    p.uy=2*q.getZ()*q.getW();
                }
            }
            if (i==2 && (p.name.startsWith("invoker_glacierwall") ||
                    p.name.equals("hoodwink_bushwhack_projectile") || SNAP_BLOB.equals(p.name) || SNAP_LINGER.equals(p.name))) p.speed=v.getX();
            if (i==1 && (p.end==null || !p.name.equals(CG_HOOK))) {p.end=world(v.getX(),v.getY());p.endZ=v.getZ();}
            if (i==2 && (FISSURE.equals(p.name)||TRAIL.equals(p.name))) p.speed=v.getX();
            if (i==3 && TRAIL.equals(p.name) && v.getX()==v.getY()) p.width=v.getX();
            if (i==2 && (CG_HOOK.equals(p.name)||CG_FLARE.equals(p.name))) p.speed=v.getX();
            if (i==1 && (CG_LIGHT.equals(p.name)||"keeper_dazzling".equals(p.name))) p.rx=v.getX();
            if (CHAIN_PARTICLE.equals(p.name)) {
                if (i==1 && p.axis==null) p.axis=p.end;
                if (i==2) p.speed=v.getX();
            }
            else if (i==3||i==5&&SS_JAR.equals(p.name)) p.axis=world(v.getX(),v.getY());
            if (i==2 && GRENADE_MODEL.equals(p.name)) p.width=v.getY();
            if (i==5 && GRENADE_MODEL.equals(p.name)) {
                p.axis=world(v.getX(),v.getY());
                grenadeLaunches.add(p);
            }
            if (i==3 && "tidehunter_spell_ravage".equals(p.name)) p.width=v.getX();
            if (i==5 && "tidehunter_spell_ravage".equals(p.name)) p.speed=v.getX();
            if (i==5 && FLAMEBREAK.equals(p.name)) {
                p.axis=world(v.getX(),v.getY());
                flameStarts.add(p); // point-blank shots can be destroyed in this packet
            }
            if (i==2&&SS_JAR.equals(p.name)) {p.speed=v.getX();p.width=v.getY();}
            if (i==4 && "kez_sai_afterimage_tracking".equals(p.name)) p.origin=world(v.getX(),v.getY());
            if (i==3 && (p.name.equals("ringmaster_ult_trap") || p.name.equals("ringmaster_ult_mesmerize"))
                    && v.getY()>=2 && v.getY()<=4 && good(p.owner))
                wheelDurations.put(p.owner,millis(v.getY()));
            if (i==1 && (p.name.equals("ringmaster_ult_trap") || p.name.equals("ringmaster_ult_mesmerize")
                    || p.name.equals("ringmaster_wheel_aoe") || p.name.equals("ringmaster_spotlight_lightshaft"))) {p.rx=v.getX();p.ry=v.getY();p.rz=v.getZ();}
            if (i==1 && (LIFT+"_marker").equals(p.name)) p.rx=v.getX();
            if (i==1 && INNER.equals(p.name)) p.width=v.getX();
            if (i==4 && "legion_commander_odds".equals(p.name) && v.getX()==v.getY() && v.getX()==v.getZ()) p.width=v.getX();
            if (i==2 && p.name.equals("terrorblade_scepter") && v.getX()!=v.getZ()) return;
            if (i==2 && v.getX()==v.getY() && !p.name.startsWith("jakiro_dual_breath") && !"tidehunter_spell_ravage".equals(p.name)) p.width=v.getX();
            if (i==2 && (GORGON_TELL.equals(p.name) || GORGON.equals(p.name))) {
                p.graspDelay=v.getX();
                if (GORGON.equals(p.name)) p.graspRadius=v.getY();
            }
            if (i==2 && p.name.equals("monkey_king_spring") && v.getX()==v.getY() && v.getX()==v.getZ())
                p.springCharge=v.getX();
            if (i==2 && p.name.equals("enigma_blackhole_target")) p.origin=world(v.getX(),v.getY());
            if (i==BattleRules.radiusPoint(p.name)) {
                p.rx=v.getX();p.ry=v.getY();p.rz=v.getZ();
            }
        } else if (m.hasUpdateParticleEnt()) {
            var cp=m.getUpdateParticleEnt();
            if (cp.getControlPoint()==6 && CHAKRAM_RETURN.equals(p.name)) p.binding=cp.getEntityHandle();
            if (cp.getControlPoint()==1) {
                p.victim=cp.getEntityHandle();
                if ((LAGUNA_FX.equals(p.name) || ROAR.equals(p.name) || BOLT_FX.equals(p.name) || RIKI_BLINK.equals(p.name) || lickParticle(p.name) ||
                        (HORN+"_debuff").equals(p.name) || (HORN+"_land").equals(p.name) ||
                        FADE_BOLT.equals(p.name) || (FADE_BOLT+"_head").equals(p.name)) && cp.hasFallbackPosition()) {
                    var v=cp.getFallbackPosition();
                    p.end=world(v.getX(),v.getY());
                }
            }
            if (cp.getControlPoint()==1 && CG_HOOK.equals(p.name) && cp.hasFallbackPosition()) {
                var fb=cp.getFallbackPosition();p.axis=world(fb.getX(),fb.getY());
            }
            if (cp.getControlPoint()==3) p.chain=cp.getEntityHandle();
            if (cp.getControlPoint()==7 && "kez_sai_afterimage_tracking".equals(p.name)) p.binding=cp.getEntityHandle();
            if (cp.getControlPoint()==0 && !"kez_sai_afterimage_tracking".equals(p.name)) {
                p.binding=cp.getEntityHandle();
                if (cp.hasFallbackPosition()) {
                    var v=cp.getFallbackPosition();
                    p.origin=world(v.getX(),v.getY());
                }
            }
        }
    }
    private boolean confirmedPoint(Cast c,Point p) {
        if (p==null) return false;
        for (Order o:commands.orders) if (o.type()==5 && o.source()==c.source() && o.key().equals(c.key())
                && o.tick()<=c.tick() && c.tick()-o.tick()<=BattleCommands.ORDER_TICKS && p.near(o.point())) return true;
        return false;
    }
    private boolean delayedDecay(Cast c,Particle p) {
        // A long walk can outlast the normal order window. Only corroborate
        // a fresh, caster-bound impact with the identical point and ability.
        if (!"undying_decay".equals(c.key()) || !good(c.source()) || !good(c.ability())
                || p.caster!=c.source() || Math.abs(p.created-c.time())>70) return false;
        for (Order o:commands.orders) if (o.type()==5 && o.source()==c.source() && o.ability()==c.ability()
                && o.key().equals(c.key()) && c.tick()-o.tick()>BattleCommands.ORDER_TICKS && p.origin.equals(o.point())) return true;
        return false;
    }
    // Jakiro's point and unit casts emit the same *fixed* world axes.
    // CP1 is velocity for Dual Breath, a destination for the other two.
    // The click and the victim's later position never define the axis.
    private static final String FROST="jakiro_dual_breath"+"_ice", HEAT="jakiro_dual_breath"+"_fire",
        ICE_EDGE="jakiro_macropyre"+"_ice_edge";
    private void jakiroAxis(int id,Particle p,int tick) throws IOException {
        boolean breath=FROST.equals(p.name)||HEAT.equals(p.name), ice="jakiro_ice_path".equals(p.name),
            edge=ICE_EDGE.equals(p.name), fire=HEAT.equals(p.name);
        String skill=breath?"jakiro_dual_breath":ice?"jakiro_ice_path":"jakiro_macropyre";
        Point end=breath?p.axis:p.end;
        if (!rules.enabled(skill)||!good(p.caster)||p.origin==null||end==null) return;
        Cast c=null;
        for (Cast candidate:castIndex.recent) {
            if (candidate.source()!=p.caster||!skill.equals(candidate.key())) continue;
            int dt=tick-candidate.tick();
            if (fire?dt<6||dt>8:dt!=0) continue;
            if (c!=null) return;
            c=candidate;
        }
        if (c==null||c.slot()<0||c.level()<1||!good(c.ability())) return;
        double length=p.origin.distance(end);
        if (length<100||length>4000||!(p.speed>0)) return;
        int start=c.time()+(fire?200:0),normal=millis(p.speed);
        int flags=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.VECTOR;
        if (fire||edge) flags|=BattleRules.SECONDARY;
        Area z=new Area(c,0,0,start,normal,p.origin,flags);
        z.axisEnd=end;
        if (breath) {
            // The particle traverses the whole distance in CP4.x - 1 s.
            // Compare CP1 to both components of CP3 - CP0, even for the
            // longer talent shot or an increased area/cast range.
            if (normal>4000 || Math.hypot(p.rx*p.speed-(end.x()-p.origin.x()),p.ry*p.speed-(end.y()-p.origin.y()))>1 ||
                    p.width<150 || p.width>1000 || p.fowRadius!=p.width+125) return;
            z.radius=Math.round(p.width);
            z.measured=p.width;
            z.expected=150+areaBonus(c);
            z.observed=Math.max(start,input.now);
        } else if (ice) {
            // CP2 includes the telegraph in its duration and reflects
            // both skill level and the +0.4 second talent.
            if (normal<3200||normal>5100||millis(p.ux)!=200) return;
            z.activated=start+200;
            z.evidence|=BattleRules.WARNING;
            z.expected=150+areaBonus(c);
            if (p.fowRadius==z.expected) z.radius=z.expected;
        } else {
            // The flame particle is released immediately. Its CP2, not
            // that release, marks expiry. Each upgrade rail has its own
            // measured start and end, offset along and across the flame.
            if (normal!=((c.flags()&2)!=0?15000:10000)) return;
            if (edge) {
                if ((c.flags()&2)==0) return;
                z.radius=50;
            } else {
                if (p.width<250||p.width>1000||p.width!=p.fowRadius) return;
                z.radius=Math.round(p.width);
                z.measured=p.width;
                z.expected=250+areaBonus(c)/2;
            }
        }
        if (z.measured>0 && z.measured==z.expected) z.evidence|=BattleRules.SIZE;
        if (breath||ice) particleAreas.put(id,z);
        else z.finish(start+normal);
    }
    private void measuredAxis(int id,Particle p,String skill,Point end,int width,int length) {
        if (p.origin==null || end==null || !good(p.caster)) return;
        Cast c=castIndex.closest(skill,p.caster,0,750);
        if (skill.equals("pangolier_swashbuckle")) {
            // Shield Crash with Scepter emits its own two sets of four
            // slashes. A Swashbuckle may precede it by less than a second.
            Cast crash=castIndex.closest("pangolier_shield_crash",p.caster,0,250);
            if (crash!=null && (crash.flags()&2)!=0) {
                if (c!=null && c.time()==crash.time()) return;
                if (c==null || crash.time()>c.time()) c=crash;
            }
        }
        if (c==null || !rules.enabled(c.key())) return;
        // Wall of Replica spans the terrain in three dimensions. Keep
        // the measured XY endpoints on the map, even on a ramp.
        double measured=p.origin.distance(end);
        if (skill.equals("dark_seer_wall_of_replica")) {
            measured=Math.hypot(measured,p.endZ-p.startZ);
            length+=areaBonus(c);
        }
        if (skill.equals("invoker_ice_wall")) {
            int bonus=areaBonus(c);
            length+=bonus;
            width+=bonus;
        }
        int evidence=BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
        if (skill.equals("pangolier_swashbuckle")) {
            if (castIndex.talents.getOrDefault(c.source(),Set.of()).contains("special_bonus_unique_pangolier")) length+=200;
            if (!c.key().equals(skill)) evidence|=BattleRules.SECONDARY;
            width+=areaBonus(c);
            if (p.width!=width) return;
            evidence|=BattleRules.SIZE;
        }
        if (Math.abs(measured-length)>1) return;
        int duration=skill.equals("dark_seer_wall_of_replica")?30000:0;
        Modifier wall=null;
        if (skill.equals("dark_seer_wall_of_replica")) for (Modifier m:tablesIn.pendingMods)
            if (m.name().equals("modifier_"+skill) && m.caster()==c.source() && m.ability()==c.ability()) wall=m;
        Area z=new Area(c,wall==null?0:wall.parent(),wall==null?0:wall.serial(),Math.max(c.time(),input.now),duration,p.origin,evidence);
        if (wall!=null) {z.normal=wall.duration();walls.put(wall.parent(),z);}
        z.axisEnd=end;
        z.radius=width;
        if (skill.equals("pangolier_swashbuckle")) {z.expected=width;z.measured=p.width;}
        particleAreas.put(id,z);
        p.used=true;
    }
    // Both particle fallback positions can point at the same anchor.
    // Validate the independent modifier vector against both handles. The
    // far anchor may retire before the primary thinker and active trap.
    private void snare(int id,Particle p,boolean warning) {
        if (!rules.enabled("broodmother_sticky_snare") || !good(p.caster) || p.caster!=p.binding ||
                !good(p.victim) || p.binding==p.victim) return;
        Area a=active.get(p.binding),b=active.get(p.victim);
        if (a==null || !a.cast.key().equals("broodmother_sticky_snare") || (a.cast.flags()&2)==0) return;
        if (warning) {
            Point[] v=snareVectors.get(a.serial);
            if (v==null || b==null || b.cast!=a.cast || b.packetStart!=a.packetStart ||
                    a.packetStart!=input.now || !v[0].near(a.center) || !v[1].near(b.center) ||
                    v[0].distance(v[1])<1 || v[0].distance(v[1])>901) return;
            a.axisEnd=b.center;
            a.peer=b.parent;
            a.residual=Math.round(v[0].distance(a.center)*1000);
            b.residual=Math.round(v[1].distance(b.center)*1000);
            a.observed=b.observed=Math.max(a.from,input.now);
            a.activated=Integer.MAX_VALUE;
            int flags=BattleRules.PARTICLE|BattleRules.THREAD|BattleRules.SPECIAL;
            a.evidence|=flags|BattleRules.VECTOR|BattleRules.WARNING;
            b.evidence|=flags|BattleRules.SECONDARY;
        } else {
            // CP2 gives the thread length, never a radius. Wait for the
            // actual activation packet, even after the nominal two seconds.
            if (a.peer!=p.victim || p.width!=900 || a.activated!=Integer.MAX_VALUE) return;
            a.activated=input.now;
            a.threadParticle=id;
        }
        p.used=true;
    }
    private void glacier(Particle p,boolean marker) {
        // CP0 is a centre plus yaw (unit quaternion), CP1 is half-length,
        // lateral reach and remaining seconds. CP2.x is formation speed.
        if (p.origin==null || !good(p.caster) || !rules.enabled("invoker_ice_wall")
                || Math.abs(Math.hypot(p.ux,p.uy)-1)>.001 || p.speed!=600 || !(p.rz>0)) return;
        Point a=position(p.origin.x()-p.rx*p.ux,p.origin.y()-p.rx*p.uy);
        Point b=position(p.origin.x()+p.rx*p.ux,p.origin.y()+p.rx*p.uy);
        if (a==null || b==null) return;
        Area match=null;
        for (Area z:active.values()) {
            if ((z.evidence&BattleRules.GLACIER)==0 || z.cast.source()!=p.caster ||
                    Math.abs(input.now-z.from-(marker?0:1300))>100 ||
                    Math.abs(input.now-z.from+millis(p.rz)-z.normal)>100) continue;
            if (marker) {
                int bonus=areaBonus(z.cast);
                if (z.center!=null || 2*p.rx!=1200+bonus || p.ry!=150+bonus) continue;
            } else if (z.center==null || !a.near(z.center) || !b.near(z.axisEnd) || z.radius!=p.ry) continue;
            if (match!=null) return;
            match=z;
        }
        if (match==null) return;
        if (marker) {
            match.center=a;match.axisEnd=b;match.observed=match.radiusAt=Math.max(match.from,input.now);
            match.measured=p.ry;match.expected=match.radius=150+areaBonus(match.cast);
            match.evidence|=BattleRules.PARTICLE|BattleRules.VECTOR|BattleRules.SPECIAL|BattleRules.SIZE;
        } else match.activated=input.now;
        p.used=true;
    }
    // Bushwhack has two separate effects. CP1 of the launch is the aimed
    // point. The terminal CP0 can be up to one server step farther along
    // the same ray. Only this second observation supplies the centre.
    private record Shot(Cast cast,int from,Point origin,Point aim,float speed,int radius) {
        boolean reaches(Point hit) {
            double dx=aim.x()-origin.x(),dy=aim.y()-origin.y(),len=origin.distance(aim);
            double x=hit.x()-aim.x(),y=hit.y()-aim.y(),along=(dx*x+dy*y)/len;
            return Math.abs(x*dy-y*dx)<len && along>=-1 && along<=speed/30+1;
        }
    }
    private final ArrayList<Shot> arrivals=new ArrayList<>();
    private void finishShot(Shot shot,int id,int end,boolean clipped) throws IOException {
        float len=shot.origin.distance(shot.aim);
        float scale=shot.speed/len;
        Object[] row=a(shot.from,Math.max(shot.from,end),journal.key(shot.cast.key()),shot.cast.slot(),-1,2,
            shot.cast.id(),shot.cast.source(),0,id,shot.origin.x(),shot.origin.y(),
            (shot.aim.x()-shot.origin.x())*scale,(shot.aim.y()-shot.origin.y())*scale,0,0,len,0,0,0);
        if (clipped) {
            row=Arrays.copyOf(row,21);
            row[20]=BattleRules.CLIPPED;
        } else arrivals.add(shot);
        journal.add(journal.flights,row);
    }
    private final Set<Integer> flashes=new HashSet<>();
    private final Map<Integer,Integer> whipTimes=new HashMap<>();
    private void flash(Particle p,String skill) throws IOException {
        boolean self="puck_waning_rift".equals(skill);
        if (self && good(p.owner)) p.origin=position(input.entity(p.owner));
        if (p.origin==null || good(p.binding)) return;
        if (p.rx<=0 && !skill.equals("crystal_maiden_crystal_nova")) return;
        Cast cast=null;
        boolean ray="hoodwink_bushwhack".equals(skill);
        int launchRadius=0;
        if (ray) for (Shot shot:arrivals) {
            if (!"hoodwink_bushwhack".equals(shot.cast.key()) || !shot.reaches(p.origin)) continue;
            if (cast!=null) {journal.note("ambiguousFlash");return;}
            cast=shot.cast;
            launchRadius=shot.radius;
        }
        if (!ray) for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (input.now-c.time()>(self?100:3000) || !c.key().equals(skill) || good(p.caster) && p.caster!=c.source() ||
                    good(p.owner) && p.owner!=c.source()) continue;
            if (self ? p.owner!=c.source() : !confirmedPoint(c,p.origin) && !delayedDecay(c,p)) continue;
            if (cast!=null) {journal.note("ambiguousFlash");return;}
            cast=c;
        }
        if (cast==null || !flashes.add(cast.id())) return;
        p.used=true;
        // Rubick's temporary stacks can expire between launch and impact.
        int at=Math.max(cast.time(),input.now),base=ray?launchRadius:radius(cast);
        if (CINDER.equals(skill)) {
            Barrel barrel=barrels.remove(cast.id());
            if (barrel!=null && barrel.shot.aim.near(p.origin) && at>cast.time())
                finishShot(barrel.shot,barrel.id,at,false);
        }
        float measured=rules.candidate(skill,p.name,p.rx,p.ry,p.rz),expected=base;
        float size=rules.size(skill,p.name,base,p.rx,p.ry,p.rz);
        if ("ringmaster_tame_the_beasts".equals(skill) && measured>0) {
            int bonus=castIndex.talents.getOrDefault(cast.source(),Set.of()).contains("special_bonus_unique_ringmaster_whip_radius")?75:0;
            int elapsed=whipTimes.getOrDefault(cast.id(),0);
            size=expected=BattleRules.of("ringmaster_tame_the_beasts").channelSize(measured,elapsed,bonus);
        }
        int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL;
        if (ray) proof|=BattleRules.RAY;
        if (size>0) proof|=BattleRules.SIZE;
        journal.add(journal.regions,at,at,cast.id(),0,p.origin.x(),p.origin.y(),size,0,0,proof,at,List.of(),List.of(),
            0,at,0,0,0,at,-1,measured,expected,input.now,input.now,cast.clickError(p.origin));
    }
    private void boundlessStrike(Particle p,int tick) throws IOException {
        if (p.origin==null || p.end==null || !good(p.caster) || good(p.binding) || good(p.victim)
                || !rules.axis(p.name,p.origin.distance(p.end))) return;
        Cast c=castIndex.closest("monkey_king_boundless_strike",p.caster,0,100);
        if (c==null || c.tick()!=tick || !flashes.add(c.id())) return;
        // CP0/CP1 locate the impact independently of the caster's current
        // position. The particle's visibility radius alone cannot prove
        // hit width. Require agreement with strike_radius and live bonuses.
        int at=Math.max(input.now,c.time()),expected=150+areaBonus(c);
        int width=p.fowRadius==expected?expected:0;
        int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.VECTOR;
        if (width>0) proof|=BattleRules.SIZE;
        journal.add(journal.regions,at,at,c.id(),0,p.origin.x(),p.origin.y(),width,0,0,proof,at,List.of(),List.of(),
            BattleRules.BAND,at,0,p.end.x(),p.end.y(),at,-1,p.fowRadius,expected,input.now,input.now,-1);
    }
    private boolean lotusActive(int handle) {
        for (Modifier m:tablesIn.modifiers.values())
            if (m.parent()==handle && "modifier_item_lotus_orb_active".equals(m.name())) return true;
        return false;
    }
    // AoE Hex (level 25 talent) emits no separate ground-ring particle. Require
    // the learned talent, a point-cast order, and at least one hexed unit within
    // the expected radius (plus collision hull), rejecting any mismatch.
    private void voodooAreas(int tick) throws IOException {
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()!=tick || !"lion_voodoo".equals(c.key()) || !rules.enabled(c.key())
                    || c.click()==null || good(c.target()) || c.slot()<0) continue;
            if (!castIndex.talents.getOrDefault(c.source(),Set.of()).contains("special_bonus_unique_lion_4")) continue;
            int expected=250+areaBonus(c);
            Set<Integer> affected=new LinkedHashSet<>();
            for (Modifier m:tablesIn.pendingMods)
                if ("modifier_lion_voodoo".equals(m.name()) && m.caster()==c.source() && m.ability()==c.ability())
                    affected.add(m.parent());
            for (Particle p:particles.values())
                if (p.age==0 && "lion_spell_voodoo_ambient".equals(p.name) && p.caster==c.source() && good(p.owner))
                    affected.add(p.owner);
            int within=0;
            boolean outside=false;
            for (int h:affected) {
                Point pos=position(input.entity(h));
                if (pos==null) continue;
                float d=c.click().distance(pos);
                if (d<=expected+48) within++;
                else if (d>expected+64) {outside=true;break;}
            }
            if (within==0 || outside || !flashes.add(c.id())) continue;
            int at=Math.max(c.time(),input.now);
            int proof=BattleRules.INSTANT|BattleRules.SPECIAL|BattleRules.SIZE;
            journal.add(journal.regions,at,at,c.id(),0,c.click().x(),c.click().y(),expected,0,0,proof,at,List.of(),List.of(),
                0,at,0,0,0,at,-1,0,expected,input.now,input.now,0);
        }
    }
    private static final String DRAGON_SLAVE="lina_dragon_slave", LIGHT_STRIKE="lina_light_strike_array",
        FLAME_CLOAK="lina_flame_cloak", CLOAK_MOD="modifier_"+FLAME_CLOAK,
        LAGUNA_FX="lina_spell_laguna_blade", LAGUNA_MOD="modifier_"+"lina_laguna_blade",
        COUNTERSPELL="antimage_counterspell";

    // Beam direction comes from CP0 and CP1, never the target name. A block
    // without a beam and delay modifier must not create a forward strike.
    static boolean lagunaPair(int source,int target,int from,int to,boolean reverse) {
        if (!good(from) || !good(to) || from==to) return false;
        return reverse ? source==to && target==from : source==from && (target==0 || target==to);
    }
    private String lagunaReflection(int tick,int from,int to) {
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()==tick && COUNTERSPELL.equals(c.key()) && (c.flags()&256)!=0 &&
                    c.source()==from && c.target()==to) return COUNTERSPELL;
        }
        return lotusActive(from)?"item_lotus_orb":null;
    }
    private void lagunaBeams(int tick) {
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()!=tick || !"lina_laguna_blade".equals(c.key()) || !rules.enabled(c.key()) || c.slot()<0) continue;
            for (Particle p:particles.values()) {
                if (p.age!=0 || p.used || !LAGUNA_FX.equals(p.name) || p.caster!=p.binding) continue;
                boolean reverse=p.binding!=c.source();
                if (!lagunaPair(c.source(),c.target(),p.binding,p.victim,reverse)) continue;
                String reflection=reverse?lagunaReflection(tick,p.binding,p.victim):null;
                if (reverse && reflection==null) continue;
                Entity source=input.entity(p.binding),target=input.entity(p.victim);
                Point from=p.origin!=null?p.origin:position(source),to=p.end!=null?p.end:position(target);
                if (from==null || to==null) continue;
                for (Modifier m:tablesIn.pendingMods) {
                    if (!LAGUNA_MOD.equals(m.name()) || m.caster()!=p.binding || m.parent()!=p.victim ||
                            m.duration()<=0 || tablesIn.endedMods.contains(m.serial()) || beamAreas.containsKey(m.serial()) ||
                            !reverse && good(c.ability()) && c.ability()!=m.ability()) continue;
                    Area z=new Area(c,m.parent(),m.serial(),c.time(),m.duration(),from,
                        BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.VECTOR);
                    z.axisEnd=to;z.firstMask=input.mask(source)&input.mask(target);
                    if (reverse) z.bindingName=journal.key(reflection);
                    beamAreas.put(m.serial(),z);
                    p.used=true;
                    break;
                }
            }
        }
    }

    // Slow Burn can report the original spell as inflictor, even in the
    // impact packet. Consume each actual impact or delay removal only once.
    private record LinaHit(int cast,int victim) {}
    private LinaHit linaHit(Log l,int source,int victim) {
        if ("lina_laguna_blade".equals(l.name())) {
            Area match=null;
            for (Area z:beamAreas.values()) {
                if (!"lina_laguna_blade".equals(z.cast.key()) || !tablesIn.endedMods.contains(z.serial) ||
                        (z.bindingName>=0?z.cast.target():z.cast.source())!=source) continue;
                if (good(victim) ? z.parent!=victim :
                        input.slot(z.parent)>=0 || !Objects.equals(z.cast.targetName(),l.target()) || ((z.cast.flags()^l.flags())&128)!=0)
                    continue;
                if (match!=null) return null;
                match=z;
            }
            if (match==null) return null;
            for (int i=journal.hits.size()-1;i>=0;i--) {
                Object[] h=journal.hits.get(i);
                if ((int)h[7]!=l.tick()) break;
                if ((int)h[13]==match.cast.id() && (int)h[8]==match.parent) return null;
            }
            return new LinaHit(match.cast.id(),match.parent);
        }
        Cast c=castIndex.closest(DRAGON_SLAVE,source,0,1200);
        if (c==null || !good(victim)) return null;
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || !"lina_spell_dragon_slave_impact".equals(p.name) || p.caster!=source) continue;
            if (p.owner!=victim) {
                // Tempest Double shares a combat-log name with its owner.
                if (!"arc_warden".equals(l.target())) continue;
                boolean clone=false;
                for (Modifier m:tablesIn.modifiers.values()) if ("modifier_arc_warden_tempest_double".equals(m.name()) &&
                        m.parent()==p.owner && m.caster()==victim) {clone=true;break;}
                if (!clone) continue;
            }
            p.used=true;
            return new LinaHit(c.id(),p.owner);
        }
        return null;
    }

    // Finger of Death emits one particle per struck unit and a 0.25s delay
    // modifier. CP3 distinguishes the primary beam (CP3==caster) from Scepter
    // splash branches (CP3==primary target). Lotus reflections share the packet.
    private void fingerBeams(int tick) {
        List<Cast> fingers=null;
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()==tick && "lion_finger_of_death".equals(c.key()) && rules.enabled(c.key()) && c.slot()>=0) {
                if (fingers==null) fingers=new ArrayList<>();
                fingers.add(c);
            }
        }
        if (fingers==null) return;
        List<Particle> beams=new ArrayList<>();
        Set<String> splashOrigins=new HashSet<>(), struckBy=new HashSet<>();
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || !"lion_spell_finger_of_death".equals(p.name)
                    || !good(p.binding) || !good(p.victim) || !good(p.chain)) continue;
            beams.add(p);
            if (p.chain!=p.binding) splashOrigins.add(p.binding+":"+p.chain);
            else struckBy.add(p.binding+":"+p.victim);
        }
        for (Particle p:beams) {
            Modifier mod=null;
            for (Modifier m:tablesIn.pendingMods) {
                if (!"modifier_lion_finger_of_death".equals(m.name()) || tablesIn.endedMods.contains(m.serial())
                        || beamAreas.containsKey(m.serial()) || m.caster()!=p.binding || m.parent()!=p.victim) continue;
                mod=m;break;
            }
            if (mod==null) continue;
            Cast match=null;
            boolean reflected=false;
            for (Cast c:fingers) if (c.source()==p.binding) {
                if (match!=null) {match=null;break;}
                match=c;
            }
            if (match==null && input.slot(p.binding)>=0 && lotusActive(p.binding)) {
                for (Cast c:fingers) if ((c.target()==p.binding || struckBy.contains(c.source()+":"+p.binding))
                        && (p.victim==c.source() || p.chain==c.source())) {
                    if (match!=null) {match=null;break;}
                    match=c;
                }
                reflected=match!=null;
            }
            if (match==null) continue;
            boolean splash=p.chain!=p.binding;
            Entity castEnt=input.entity(p.binding),fromEnt=input.entity(splash?p.chain:p.binding),toEnt=input.entity(p.victim);
            Point pFrom=position(fromEnt),pTo=position(toEnt);
            if (pFrom==null || pTo==null) continue;
            int vis=input.mask(castEnt)&input.mask(fromEnt)&input.mask(toEnt);
            int evidence=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.VECTOR;
            int rad=0;
            if (splash) evidence|=BattleRules.SECONDARY;
            else {
                boolean scepter=reflected
                    ? (game.hasUpgrade(p.binding,true) || splashOrigins.contains(p.binding+":"+p.victim))
                    : (match.flags()&2)!=0;
                if (scepter) {
                    rad=325+areaBonus(p.binding);
                    evidence|=BattleRules.SIZE;
                }
            }
            Area z=new Area(match,mod.parent(),mod.serial(),Math.max(match.time(),input.now),mod.duration(),pFrom,evidence);
            z.axisEnd=pTo;z.radius=rad;z.expected=rad;z.firstMask=vis;
            if (reflected) z.bindingName=journal.key("item_lotus_orb");
            beamAreas.put(mod.serial(),z);
            p.used=true;
        }
    }
    // One static tell (+r,-r,-r in CP1) and one fired particle both
    // independently encode the centre and radius of each arrow group.
    // The pair is emitted before the combat-log cast and destroyed together
    // when it lands, even when no hero was hit.
    private void graspRing(int id,Particle p) {
        if (!rules.enabled(GORGON) || p.origin==null || p.rx<=0 || p.rx>2000 ||
                p.ry!=-p.rx || p.rz!=-p.rx || p.graspDelay<.7f || p.graspDelay>1.4f ||
                !good(p.caster)) return;
        Cast c=castIndex.closest(GORGON,p.caster,0,150);
        if (c==null || c.slot()<0 || !"medusa".equals(game.heroName(c.slot())) ||
                Math.abs(c.time()-p.created)>100) return;
        int launch=-1;
        for (var e:particles.entrySet()) {
            Particle q=e.getValue();
            if (q.used || !GORGON.equals(q.name) || p.caster!=q.caster ||
                    q.binding!=q.caster || p.created!=q.created || !p.origin.near(q.end) ||
                    Math.abs(p.graspDelay-q.graspDelay)>.001 || Math.abs(p.rx-q.graspRadius)>.01) continue;
            if (launch!=-1) {journal.note("gorgonAmbiguousTell");return;}
            launch=e.getKey();
        }
        if (launch==-1) return;
        int from=Math.max(c.time(),p.created);
        Area z=new Area(c,0,0,from,0,p.origin,
            BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.WARNING|BattleRules.SPECIAL);
        z.radius=Math.round(p.rx);z.measured=p.rx;
        z.expected=radius(c)+50*Math.round((p.graspDelay-.8f)/.25f);
        z.radiusAt=from;
        p.used=true;
        particles.get(launch).used=true;
        graspRings.put(id,new GraspRing(z,launch,from+millis(p.graspDelay)));
    }
    private void graspLand(int id) throws IOException {
        GraspRing ring=graspRings.remove(id);
        if (ring==null) return;
        if (!endedParticles.contains(ring.launch) || Math.abs(input.now-ring.expected)>120) {
            journal.note("gorgonUnconfirmedLand");return;
        }
        Area z=ring.area;
        z.activated=input.now;
        z.finish(input.now+420); // a brief landing cue, not the root's lifetime
    }

    private static final String METEOR="invoker_chaos_meteor";
    private record MeteorDrop(int id,int caster,int from,Point point,int radius) {}
    private final List<MeteorDrop> meteorDrops=new ArrayList<>();
    private boolean invokerMeteor(int source) {
        int j=input.slot(source);
        return j>=0 && "invoker".equals(game.heroName(j)) && rules.enabled(METEOR);
    }
    private int meteorRadius(int source) {
        // Valve 7.42 ability specials. CP1 contains the destination, not
        // its size. Sample AoE bonuses when the falling particle begins.
        int talent=castIndex.talents.getOrDefault(source,Set.of())
            .contains("special_bonus_unique_invoker_chaos_meteor_size")?25:0;
        return 275+talent+areaBonus(source);
    }
    private static final String CALL_DOWN="gyrocopter_call_down", CALL_DOWN_MARKER="gyro_calldown_marker",
        CALL_DOWN_THINKER="modifier_gyrocopter_call_down_thinker";
    private static final String FROGSTOMP="largo_frogstomp", FROG_THROW=FROGSTOMP+"_projectile",
        LICK="largo_catchy_lick", LICK_SELF=LICK+"_self", SONG_RING="largo_amphibian_rhapsody_aoe";
    private static boolean lickParticle(String k) {
        return LICK.equals(k)||LICK_SELF.equals(k)||(LICK+"_rubick").equals(k);
    }
    private final Map<Integer,Point> frogSounds=new HashMap<>();
    private final Map<String,Integer> frogHits=new HashMap<>();
    private final List<Tongue> tongues=new ArrayList<>();

    // The tongue is a cosmetic particle. Its CP2 speed is independent of
    // the target's knockback, which can already be active at cast time.
    private final class Tongue {
        final Cast cast;
        final int target,serial,speed,maskAtStart,runeType;
        final Point origin,tip;
        final boolean rune;
        final List<Integer> track=new ArrayList<>();
        int released;
        Tongue(Cast c,Particle p,int serial) {
            cast=c;target=p.victim;this.serial=serial;speed=Math.round(p.speed);
            origin=p.origin;tip=p.end;
            Entity e=input.entity(target);
            rune=e!=null && "CDOTA_Item_Rune".equals(name(e));
            runeType=rune?integer(n(e,"m_iRuneType"),-1):-1;
            maskAtStart=input.mask(e);
        }
        void sample(Entity e,Point pt) throws IOException {
            int t=Math.max(input.now,cast.time()),vis=input.mask(e),n=track.size();
            if (serial!=0 && released==0 && tablesIn.endedMods.contains(serial)) released=t;
            if (n>0 && track.get(n-3)==x(pt) && track.get(n-2)==y(pt) && track.get(n-1)==vis) return;
            journal.point();
            track.addAll(List.of(t,x(pt),y(pt),vis));
        }
        void finish(int end) throws IOException {
            if (end<=cast.time()) return;
            trimAfter(track,4,end-1);
            Object[] row=a(cast.time(),end,cast.id(),target,x(origin),y(origin),0,speed,maskAtStart,
                BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL,cast.time(),track,List.of(),
                BattleRules.BAND,cast.time(),serial,x(tip),y(tip),cast.time(),-1,0,0,cast.time(),released,-1);
            if (rune) {row=Arrays.copyOf(row,27);row[25]=journal.key("dota_item_rune");row[26]=runeType;}
            journal.add(journal.regions,row);
        }
    }

    private void largoCast(Cast c) throws IOException {
        if (LICK.equals(c.key())) {
            for (Particle p:particles.values()) {
                if (p.age!=0 || p.used || !lickParticle(p.name) ||
                    p.caster!=c.source() || p.binding!=c.source() || !good(p.victim) ||
                    p.origin==null || p.end==null || !(p.speed>=100 && p.speed<=10000)) continue;
                if (c.target()!=p.victim) continue;
                int serial=0;
                for (Modifier m:tablesIn.pendingMods) if (m.parent()==p.victim && m.caster()==c.source() && m.ability()==c.ability() &&
                        "modifier_largo_catchy_lick_knockback".equals(m.name())) serial=m.serial();
                tongues.add(new Tongue(c,p,serial));
                p.used=true;
                return;
            }
            return;
        }
        // A button log may have no successful beat. CP3 identifies which
        // song actually rang, including two different CP3s on one beat.
        int song=switch(c.key()) {
            case "largo_song_fight_song" -> 0;
            case "largo_song_good_vibrations" -> 1;
            case "largo_song_double_time" -> 3;
            default -> -1;
        };
        if (song<0 || c.origin()==null) return;
        for (Particle p:particles.values()) if (p.age==0 && !p.used && SONG_RING.equals(p.name) &&
                p.caster==c.source() && p.owner==c.source() && p.song==song && p.width>0 && p.width<4000) {
            int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL;
            journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),x(c.origin()),y(c.origin()),Math.round(p.width),0,
                c.mask()&input.mask(input.entity(c.source())),proof,c.time(),List.of(),List.of(),BattleRules.RING,c.time(),0);
            p.used=true;
            return;
        }
    }

    private void largoPacket() throws IOException {
        // The sound is emitted once by the ground thinker even on empty
        // ground. A matching damage log refines its clock by up to one tick.
        for (var e:frogSounds.entrySet()) {
            Area z=active.get(e.getKey());
            if (z==null || !FROGSTOMP.equals(z.cast.key()) || z.cast.slot()<0 || z.center==null ||
                    !z.center.near(e.getValue()) || z.radius<=0) continue;
            int at=frogHits.getOrDefault(game.heroName(z.cast.slot()),input.now);
            if (Math.abs(at-input.now)>70) at=input.now;
            if (at<z.from || !z.waves.isEmpty() && at<=z.waves.get(z.waves.size()-4)) continue;
            journal.point();
            if (z.waves.isEmpty()) z.activated=at;
            z.evidence|=BattleRules.WAVE;
            z.waves.addAll(List.of(at,x(z.center),y(z.center),z.radius));
        }
        frogHits.clear();frogSounds.clear();
        for (var it=tongues.iterator();it.hasNext();) {
            Tongue tongue=it.next();
            Entity target=input.entity(tongue.target);
            Point pt=position(target);
            if (pt==null || tablesIn.deleted.contains(tongue.target) || !target.isActive() ||
                    !tongue.rune && (input.now-tongue.cast.time()>=1500 || integer(n(target,"m_lifeState"),0)!=0)) {
                tongue.finish(Math.max(input.now,tongue.cast.time()+1));
                it.remove();
            } else tongue.sample(target,pt);
        }
    }

    private static final int CALL_DOWN_IMPACT_SOUND=(int)4144497953L;
    private record CallDownMarker(int source,int time,Point center,int radius) {}
    private record CallDownSound(int tick,int index,Point center) {}
    private final List<CallDownMarker> callDownMarkers=new ArrayList<>();
    private final List<Modifier> callDownEnds=new ArrayList<>();
    private final List<CallDownSound> callDownSounds=new ArrayList<>();

    private void callDownSound(Context ctx,
            skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
        if (!rules.enabled(CALL_DOWN) || !m.hasSourceEntityIndex()) return;
        Point center=soundPoint(m);
        if (center!=null) callDownSounds.add(new CallDownSound(ctx.getTick(),m.getSourceEntityIndex(),center));
    }
    private static Point soundPoint(skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
        // SOS packed parameter vector: tag 0x5a7cce4d, vector type 10,
        // uint16 little-endian payload size 12, then three float32 coordinates.
        // Only decode this exact shape for recognised sound events.
        var params=m.getPackedParams().asReadOnlyByteBuffer().order(ByteOrder.LITTLE_ENDIAN);
        if (params.remaining()!=19 || params.getInt()!=0x5a7cce4d ||
                params.get()!=10 || params.getShort()!=12) return null;
        return world(params.getFloat(),params.getFloat());
    }
    private void callDownMarker(Particle p) {
        if (!rules.enabled(CALL_DOWN) || !good(p.caster) || p.origin==null ||
                !Float.isFinite(p.rx) || p.rx<300 || p.rx>1200 || p.rx!=-p.ry || p.rx!=-p.rz ||
                Math.round(p.rx)!=p.rx) return;
        callDownMarkers.add(new CallDownMarker(p.caster,input.now,p.origin,(int)p.rx));
        p.used=true;
    }
    private void resolveCallDown(int tick) throws IOException {
        if (callDownMarkers.isEmpty() && callDownEnds.isEmpty() && callDownSounds.isEmpty()) return;
        for (CallDownSound sound:callDownSounds) {
            if (sound.tick!=tick) continue;
            Modifier thinker=null;
            for (Modifier end:callDownEnds) {
                if ((end.parent()&0x3fff)!=sound.index) continue;
                if (thinker!=null) {thinker=null;break;}
                thinker=end;
            }
            if (thinker==null) continue;
            CallDownMarker chosen=null;
            for (CallDownMarker marker:callDownMarkers) {
                // A match must share the source, space and warning-to-impact
                // delay. The delay bounds reject stale markers, never supply
                // the impact itself.
                if (marker.source!=thinker.caster() || Math.abs(input.now-marker.time-2000)>150 ||
                        !marker.center.near(sound.center)) continue;
                if (chosen!=null) {chosen=null;break;}
                chosen=marker;
            }
            if (chosen==null) {journal.note("callDownNoMarker");continue;}
            Cast cast=null;
            for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
                Cast c=it.next();
                if (input.now-c.time()>4500) break;
                if (!CALL_DOWN.equals(c.key()) || c.source()!=chosen.source ||
                        good(c.ability()) && c.ability()!=thinker.ability()) continue;
                int dt=chosen.time-c.time(), ordinal=Math.round(dt/1000f);
                if (ordinal<0 || ordinal>2 || Math.abs(dt-ordinal*1000)>150) continue;
                if (cast!=null) {cast=null;break;}
                cast=c;
            }
            callDownMarkers.remove(chosen);
            if (cast==null) {journal.note("callDownNoCast");continue;}
            int start=Math.max(cast.time(),chosen.time), impact=input.now;
            int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|BattleRules.WARNING;
            journal.add(journal.regions,start,impact+480,cast.id(),thinker.parent(),chosen.center.x(),chosen.center.y(),chosen.radius,0,0,
                proof,impact,List.of(),List.of(),BattleRules.RING,start,thinker.serial(),0,0,
                start,Math.round(chosen.center.distance(sound.center)*1000),chosen.radius,chosen.radius,
                chosen.time,impact,cast.clickError(chosen.center));
        }
        callDownMarkers.removeIf(m->input.now-m.time>2200);
        callDownEnds.clear();callDownSounds.clear();
    }
    private void emitHookLeg(Hook h,int from,int end,Point start,Point dest,int targetSlot,int targetHandle,
                             int width,boolean clipped) throws IOException {
        double dx=dest.x()-start.x(),dy=dest.y()-start.y(),dist=Math.hypot(dx,dy);
        float spd=h.speed>0?h.speed:1600f;
        float legDist=width>0&&!h.caught&&h.maxDist>0?h.maxDist:(float)dist;
        float velSpd=width==0&&end>from&&dist>0?(float)(dist/((end-from)/1000.0)):spd;
        float vx=dist>0?(float)(dx/dist*velSpd):0f,vy=dist>0?(float)(dy/dist*velSpd):0f;
        if (clipped) {
            journal.add(journal.flights,from,end,journal.key("pudge_meat_hook"),h.cast.slot(),targetSlot,2,h.cast.id(),
                h.cast.source(),targetHandle,h.id,start.x(),start.y(),vx,vy,0,0,legDist,spd,width,width,BattleRules.CLIPPED);
        } else {
            journal.add(journal.flights,from,end,journal.key("pudge_meat_hook"),h.cast.slot(),targetSlot,2,h.cast.id(),
                h.cast.source(),targetHandle,h.id,start.x(),start.y(),vx,vy,0,0,legDist,spd,width,width);
        }
    }
    // Meat Hook emits one pudge_meathook particle per cast with exact CP2
    // (speed, maxDist, latchWidth), switching CP1 to the caught entity (CP5=1)
    // or back to the caster on miss, and destroying on return completion.
    private void updateHooks(int tick) throws IOException {
        for (var it=hooks.values().iterator();it.hasNext();) {
            Hook h=it.next();
            if (h.seenTick<0) h.seenTick=tick;
            if (h.cast==null) {
                for (Iterator<Cast> ci=castIndex.recent.descendingIterator();ci.hasNext();) {
                    Cast c=ci.next();
                    if (tick-c.tick()>2) break;
                    if ("pudge_meat_hook".equals(c.key()) && c.source()==h.caster && !usedHookCasts.contains(c.id())) {
                        h.cast=c;usedHookCasts.add(c.id());
                        h.startTime=Math.max(c.time(),input.now);
                        if (h.origin==null) h.origin=c.origin();
                        break;
                    }
                }
                if (h.cast==null) {
                    if (h.ended || tick-h.seenTick>3) it.remove();
                    continue;
                }
            }
            if (h.origin==null || h.maxEnd==null) {
                if (h.ended || tick-h.seenTick>120) it.remove();
                continue;
            }
            if (h.turned && !h.outEmitted) {
                h.outEmitted=true;
                h.turnTime=Math.max(h.startTime,input.now);
                Entity vent=h.caught?input.entity(h.victim):null;
                int vSlot=h.caught?input.slot(h.victim):-1;
                if (h.caught) {
                    if (h.catchPoint==null) h.catchPoint=position(vent);
                    if (h.catchPoint==null) {
                        double dx=h.maxEnd.x()-h.origin.x(),dy=h.maxEnd.y()-h.origin.y(),len=Math.hypot(dx,dy);
                        double tr=Math.min(h.maxDist>0?h.maxDist:len,(h.speed>0?h.speed:1600f)*(h.turnTime-h.startTime)/1000.0);
                        h.catchPoint=len>0?new Point((float)(h.origin.x()+dx/len*tr),(float)(h.origin.y()+dy/len*tr)):h.origin;
                    }
                } else {
                    h.catchPoint=h.maxEnd;
                }
                int w=h.width>0?Math.round(h.width):100;
                boolean instant=h.ended && input.now<=h.turnTime;
                emitHookLeg(h,h.startTime,h.turnTime,h.origin,h.maxEnd,
                    instant&&h.caught?vSlot:-1,instant&&h.caught?h.victim:0,w,false);
                if (h.caught && h.catchPoint!=null) {
                    int vis=vent!=null?input.mask(vent):input.mask(input.entity(h.caster));
                    int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL;
                    String tag=null;
                    if (vSlot<0 && vent!=null) {
                        if ("CDOTA_Item_Rune".equals(name(vent))) tag="dota_item_rune";
                        else {
                            String u=game.unitName(vent);
                            if (u!=null && u.matches("[a-z0-9_]{1,96}")) tag=u;
                        }
                    }
                    if (tag!=null) {
                        journal.add(journal.regions,h.turnTime,h.turnTime,h.cast.id(),h.victim,h.catchPoint.x(),h.catchPoint.y(),
                            0,0,vis,proof,h.turnTime,List.of(),List.of(),0,h.turnTime,0,0,0,h.turnTime,
                            -1,0,0,input.now,input.now,-1,journal.key(tag));
                    } else {
                        journal.add(journal.regions,h.turnTime,h.turnTime,h.cast.id(),h.victim,h.catchPoint.x(),h.catchPoint.y(),
                            0,0,vis,proof,h.turnTime,List.of(),List.of(),0,h.turnTime,0,0,0,h.turnTime,
                            -1,0,0,input.now,input.now,-1);
                    }
                    Modifier hookMod=null;
                    for (Modifier m:tablesIn.pendingMods) {
                        if ("modifier_pudge_meat_hook".equals(m.name()) && m.parent()==h.victim
                                && m.caster()==h.caster && m.ability()==h.cast.ability() && !tablesIn.endedMods.contains(m.serial())) {
                            hookMod=m;break;
                        }
                    }
                    if (hookMod!=null) {
                        if (h.cast.slot()>=0 && h.victim!=h.cast.source() && vSlot!=h.cast.slot())
                            draining.put(hookMod.serial(),new DrainLeg(h.cast,h.victim,vSlot,0,hookMod.serial(),h.turnTime,tick));
                        if (vSlot>=0) forced.put(hookMod.serial(),new Motion(h.cast,vSlot,h.turnTime,h.catchPoint,vis,null));
                    }
                }
            }
            if (h.dropped && !h.dropEmitted && h.outEmitted && !h.ended && input.now>h.turnTime) {
                h.dropEmitted=true;
                Point anchor=h.returnAnchor!=null?h.returnAnchor:h.origin;
                double dx=anchor.x()-h.catchPoint.x(),dy=anchor.y()-h.catchPoint.y(),len=Math.hypot(dx,dy);
                double tr=Math.min(len,(h.speed>0?h.speed:1600f)*(input.now-h.turnTime)/1000.0);
                Point mid=len>0?new Point((float)(h.catchPoint.x()+dx/len*tr),(float)(h.catchPoint.y()+dy/len*tr)):h.catchPoint;
                emitHookLeg(h,h.turnTime,input.now,h.catchPoint,mid,input.slot(h.victim),h.victim,0,false);
                h.turnTime=input.now;
                h.catchPoint=mid;
                h.caught=false;
                h.victim=0;
            }
            if (h.ended) {
                int endTime=Math.max(h.outEmitted?h.turnTime:h.startTime,input.now);
                if (!h.outEmitted) {
                    int w=h.width>0?Math.round(h.width):100;
                    emitHookLeg(h,h.startTime,endTime,h.origin,h.maxEnd,-1,0,w,false);
                } else if (endTime>h.turnTime) {
                    Point retTo=h.returnAnchor!=null?h.returnAnchor
                        :(h.caught?h.origin:(position(input.entity(h.caster))!=null?position(input.entity(h.caster)):h.origin));
                    int tSlot=h.caught?input.slot(h.victim):-1,tHandle=h.caught?h.victim:0;
                    emitHookLeg(h,h.turnTime,endTime,h.catchPoint,retTo,tSlot,tHandle,0,false);
                }
                it.remove();
            } else if (input.now-h.startTime>6000) {
                it.remove();
            }
        }
    }
    private static final String KEZ_ECHO="kez_echo_slash", KEZ_DANCE="kez_raptor_dance",
        KEZ_PARRY="kez_shodo_sai", KEZ_VEIL="kez_ravens_veil", KEZ_CLAW="kez_grappling_claw",
        KEZ_BLADE="kez_kazurai_katana", KEZ_RUSH="kez_falcon_rush", KEZ_PULL="modifier_kez_grappling_claw_movement";
    private static final String KEZ_STRIKE="kez_katana_echo_strike", KEZ_WAVE="kez_hungering_blades",
        KEZ_GUARD="kez_parry", KEZ_SMOKE="kez_sai_ultimate_wave", KEZ_HOOK="kez_kunai";
    private final Map<Integer,Point> kezTrees=new HashMap<>();
    private final Map<Integer,Object[]> kezHooks=new HashMap<>();
    private int kezSlot=-1,kezEchoTime=-1,kezDanceTime=-1,kezAttack,kezPreviousMs,kezPullStart=-1,kezPullEnd=-1;
    private Object[] kezRush,kezDash;

    private boolean kezModifier(Modifier m,int tick) throws IOException {
        int target=input.slot(m.parent());
        if (target<0 || m.isAura() || input.slot(m.caster())!=kezSlot) return false;
        String skill=switch (m.name()) {
            case "modifier_kez_falcon_rush" -> KEZ_RUSH;
            case KEZ_PULL -> KEZ_CLAW;
            case "modifier_kez_raptor_dance_immune" -> KEZ_DANCE;
            case "modifier_kez_katana_shard_debuff" -> KEZ_BLADE;
            case "modifier_kez_shodo_sai_parry" -> KEZ_PARRY;
            case "modifier_kez_ravens_veil_buff","modifier_kez_ravens_veil_blind" -> KEZ_VEIL;
            case "modifier_kez_switch_weapons_flutter_sai","modifier_kez_switch_weapons_flutter_katana" -> "kez_switch_weapons";
            case "modifier_bashed","modifier_stunned","modifier_kez_shodo_sai_mark" -> input.spell(input.entity(m.ability()));
            default -> null;
        };
        if (skill==null || !skill.startsWith("kez_") || !rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return false;
        timedLink(m,target,kezSlot,skill,tick);
        if (KEZ_RUSH.equals(skill) && target==kezSlot) kezRush=heroEffects.get(m.serial());
        return true;
    }

    // A dash needs a real target order, the live buff, and movement at the
    // rush speed towards that entity. The repeated projectile is independent.
    private void kezMotion() throws IOException {
        Entity actor=game.hero(kezSlot),target=input.entity(kezAttack);
        Point a=actors.previous[kezSlot],b=position(actor),goal=position(target);
        int from=kezPreviousMs,dt=input.now-from;
        kezPreviousMs=input.now;
        if (dt==0) return;
        if (kezRush==null || (int)kezRush[9]>=0 || from<(int)kezRush[0] || a==null || b==null ||
                goal==null || dt<25 || dt>110 || integer(n(target,"m_iHealth"),0)<=0 ||
                integer(n(target,"m_iTeamNum"),0)==integer(n(actor,"m_iTeamNum"),-1)) {
            kezDash=null;
            return;
        }
        Cast c=castIndex.byAbility.get((int)kezRush[11]);
        float distance=a.distance(b);
        if (c==null || !KEZ_RUSH.equals(c.key()) || from<c.time() || distance<dt*.62f || distance>dt*1.1f ||
                a.distance(goal)-b.distance(goal)<.5f*distance) {
            kezDash=null;
            return;
        }
        int vis=input.mask(actor)&input.mask(target);
        if (kezDash!=null && (int)kezDash[1]==from && (int)kezDash[2]==c.id() && (int)kezDash[10]==kezAttack) {
            kezDash[1]=input.now;kezDash[6]=b.ix();kezDash[7]=b.iy();kezDash[8]=(int)kezDash[8]&vis;
        } else {
            kezDash=a(from,input.now,c.id(),kezSlot,a.ix(),a.iy(),b.ix(),b.iy(),vis,input.slot(kezAttack),kezAttack);
            journal.add(journal.moves,kezDash);
        }
    }

    // CP1 is attached to the actual unit. For tree casts the projectile has
    // no target handle, so require its target_loc to agree with that CP.
    private void kezHook(int id,Particle p) throws IOException {
        Object[] row=kezHooks.get(id);
        if (row==null && p.age==0 && p.origin!=null && p.end!=null && p.binding==p.caster && p.speed>0 && p.speed<8000) {
            Cast c=castIndex.closest(KEZ_CLAW,p.caster,0,100);
            if (c==null || c.slot()!=kezSlot || c.tick()!=input.packetTick) return;
            boolean unit=good(p.victim);
            if (unit) {
                if (good(c.target()) && c.target()!=p.victim || launchData.launches.stream().noneMatch(l->
                        l.source()==c.source() && l.ability()==c.ability() && l.target()==p.victim && l.speed()==p.speed)) return;
            } else if (!p.end.near(kezTrees.get(c.ability()))) return;
            int vis=input.mask(input.entity(c.source()))&(unit?input.mask(input.entity(p.victim)):15);
            row=a(c.time(),c.time(),c.id(),unit?p.victim:0,p.origin.x(),p.origin.y(),0,0,vis,
                BattleRules.SPECIAL|BattleRules.PARTICLE|BattleRules.VECTOR,c.time(),new ArrayList<Integer>(),List.of(),
                BattleRules.BAND,input.now,0,p.end.x(),p.end.y(),c.time(),0,p.speed);
            journal.add(journal.regions,row);
            kezHooks.put(id,row);
        }
        if (row==null) return;
        row[1]=Math.max((int)row[0],input.now);
        if (good((int)row[3]) && p.end!=null && p.dirty) {
            @SuppressWarnings("unchecked") List<Integer> samples=(List<Integer>)row[11];
            journal.point();
            samples.add((int)row[1]);samples.add(p.end.ix());samples.add(p.end.iy());samples.add(input.mask(input.entity((int)row[3])));
        }
    }

    private void kezParticle(Particle p) throws IOException {
        if (p.origin==null || input.slot(p.caster)!=kezSlot) return;
        String skill=switch(p.name) {
            case KEZ_STRIKE -> KEZ_ECHO;
            case KEZ_WAVE -> KEZ_DANCE;
            case KEZ_GUARD -> KEZ_PARRY;
            case KEZ_SMOKE -> KEZ_VEIL;
            default -> null;
        };
        if (skill==null || !rules.enabled(skill)) return;
        boolean echo=KEZ_ECHO.equals(skill),dance=KEZ_DANCE.equals(skill),guard=KEZ_PARRY.equals(skill);
        Cast c=castIndex.closest(skill,p.caster,0,echo?4000:dance?2000:100);
        if (c==null || c.slot()!=kezSlot || (guard||KEZ_VEIL.equals(skill)) && c.tick()!=input.packetTick) return;
        int at=echo?kezEchoTime:dance?kezDanceTime:c.time();
        if (at<0 || Math.abs(at-input.now)>100) at=input.now;
        at=Math.max(c.time(),at);
        int shape=echo?BattleRules.BAND:guard?BattleRules.CONE:0;
        int size=Math.round(p.width);
        Point axis=guard?p.axis:echo?p.end:null;
        // Echo CP1 includes the end cap. Keep the recorded axis and CP2
        // half-width, even on the extra talent strike or an empty swing.
        if (echo && (axis==null || size<=0 || size>800 || p.origin.distance(axis)>3000) ||
            guard && (axis==null || size<=0 || size>1000 || p.binding!=c.source()) ||
            dance && (size<=0 || size!=radius(c)) ||
            KEZ_VEIL.equals(skill) && (!(p.speed>0 && p.speed<5000) || size<=0 || size>5000)) return;
        int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.INSTANT|BattleRules.SIZE|
            (axis==null?0:BattleRules.VECTOR);
        journal.add(journal.regions,at,at,c.id(),c.source(),p.origin.x(),p.origin.y(),size,0,input.mask(input.entity(c.source())),proof,at,
            List.of(),List.of(),shape,input.now,0,x(axis),y(axis),at,0,p.speed);
    }

    private static final String TIMBER="shredder_timber_chain", WHIRL="shredder_whirling_death", CHAKRAM="shredder_chakram";
    private static final String CHAIN_PARTICLE="shredder_timberchain";
    private int modifierTime(int actor,int tick,String mod,String action,int fallback) {
        // Keep the combat clock when the pull and a cast are delivered
        // in the same entity packet but happened on distinct game ticks.
        for (int i=game.events().size()-1;i>=0;i--) {
            Object[] e=(Object[])game.events().get(i);
            if ((int)e[0]!=tick) break;
            if (action.equals(e[2]) && mod.equals(e[5]) && Objects.equals(game.heroName(actor),e[4])) {
                int t=millis(((Number)e[1]).doubleValue()-game.startTime());
                if (Math.abs(t-input.now)<=70) return t;
            }
        }
        return fallback;
    }
    private void timberChain(int id,Particle p,int tick) throws IOException {
        if (p.origin==null || p.binding!=p.caster || p.axis==null || !(p.speed>0&&p.speed<8000)) return;
        Cast c=castIndex.closest(TIMBER,p.caster,0,1200);
        if (c==null || c.slot()<0 || Math.abs(p.created-c.time())>120 || flashes.contains(c.id())) return;
        // CP1 initially gives the ray. It later binds back to the caster
        // on a miss, or snaps to the actual contact tree. Only the paired
        // tree particle and motion controller prove an anchored pull.
        boolean missed=p.victim==c.source();
        Modifier pull=null;
        int turn=input.now;
        if (!missed) {
            for (Modifier m:tablesIn.pendingMods) if (m.parent()==c.source() && m.caster()==c.source() && m.ability()==c.ability() &&
                    ("modifier_"+TIMBER).equals(m.name())) pull=m;
            // A point-blank pull can begin and end between network
            // snapshots. Both combat-log transitions and the paired
            // tree are still required when there is no modifier serial.
            turn=modifierTime(c.slot(),tick,"modifier_"+TIMBER,"modifier_add",pull==null?Integer.MIN_VALUE:input.now);
            if (turn==Integer.MIN_VALUE && !endedParticles.contains(id)) return;
        }
        float distance=p.axis.distance(p.origin);
        if (!(distance>0 && distance<8000)) return;
        boolean latched=!missed && turn!=Integer.MIN_VALUE;
        turn=Math.max(c.time(),latched?turn:input.now);
        float scale=p.speed/distance;
        journal.add(journal.flights,c.time(),turn,journal.key(TIMBER),c.slot(),-1,2,c.id(),c.source(),0,id,p.origin.x(),p.origin.y(),
            (p.axis.x()-p.origin.x())*scale,(p.axis.y()-p.origin.y())*scale,0,0,distance,0,0,0,BattleRules.PARTICLE,missed?1:0);
        flashes.add(c.id());p.used=true;
        if (!latched || actors.previous[c.slot()]==null || p.end==null) return;
        for (Particle tree:particles.values()) if (tree.age==0 && (TIMBER+"_tree").equals(tree.name) &&
                tree.caster==c.source() && p.end.near(tree.origin)) {
            actors.paths[c.slot()].speedHint=p.speed;
            Point from=c.tick()==tick?p.origin:actors.previous[c.slot()];
            actors.paths[c.slot()].at(turn,from,actors.previousHeroMask[c.slot()],false);
            forced.put(pull==null?~id:pull.serial(),new Motion(c,c.slot(),turn,from,input.mask(input.entity(c.source())),tree.origin));
            break;
        }
    }
    private void whirlingDeath(Particle p) throws IOException {
        if (p.origin==null || p.binding!=p.caster || p.victim!=p.caster || p.width<=0 || p.width>4000) return;
        Cast c=castIndex.closest(WHIRL,p.caster,0,100);
        if (c==null || c.slot()<0 || !flashes.add(c.id())) return;
        // Whirling Death resolves during the pull. CP0 is the point at
        // activation, before the hero advances again in the same packet.
        int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE;
        journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),p.origin.x(),p.origin.y(),p.width,0,input.mask(input.entity(c.source())),proof,
            c.time(),List.of(),List.of(),BattleRules.RING,c.time(),0,0,0,c.time(),-1,p.width,325+areaBonus(c),input.now,input.now,-1);
        p.used=true;
    }

    private record SnapPassenger(int serial, int handle, Cast cast, Object[] row) {}
    private final Map<Integer,SnapPassenger> snapPassengers=new HashMap<>(), snapArcs=new HashMap<>();
    private boolean snapModifier(Modifier m,int j,int tick) throws IOException {
        if (m.isAura()) return false;
        if ("modifier_snapfire_firesnap_cookie_pre_hop".equals(m.name())||"modifier_snapfire_firesnap_cookie_short_hop".equals(m.name())) {
            // Stop at the actual receive packet even when target motion
            // would make geometric tracking chase the jumping ally.
            if (!rules.enabled("snapfire_firesnap_cookie")) return false;
            for (var it=tracking.values().iterator();it.hasNext();) {
                Tracking tr=it.next();
                if (tr.launch.source()==m.caster()&&tr.launch.ability()==m.ability()&&tr.launch.target()==m.parent()
                        &&"hero_snapfire_cookie_projectile".equals(tr.launch.resource())&&position(input.entity(m.parent()))!=null) {
                    tr.nativeArrival(position(input.entity(m.parent())),input.mask(input.entity(m.parent())));
                    it.remove();
                }
            }
            return false;
        }
        boolean belly="modifier_snapfire_gobble_up_belly_has_unit".equals(m.name());
        boolean arc="modifier_snapfire_spit_creep_arcing_unit".equals(m.name());
        if (!belly&&!arc&&!(j<0&&"modifier_stunned".equals(m.name()))) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (c==null||c.slot()<0||c.source()!=m.caster()||!rules.enabled(c.key())) return false;
        if (belly&&c.tick()==tick&&SNAP_GOBBLE.equals(c.key())&&c.source()==m.parent()&&good(c.target())) {
            for (Modifier guest:tablesIn.pendingMods) if (guest.parent()==c.target()&&guest.caster()==c.source()&&guest.ability()==m.ability()&&
                    guest.name().equals("modifier_snapfire_gobble_up_creep")) {
                Object[] row=a(c.time(),j,journal.key(m.name()),c.slot(),m.aura(),m.serial(),m.parent(),m.caster(),journal.key(c.key()),-1,
                    m.duration()>0?m.duration():3000,m.ability(),input.mask(input.entity(m.parent())),c.id());
                journal.add(journal.links,row);
                snapPassengers.put(c.source(),new SnapPassenger(m.serial(),guest.parent(),c,row));
                return true;
            }
        }
        if (arc&&c.tick()==tick&&SNAP_SPIT.equals(c.key())) {
            SnapPassenger passenger=snapPassengers.get(c.source());
            if (passenger!=null&&passenger.handle==m.parent()) {
                passenger.row[9]=c.time();
                snapPassengers.remove(c.source());
            }
            snapArcs.put(m.serial(),new SnapPassenger(m.serial(),m.parent(),c,null));
            Point start=position(input.entity(m.parent()));
            if (j>=0&&start!=null)
                forced.put(m.serial(),new Motion(c,j,c.time(),start,input.mask(input.entity(m.parent())),null));
            return true;
        }
        if (j<0&&"modifier_stunned".equals(m.name())&&(SNAP_SPIT.equals(c.key())||"snapfire_firesnap_cookie".equals(c.key()))
                &&m.duration()>0&&input.now-c.time()<6000) {
            Object[] row=a(input.now,j,journal.key(m.name()),c.slot(),m.aura(),m.serial(),m.parent(),m.caster(),journal.key(c.key()),-1,m.duration(),
                m.ability(),input.mask(input.entity(m.parent())),c.id());
            journal.add(journal.links,row);heroEffects.put(m.serial(),row);
            return true;
        }
        return false;
    }
    private void updateSnap() {
        for (var it=snapPassengers.values().iterator();it.hasNext();) {
            SnapPassenger p=it.next();
            if (tablesIn.endedMods.contains(p.serial)||tablesIn.deleted.contains(p.handle)||integer(n(input.entity(p.cast.source()),"m_iHealth"),0)<=0
                    ||input.now>=p.cast.time()+(int)p.row[10]+100) {
                p.row[9]=Math.min(input.now,p.cast.time()+(int)p.row[10]);
                it.remove();
            }
        }
    }

    private static final String SNAP_KISSES="snapfire_mortimer_kisses", SNAP_GOBBLE="snapfire_gobble_up",
        SNAP_SPIT="snapfire_spit_creep", SNAP_BLOB="snapfire_lizard_blobs_arced",
        SNAP_LINGER="hero_snapfire_ultimate_linger", SNAP_LAND="hero_snapfire_cookie_landing";
    private static boolean snapSkill(String k) {
        return SNAP_KISSES.equals(k)||"snapfire_firesnap_cookie".equals(k)||SNAP_SPIT.equals(k);
    }
    private void snapImpact(Cast c,Point point,int radius) throws IOException {
        int flags=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.INSTANT;
        journal.add(journal.regions,input.now,input.now,c.id(),0,point.x(),point.y(),radius,0,0,flags,input.now,List.of(),List.of(),0,input.now,0);
    }
    private void snapParticle(int id,Particle p) throws IOException {
        if (p.origin==null||!good(p.caster)) return;
        if (SNAP_LAND.equals(p.name)) {
            Cast c=castIndex.closest("snapfire_firesnap_cookie",p.caster,0,2500);
            if (c!=null&&rules.enabled(c.key())&&p.rx>0&&p.rx<=1000&&p.rx==p.ry&&p.rx==p.rz) {
                snapImpact(c,p.origin,Math.round(p.rx));
                p.used=true;
            }
            return;
        }
        if (SNAP_BLOB.equals(p.name)) {
            if (p.shot!=null||p.end==null||p.origin.distance(p.end)<1||!(p.speed>0)) return;
            // The same resource is used by two spells. Kisses is attached
            // to Mortimer; a Shard blob starts at the recipient's hop.
            Cast c=null;
            if (p.binding==p.caster) c=castIndex.closest(SNAP_KISSES,p.caster,0,8000);
            else if (!good(p.binding)) for (Modifier m:tablesIn.pendingMods) {
                if (!"modifier_snapfire_firesnap_cookie_short_hop".equals(m.name())||m.caster()!=p.caster) continue;
                Cast hop=castIndex.byAbility.get(m.ability());
                if (hop!=null&&hop.source()==m.caster()&&hop.target()==m.parent()&&"snapfire_firesnap_cookie".equals(hop.key())
                        && input.now-hop.time()<2000&&(hop.flags()&4)!=0) c=hop;
            }
            if (c!=null&&rules.enabled(c.key())) {
                int radius=SNAP_KISSES.equals(c.key())?radius(c):BattleCatalog.radius(SNAP_KISSES,1)+areaBonus(c);
                p.shot=new Shot(c,Math.max(c.time(),input.now),p.origin,p.end,p.speed,radius);
            }
            return;
        }
        // A separate particle owns each pool. Its duration control point
        // is nominal only; the actual destruction packet closes the area.
        if (!(p.speed>0&&p.speed<=20)) return;
        Cast c=null;
        int radius=0;
        for (Shot shot:arrivals) if (snapSkill(shot.cast.key())&&shot.cast.source()==p.caster&&shot.aim.near(p.origin)) {
            if (c!=null&&c!=shot.cast) return;
            c=shot.cast;radius=shot.radius;
        }
        for (SnapPassenger arc:snapArcs.values()) {
            if (arc.cast.source()!=p.caster||!tablesIn.endedMods.contains(arc.serial)) continue;
            // Collision resolution can move the passenger by a few units in
            // the release packet. Use the actual pool, never the order point.
            Point landed=position(input.entity(arc.handle));
            if (landed==null||landed.distance(p.origin)>16) continue;
            if (c!=null) return;
            c=arc.cast;
            radius=BattleCatalog.radius(SNAP_KISSES,1)+areaBonus(c);

        }
        if (c==null) return;
        if (SNAP_SPIT.equals(c.key())) snapImpact(c,p.origin,radius(c));
        Area z=new Area(c,0,0,input.now,millis(p.speed),p.origin,BattleRules.PARTICLE|BattleRules.SPECIAL);
        z.radius=radius;
        particleAreas.put(id,z);
        p.used=true;
    }

    // Two linear dummy projectiles carry the barrel and the wider spray.
    // Only the visible barrel has both world endpoints (CP0/CP3) and CP1
    // speed. Pair it with the independent landing particle by cast number.
    private record Barrel(int id,Shot shot) {}
    private final Map<Integer,Barrel> barrels=new HashMap<>();
    private void brewParticle(int id,Particle p) throws IOException {
        boolean barrel=BARREL.equals(p.name);
        String key=barrel?CINDER:CLAP;
        if (!rules.enabled(key)||p.origin==null||!good(p.caster)||p.rx<=0||p.rx!=p.ry||p.rx!=p.rz) return;
        Cast c=castIndex.closest(key,p.caster,0,100);
        if (c==null||c.slot()<0||Math.abs(c.time()-input.now)>100) return;
        if (barrel) {
            if (p.axis==null||p.rx!=950||p.origin.distance(p.axis)<1) return;
            barrels.put(c.id(),new Barrel(id,new Shot(c,c.time(),p.origin,p.axis,p.rx,0)));
        } else {
            if (p.rx>4000||!flashes.add(c.id())) return;
            int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE;
            journal.add(journal.regions,c.time(),c.time(),c.id(),c.source(),p.origin.x(),p.origin.y(),p.rx,0,input.mask(input.entity(c.source())),proof,
                c.time(),List.of(),List.of(),BattleRules.RING,c.time(),0,0,0,c.time(),-1,p.rx,400+areaBonus(c),input.now,input.now,-1);
        }
        p.used=true;
    }

    private void particleStart(int id,Particle p) throws IOException {
        if ("kunkka_spell_torrent_splash".equals(p.name) && rules.enabled(TORRENT)) {torrentSplash(p);return;}
        if (CLAP.equals(p.name)||BARREL.equals(p.name)) {brewParticle(id,p);return;}
        if (TRAIL.equals(p.name) && rules.enabled(SURGE)) {surgePatch(id,p);return;}
        if ((FISSURE.equals(p.name)||SHOCK.equals(p.name)) && rules.enabled(p.name)) {shakerParticle(id,p);return;}
        if (p.shards!=null) return;
        if (WHIRL.equals(p.name) && rules.enabled(WHIRL)) {whirlingDeath(p);return;}
        if (((BLIND+"_aoe").equals(p.name) || INNER.equals(p.name)) && good(p.caster)) {
            boolean inner=INNER.equals(p.name);
            String skill=inner?INNER:BLIND;
            if (!rules.enabled(skill)) return;
            Point center=inner?p.origin:p.end;
            Cast c=castIndex.closest(skill,p.caster,0,100);
            if (c!=null && c.slot()>=0 && center!=null && p.width>=425 && p.width<=1500) {
                int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE;
                journal.add(journal.regions,c.time(),c.time(),c.id(),0,center.x(),center.y(),Math.round(p.width),0,c.mask(),proof,
                    c.time(),List.of(),List.of(),0,c.time(),id,0,0,c.time(),-1,p.width,radius(c),input.now,input.now,c.clickError(center));
                p.used=true;
            }
            return;
        }
        if (SNAP_BLOB.equals(p.name)||SNAP_LINGER.equals(p.name)||SNAP_LAND.equals(p.name)) {
            snapParticle(id,p);return;
        }
        if (SS_JAR.equals(p.name)) {shamanJar(id,p);return;}
        if (CALL_DOWN_MARKER.equals(p.name)) {callDownMarker(p);return;}
        if (GORGON_TELL.equals(p.name)) {graspRing(id,p);return;}
        if (GORGON.equals(p.name)) return;
        if (p.name.equals("invoker_chaos_meteor_fly") && invokerMeteor(p.caster)) {
            // Each particle provides one landing point. Its CP0 is in
            // the air and unrelated to the place the meteor will land.
            if (p.end!=null) {
                meteorDrops.add(new MeteorDrop(id,p.caster,input.now,p.end,meteorRadius(p.caster)));
                p.used=true;
            }
            return;
        }
        if (p.name.equals("monkey_king_spring") && springReleases.containsKey(p.caster) && rules.enabled("monkey_king_primal_spring")) {
            springLand(p);
            return;
        }
        if (p.name.equals("monkey_king_furarmy_ring") && rules.enabled("monkey_king_wukongs_command")) {
            // Wukong's exact boundary comes from the ring, and its
            // lifetime from the same actor's thinker. The player's order
            // can differ from the real centre, e.g. when cast from a tree.
            Area army=null;
            for (Area z:active.values()) {
                if (!"monkey_king_wukongs_command".equals(z.cast.key()) || z.cast.source()!=p.caster ||
                        (z.evidence&BattleRules.SPECIAL)==0 || z.center!=null || input.now-z.from>70) continue;
                if (army!=null) return;
                army=z;
            }
            if (army!=null && p.origin!=null) {
                int expected=radius(army.cast);
                if (rules.size(army.cast.key(),p.name,expected,p.rx,p.ry,p.rz)>0) {
                    army.center=p.origin;army.observed=army.radiusAt=input.now;
                    army.radius=army.expected=expected;army.measured=p.rx;
                    army.evidence|=BattleRules.PARTICLE|BattleRules.SIZE;
                    army.sample();
                    p.used=true;
                }
            }
            return;
        }
        if (p.name.equals("broodmother_scepter_sticky_snare_telegraph") ||
                p.name.equals("broodmother_scepter_sticky_snare")) {
            snare(id,p,p.name.endsWith("_telegraph"));
            return;
        }
        if (p.name.equals("hoodwink_bushwhack_projectile") && rules.enabled("hoodwink_bushwhack")) {
            if (p.shot==null && p.origin!=null && p.end!=null && p.origin.distance(p.end)>1 &&
                    good(p.caster) && p.speed==1200) {
                Cast c=castIndex.closest("hoodwink_bushwhack",p.caster,0,150);
                if (c!=null) p.shot=new Shot(c,Math.max(c.time(),input.now),p.origin,p.end,p.speed,radius(c));
            }
            return;
        }
        if (p.name.equals("grimstroke_phantom_ambient") && rules.enabled("grimstroke_ink_creature")) {
            if (!good(p.caster) || !good(p.owner) || p.owner!=p.binding || input.slot(p.owner)>=0) return;
            Cast c=castIndex.closest("grimstroke_ink_creature",p.caster,0,200);
            Entity phantom=input.entity(p.owner);
            if (c!=null && phantom!=null && !active.containsKey(p.owner)) {
                Area z=new Area(c,p.owner,0,Math.max(c.time(),input.now),0,position(phantom),
                    BattleRules.PARTICLE|BattleRules.ENTITY|BattleRules.SUMMON|BattleRules.SPECIAL);
                z.sample();
                active.put(p.owner,z);
                p.used=true;
            }
            return;
        }
        if (p.name.equals("puck_illusory_orb_tracking_projectile") && rules.enabled("puck_illusory_orb")) {
            if (p.curve==null && p.origin!=null && p.end!=null && good(p.caster)) {
                Cast c=castIndex.closest("puck_illusory_orb",p.caster,0,100);
                if (c!=null && c.origin()!=null && p.end.distance(c.origin())<128)
                    p.curve=new Curve(c,p.end);
            }
            if (p.curve!=null) p.curve.trail.at(Math.max(input.now,p.curve.from),p.origin,0,false);
            return;
        }
        String instant=rules.flash(p.name);
        if (instant!=null) {
            flash(p,instant);
            return;
        }
        // CP0/1 are the ends of a 1200-unit Ice Wall. Swashbuckle uses
        // CP0/3, not the vector click or the unnormalised direction at CP1.
        if (p.name.equals("invoker_glacierwall_marker") || p.name.equals("invoker_glacierwall")) {
            glacier(p,p.name.endsWith("_marker"));
            return;
        }
        if (p.name.equals("invoker_ice_wall")) {
            measuredAxis(id,p,"invoker_ice_wall",p.end,105,1200);
            return;
        }
        if (p.name.equals("dark_seer_wall_of_replica")) {
            measuredAxis(id,p,"dark_seer_wall_of_replica",p.end,0,1300);
            return;
        }
        if (p.name.equals("pangolier_swashbuckler")) {
            measuredAxis(id,p,"pangolier_swashbuckle",p.axis,155,850);
            return;
        }
        if (p.name.equals("meteor_hammer_aoe") && p.origin!=null && rules.enabled("item_meteor_hammer")) {
            Cast c=castIndex.closest("item_meteor_hammer",p.caster,0,150);
            if (c!=null && good(c.ability()) && openChannels.containsKey(c.ability())
                    && openChannels.get(c.ability()).cast()==c && confirmedPoint(c,p.origin)) {
                int radius=rules.size(c.key(),p.name,radius(c),p.rx,p.ry,p.rz);
                if (radius>0) {
                    hammerWarnings.put(c.id(),new Warning(p.origin,radius,Math.max(input.now,c.time())));
                    p.used=true;
                }
            }
            return;
        }
        if (p.name.equals("sniper_shrapnel_launch") && p.end!=null && rules.enabled("sniper_shrapnel")) {
            Cast c=castIndex.closest("sniper_shrapnel",p.caster,0,150);
            // Queued casts can outlive their order. A launch whose CP0
            // actually binds to this caster and whose thinker was just
            // created still has a measured destination. Activation CP0
            // independently confirms it later, never backdating a radius.
            if (c!=null && good(p.caster) && (p.binding==c.source() || confirmedPoint(c,p.end))) {
                Area z=null;
                for (Area a:active.values()) if (a.cast==c && a.center==null && Math.abs(a.from-input.now)<=70) {
                    if (z!=null) {journal.note("ambiguousLaunch");return;}
                    z=a;
                }
                if (z==null) return;
                z.center=p.end;z.observed=Math.max(c.time(),input.now);
                z.evidence|=BattleRules.PARTICLE|BattleRules.LAUNCH;
                p.used=true;
            }
            return;
        }
        // Some auras attach to an entity without a separate CP0. Their
        // positions must not count as independent center measurements.
        boolean attached=p.origin==null && BattleRules.attached(p.name);
        if (attached) {
            Area parent=active.get(p.owner);
            if (parent==null || !rules.enabled(parent.cast.key()) || !rules.particle(p.name,parent.cast.key())) return;
            p.origin=parent.center;
        }
        if (p.origin==null) return;
        boolean wave=p.name.equals("abyssal_underlord_firestorm_wave") && rules.enabled("abyssal_underlord_firestorm");
        Area chosen=null;
        for (Area z:active.values()) {
            Cast c=z.cast;
            if (attached && z.parent!=p.owner) continue;
            if (p.name.equals("sniper_shrapnel") && (z.radius>0 || Math.abs(z.activated-input.now)>167)) continue;
            if (!rules.particle(p.name,c.key())) continue;
            if (p.caster!=c.source() && p.owner!=z.parent && p.binding!=z.parent) {
                // A few stationary effects carry no owner handle. Require
                // an unambiguous, co-located, newly created thinker of the
                // same ability. Never relax a conflicting explicit owner.
                if (good(p.caster) || good(p.binding) || good(p.owner)
                        || Math.abs(input.now-z.from)>100 || (z.evidence&BattleRules.ENTITY)==0) continue;
            }
            if (wave) {
                if (!c.key().equals("abyssal_underlord_firestorm")) continue;
                // CP0 is the actual center of this wave, even after the
                // followed creep dies or its last visible position changes.
                if (!good(c.target()) && z.center!=null && !z.center.near(p.origin)) continue;
            } else if (z.center!=null ? !z.center.near(p.origin) : !confirmedPoint(c,p.origin)) continue;
            if (chosen!=null) {
                if (p.name.equals("sniper_shrapnel") && rules.enabled(p.name)) {
                    // Several charges can overlap at exactly the same point.
                    // Match only a unique pending activation in the delay window.
                    boolean a=Math.abs(chosen.activated-input.now)<100 && chosen.radius==0;
                    boolean b=Math.abs(z.activated-input.now)<100 && z.radius==0;
                    if (a!=b) {if(b)chosen=z;continue;}
                }
                journal.note("ambiguousParticle");return;
            }
            chosen=z;
        }
        if (chosen==null) {
            // No thinker. Only a CP0 matching one of the actual actor's
            // candidate points can supply a center. Never trust CP1 alone.
            if (p.rx<=0 || !good(p.caster)) return;
            Cast candidate=null;
            for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
                Cast c=it.next();
                if (input.now-c.time()>3000 || c.source()!=p.caster || !rules.particle(p.name,c.key())
                        || !confirmedPoint(c,p.origin)) continue;
                int r=rules.size(c.key(),p.name,radius(c),p.rx,p.ry,p.rz);
                if (r==0) continue;
                if (candidate!=null) {journal.note("ambiguousPoint");return;}
                candidate=c;
            }
            if (candidate!=null) {
                // A late particle can miss the activation window while the
                // real thinker already occupies this point. Never draw both.
                for (Area z:active.values()) if (z.cast==candidate && z.center!=null &&
                        z.center.near(p.origin)) {journal.note("duplicatePoint");return;}
                chosen=new Area(candidate,0,0,candidate.time(),0,p.origin,BattleRules.PARTICLE);
                chosen.observed=Math.max(candidate.time(),input.now);
                particleAreas.put(id,chosen);
            }
        }
        if (chosen==null) return;
        Area z=chosen;
        if (!attached && z.residual<0 && z.center!=null && z.center.near(p.origin)
                && (z.evidence&BattleRules.ENTITY)!=0 &&
                    ((z.evidence&BattleRules.PARTICLE)==0 || (z.evidence&BattleRules.LAUNCH)!=0))
            z.residual=Math.round(z.center.distance(p.origin)*1000);
        if (z.center==null) {z.center=p.origin;z.observed=Math.max(input.now,z.from);}
        z.evidence|=BattleRules.PARTICLE;
        int expected=radius(z.cast);
        int r=rules.size(z.cast.key(),p.name,expected,p.rx,p.ry,p.rz);
        float measured=rules.candidate(z.cast.key(),p.name,p.rx,p.ry,p.rz);
        if (expected>0 && measured>0 && (z.measured==0 || r>0 && z.radius==0)
                && (!z.cast.key().equals("abyssal_underlord_firestorm") || wave)) {
            z.measured=measured;z.expected=expected;
        }
        if (r>0) {
            if (r!=z.cast.radius()) z.evidence|=BattleRules.SPECIAL;
            p.used=true;
            if (z.radius==0) z.radiusAt=Math.max(z.from,input.now);
            z.radius=r;
            if (WR_GALE.equals(z.cast.key())) galeAxis(z,p);
            z.evidence|=BattleRules.SIZE;
            if (rules.enabled(z.cast.key()) && BattleRules.impact(z.cast.key())
                    && input.now-z.from>100 && !p.name.endsWith("_pre")) z.evidence|=BattleRules.TERMINAL;
        }
        if (wave && r>0) {
            z.evidence|=BattleRules.WAVE|BattleRules.SPECIAL;
            if (!game.active()) trimAfter(z.waves,4,input.now);
            z.waves.add(input.now);z.waves.add(p.origin.ix());z.waves.add(p.origin.iy());z.waves.add(r);
        }
        if (p.name.equals("sniper_shrapnel") && rules.enabled(z.cast.key())) {
            z.activated=input.now;
            z.evidence|=BattleRules.SPECIAL;
        }
    }

    private final Map<Integer,Tracking> tracking=new LinkedHashMap<>();
    private final Map<Integer,Object[]> linear=new LinkedHashMap<>();

    @OnMessage(CDOTAUserMsg_TE_Projectile.class)
    public void projectile(CDOTAUserMsg_TE_Projectile m) {
        if (game.active() && kezSlot>=0 && input.slot(m.getSource())==kezSlot && m.hasTargetLoc() && !good(m.getTarget())
                && KEZ_CLAW.equals(input.spell(input.entity(m.getAbility()))) && rules.enabled(KEZ_CLAW))
            kezTrees.put(m.getAbility(),world(m.getTargetLoc().getX(),m.getTargetLoc().getY()));
        if (!game.active() || m.getMoveSpeed()<=0 || !good(m.getTarget()) || launchData.launches.size()>=4096) return;
        boolean ward=canonicalDeathWard(input.entity(m.getSource()));
        if (m.getIsAttack() && input.slot(m.getSource())<0 && !ward) return;
        launchData.launches.add(new Launch(m.getHandle(),m.getSource(),m.getTarget(),m.getAbility(),m.getMoveSpeed(),
            input.resource(m.getParticleSystemHandle()),ward?position(input.entity(m.getSource())):null,m.getIsAttack(),m.getDodgeable()));
    }
    @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
    public void projectileAt(CDOTAUserMsg_TE_ProjectileLoc m) {
        if (!game.active() || m.getMoveSpeed()<=0 || !m.hasSourceLoc() || !good(m.getTarget())
                || launchData.launches.size()>=4096) return;
        var s=m.getSourceLoc();
        launchData.launches.add(new Launch(m.getHandle(),m.getSource(),m.getTarget(),0,m.getMoveSpeed(),
            input.resource(m.getParticleSystemHandle()),world(s.getX(),s.getY()),m.getIsAttack(),m.getDodgeable()));
    }
    @OnMessage(CDOTAUserMsg_DodgeTrackingProjectiles.class)
    public void dodge(CDOTAUserMsg_DodgeTrackingProjectiles m) {
        if (game.active()) launchData.dodges.put(handle(input.index(m.getEntindex())),m.getAttacksOnly());
    }
    @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
    public void linear(CDOTAUserMsg_CreateLinearProjectile m) {
        if (!game.active() || !m.hasVelocity() || !m.hasOrigin() || launchData.starts.size()>=4096) return;
        var o=m.getOrigin();var v=m.getVelocity();var a=m.getAcceleration();
        Point start=world(o.getX(),o.getY());
        if (start==null || !(Math.hypot(v.getX(),v.getY())>0)) return;
        launchData.starts.add(new Linear(m.getHandle(),handle(input.index(m.getEntindex())),start,v.getX(),v.getY(),
            a.getX(),a.getY(),m.getDistance(),m.getMaxSpeed(),m.getFowRadius(),input.resource(m.getParticleIndex())));
    }
    @OnMessage(CDOTAUserMsg_DestroyLinearProjectile.class)
    public void destroy(CDOTAUserMsg_DestroyLinearProjectile m) {
        if (game.active()) launchData.stops.add(m.getHandle());
    }

    private static final String CHAKRAM_RETURN=CHAKRAM+"_return";
    private record ChakramReturn(int particle,int radius) {}
    private final Map<Integer,Integer> chakramTurns=new HashMap<>();
    // The return is an anonymous TE_ProjectileLoc even on automatic
    // recall. Require its CP0, CP6 target and CP2 speed, plus the original
    // disc's retiring thinker or linear projectile in the same packet.
    private void chakramReturn(int id,Particle p,int tick) throws IOException {
        p.used=true;
        if (!good(p.caster) || p.binding!=p.caster || p.origin==null ||
                !(p.rx>0 && p.rx<=4000 && p.rx==p.ry && p.rx==p.rz) || p.width<=0) return;
        Launch shot=null;
        for (Launch l:launchData.launches) if (l.target()==p.caster && !l.attack() && l.origin()!=null && l.source()==0 &&
                l.ability()==0 && l.speed()==p.width && p.origin.near(l.origin())) {
            if (shot!=null) return;
            shot=l;
        }
        if (shot==null || tracking.containsKey(shot.id()) || tracking.size()>4096) return;
        Cast c=null;
        for (Area a:active.values()) if (a.cast.source()==p.caster && CHAKRAM.equals(a.cast.key()) &&
                (tablesIn.endedMods.contains(a.serial) || tablesIn.deleted.contains(a.parent)) && p.origin.near(a.center)) {
            if (c!=null) return;
            c=a.cast;
        }
        for (int h:launchData.stops) {
            Object[] row=linear.get(h);
            if (row==null || (int)row[6]<0 || (int)row[7]!=p.caster) continue;
            Cast linked=castIndex.byAbility.get((int)journal.casts.get((int)row[6])[6]);
            if (linked==null || !CHAKRAM.equals(linked.key()) || (int)row[6]!=linked.id()) continue;
            if (c!=null && c!=linked) return;
            c=linked;
        }
        if (c==null || c.slot()<0 || chakramTurns.containsKey(c.id())) return;
        Cast recall=castIndex.closest("shredder_return_chakram",c.source(),0,100);
        int at=recall!=null && recall.tick()==tick?Math.min(input.now,recall.time()):input.now;
        at=Math.max(at,c.time());
        chakramTurns.put(c.id(),at);
        movementMarkers.add(shot);
        Launch bound=new Launch(shot.id(),c.source(),shot.target(),c.ability(),shot.speed(),CHAKRAM_RETURN,shot.origin(),false,false);
        Tracking track=new Tracking(bound,shot.origin(),c.slot(),c.slot(),c.id(),journal.key(CHAKRAM),0,at);
        track.saw=new ChakramReturn(id,Math.round(p.rx));
        if (endedParticles.contains(id)) track.finish(at,1);
        else tracking.put(shot.id(),track);
    }
    private final class Tracking {
        final Launch launch;
        final Point origin;
        final int from, actor, target, castId, visibility;
        int name;
        WardFlight ward;
        int splitRadius;
        ChakramReturn saw;
        Object[] emitted;
        final Path path=new Path(journal);
        int last,impact=-1;
        Point pos;
        Tracking(Launch m,Point p,int j,int k,int cast,int id,int vis) throws IOException {
            this(m,p,j,k,cast,id,vis,input.now);
        }
        Tracking(Launch m,Point p,int j,int k,int cast,int id,int vis,int at) throws IOException {
            launch=m;origin=pos=p;actor=j;target=k;castId=cast;name=id;
            visibility=vis;from=last=at;
            path.at(at,p,vis,false);
        }
        boolean update() throws IOException {
            Entity dest=input.entity(launch.target());
            Point end=position(dest);
            Boolean dodge=launchData.dodges.get(launch.target());
            boolean dodged=dodge!=null && launch.dodgeable() && (!dodge || launch.attack());
            int reason=0;
            if (saw!=null && endedParticles.contains(saw.particle)) {
                int at=Math.min(input.now,modifierTime(actor,game.previousTick(),"modifier_"+CHAKRAM+"_disarm","modifier_remove",input.now));
                if (end!=null) path.at(at,end,input.mask(dest),false);
                if (at>from) finish(at,1);
                return true;
            }
            if (impact>from) reason=4;
            else if (dodged) reason=2;
            else if (end==null || tablesIn.deleted.contains(launch.target()) || input.now-from>15000) reason=3;
            else {
                double length=pos.distance(end),step=(input.now-last)*launch.speed()/1000d;
                if (step>=length) {pos=end;if (saw==null) reason=1;}
                else if (length>0) pos=new Point((float)(pos.x()+(end.x()-pos.x())*step/length),
                    (float)(pos.y()+(end.y()-pos.y())*step/length));
                path.at(input.now,pos,input.mask(dest),false);
                last=input.now;
            }
            if (reason==0) return false;
            if (input.now>from) finish(reason==4?impact:input.now,reason);
            return true;
        }
        void finish(int end,int reason) throws IOException {
            if (saw!=null) emitted=a(from,end,name,actor,target,1,castId,launch.source(),launch.target(),
                launch.id(),origin.ix(),origin.iy(),launch.speed(),path.data,visibility,reason,launch.ability(),saw.particle,saw.radius);
            else if (splitRadius>0) emitted=a(from,end,name,actor,target,1,castId,launch.source(),launch.target(),
                launch.id(),origin.ix(),origin.iy(),launch.speed(),path.data,visibility,reason,launch.ability(),splitRadius);
            else if (ward!=null) emitted=a(from,end,name,actor,target,1,castId,launch.source(),launch.target(),
                launch.id(),origin.ix(),origin.iy(),launch.speed(),path.data,visibility,reason,launch.ability(),
                ward.ward,ward.prior);
            else emitted=a(from,end,name,actor,target,launch.attack()?0:1,castId,launch.source(),launch.target(),
                launch.id(),origin.ix(),origin.iy(),launch.speed(),path.data,visibility,reason,launch.ability());
            journal.add(journal.flights,emitted);
            if (reason==1&&vengeBolt(this)&&vsArrivals.size()<64) vsArrivals.addLast(this);
            if (reason==1 && target>=0 && actor>=0 && impetusShot(launch) &&
                    "enchantress".equals(game.heroName(actor)) && rules.enabled(HOP)) enchArrivals.addLast(this);
        }
        void nativeArrival(Point destination,int destinationMask) throws IOException {
            if (input.now<from) return;
            // Point-blank legs can be emitted and complete within one
            // packet. Keep the real hop without creating a visible frame.
            path.at(input.now,destination,destinationMask,false);
            if (emitted==null) finish(input.now,1);
            else {emitted[1]=input.now;emitted[15]=1;}
        }
    }

    private Cast matchResource(String res,int source,int window) {
        String known=rules.linear(res);
        Cast result=null;
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (input.now-c.time()>window || (good(source)&&source!=c.source())) continue;
            if (!c.key().equals(known) && !BattleRules.matches(res,c.key())) continue;
            if (result!=null && (result.source()!=c.source() || result.time()==c.time())) return null;
            if (result==null) result=c;
        }
        return result;
    }
    // Death Seeker emits a separate fan at the end of the missile. Its
    // secondary messages have positions, no ability. Require one ending
    // missile on this packet and a compatible endpoint on its exact ray.
    private Cast seekerAt(Point p) {
        Cast found=null;
        for (int id:launchData.stops) {
            Object[] row=linear.get(id);
            if (row==null || (int)row[6]<0) continue;
            Cast c=castIndex.byAbility.get((int)journal.casts.get((int)row[6])[6]);
            if (c==null || c.id()!=(int)row[6] || !"necrolyte_death_seeker".equals(c.key())) continue;
            double dx=p.x()-(float)row[10],dy=p.y()-(float)row[11];
            double vx=(float)row[12],vy=(float)row[13],speed=Math.hypot(vx,vy);
            if (Math.abs(vx*dy-vy*dx)>speed*2 ||
                    Math.abs((dx*vx+dy*vy)/speed-speed*(input.now-(int)row[0])/1000)>speed*.1) continue;
            if (found!=null) return null;
            found=c;
        }
        return found;
    }
    private Cast netCopy(Launch l,Entity source) {
        int owner=input.ownerSlot(source);
        if (owner<0 || input.slot(l.source())>=0 || good(l.ability())) return null;
        int hero=handle(game.hero(owner));
        for (Launch original:launchData.launches) if (original.source()==hero && original.target()==l.target() &&
                original.resource().equals(l.resource()) && good(original.ability())) {
            Cast c=castIndex.byAbility.get(original.ability());
            if (c!=null && c.source()==hero && "naga_siren_ensnare".equals(c.key()) && Math.abs(c.time()-input.now)<100) return c;
        }
        return null;
    }
    private static boolean anonymousEcho(Launch l) {
        return !l.attack() && l.origin()!=null && l.source()==0 && l.ability()==0 && l.speed()==2000 && l.resource().isEmpty();
    }
    private Cast falconEcho(Launch l) {
        // updateObjects has advanced newly created particles to age one.
        // Use the full coordinates, not the rounded map point. Two
        // launches at the same target can start less than a unit apart.
        Particle echo=null;
        for (Particle p:particles.values()) {
            if (p.age!=1 || !rules.binding(p.name,p.owner,p.binding) || !l.origin().equals(p.origin)) continue;
            if (echo!=null) return null;
            echo=p;
        }
        if (echo==null) return null;
        for (Launch other:launchData.launches)
            if (other!=l && anonymousEcho(other) && other.origin().equals(echo.origin)) return null;
        Cast found=null;
        for (Cast c:castIndex.recent) {
            if (c.source()!=echo.owner || !"kez_falcon_rush".equals(c.key()) || c.time()>input.now) continue;
            if (found!=null) return null;
            found=c;
        }
        return found;
    }
    // Charge and Tether identify both actors with modifiers. The status
    // called "charge_of_darkness_target" is on Spirit Breaker himself.
    // Only the vision modifier identifies the unit he actually pursues.
    private final Map<Integer,Area> trollAxes=new LinkedHashMap<>();
    private final Map<Integer,Connection> trollTrances=new LinkedHashMap<>();
    private final Map<Integer,Modifier> trollVision=new LinkedHashMap<>();
    private boolean endedUnit(int h) {
        return tablesIn.deleted.contains(h) || integer(n(input.entity(h),"m_iHealth"),0)<=0;
    }
    private final class DazzleProjection {
        final int actor,body,soul,bodySerial,soulSerial,ability,normal;
        final List<Integer> track=new ArrayList<>();
        final Map<Integer,Float> cooldowns=new HashMap<>();
        final Set<Integer> spent=new HashSet<>();
        int start,phase,phaseSerial,last,returnSpeed;
        void updateButtons() {
            spent.clear();
            for (int h:new int[]{body,soul}) for (String list:new String[]{"m_hItems.","m_vecAbilities."}) {
                Entity unit=input.entity(h);
                if(unit==null)continue;
                for (int i=0;i<(list.equals("m_hItems.")?18:32);i++) {
                    Entity button=game.reference(unit,list+SHORT[i]);
                    if(button==null)continue;
                    float cd=real(n(button,"m_fCooldown"),-1);
                    Float old=cooldowns.put(button.getHandle(),cd);
                    if(old!=null&&old>=0&&cd>old+.05f)spent.add(button.getHandle());
                }
            }
        }
        Point returnPoint;
        DazzleProjection(int actor,Modifier body,Modifier soul) {
            this.actor=actor;this.body=body.parent();this.soul=soul.parent();bodySerial=body.serial();soulSerial=soul.serial();
            ability=body.ability();normal=soul.duration();start=input.now;
        }
        void sample() throws IOException {
            Entity host=input.entity(body),spirit=input.entity(soul);
            Point a=position(host),b=position(spirit);
            if (phase==1&&a!=null&&returnPoint!=null) {
                // Native homing return has its own projectile, while the
                // hidden clone's position can stay at the takeoff point.
                double step=Math.max(0,input.now-last)*returnSpeed/1000d,dist=returnPoint.distance(a);
                double f=Math.min(1,step/Math.max(.01,dist));
                b=returnPoint=new Point((float)(returnPoint.x()+(a.x()-returnPoint.x())*f),
                    (float)(returnPoint.y()+(a.y()-returnPoint.y())*f));
                last=input.now;
            }
            if (a==null || b==null || x(a)<=0 || y(a)<=0 || x(b)<=0 || y(b)<=0) return;
            trimAfter(track,7,input.now-1);
            int len=track.size(),sm=phase==1?0:input.mask(spirit),bm=input.mask(host);
            if (len>=7&&track.get(len-6)==x(a)&&track.get(len-5)==y(a)&&track.get(len-4)==bm&&
                track.get(len-3)==x(b)&&track.get(len-2)==y(b)&&track.get(len-1)==sm) return;
            journal.point();
            Collections.addAll(track,input.now,x(a),y(a),bm,x(b),y(b),sm);
        }
        void finish(int end) throws IOException {
            trimAfter(track,7,end-1);
            if (end>start&&!track.isEmpty()) journal.add(dazzleProjection,track.get(0),end,actor,body,soul,phase,normal,new ArrayList<>(track));
            track.clear();
        }
    }
    private DazzleProjection dazzleSpirit(int h) {
        for (DazzleProjection z:dazzleLive.values()) if (z.soul==h) return z;
        return null;
    }
    private static long dazzlePair(int a,int b) {return ((long)a<<24)|b;}
    private void updateDazzle(int tick) throws IOException {
        for (var it=dazzleLive.values().iterator();it.hasNext();) {
            DazzleProjection z=it.next();
            if (endedUnit(z.body)||tablesIn.endedMods.contains(z.bodySerial)||z.phase!=0&&tablesIn.endedMods.contains(z.phaseSerial)) {
                z.finish(input.now);it.remove();continue;
            }
            Modifier shift=null,returning=null;
            Launch launch=null;
            if (z.phase==0) {
                for (Modifier m:tablesIn.pendingMods) {
                    if (DZ_SHIFT.equals(m.name())&&m.parent()==z.body&&m.caster()==z.soul&&
                            DZ_REALM.equals(input.spell(input.entity(m.ability())))) shift=m;
                    if (DZ_RETURN.equals(m.name())&&m.parent()==z.soul&&m.caster()==z.body&&m.ability()==z.ability) returning=m;
                }
                for (Launch l:launchData.launches) if (l.source()==z.soul&&l.target()==z.body&&l.ability()==z.ability&&
                        l.speed()>0&&"dazzle_nothl_voyage_soul_ride".equals(l.resource())) { launch=l;break; }
                if (shift!=null || returning!=null && launch!=null) {
                    z.finish(input.now);
                    z.phase=shift!=null?2:1;
                    z.phaseSerial=(shift!=null?shift:returning).serial();
                    z.start=input.now;
                    if (z.phase==1) {
                        z.returnSpeed=launch.speed();z.last=input.now;
                        z.returnPoint=launch.origin()!=null?launch.origin():position(input.entity(z.soul));
                    }
                } else if (tablesIn.endedMods.contains(z.soulSerial)||endedUnit(z.soul)) {
                    z.finish(input.now);it.remove();continue;
                }
            }
            z.sample();
            if(z.phase==0) z.updateButtons();
        }
        for (Modifier soul:tablesIn.pendingMods) if (DZ_SOUL.equals(soul.name())&&!tablesIn.endedMods.contains(soul.serial())&&
                rules.enabled(DZ_PROJECTION)&&soul.parent()!=soul.caster()&&soul.duration()>0&&
                DZ_PROJECTION.equals(input.spell(input.entity(soul.ability())))) {
            int actor=input.slot(soul.caster());
            Entity spirit=input.entity(soul.parent());
            if (actor<0||!"dazzle".equals(game.heroName(actor))||input.slot(soul.parent())>=0||
                    !"CDOTA_Unit_Hero_Dazzle".equals(name(spirit))||input.ownerSlot(spirit)!=actor||
                    endedUnit(soul.caster())||endedUnit(soul.parent())||dazzleLive.containsKey(soul.caster())) continue;
            for (Modifier body:tablesIn.pendingMods) if (DZ_BODY.equals(body.name())&&body.parent()==soul.caster()&&body.caster()==body.parent()&&
                    body.ability()==soul.ability()&&!tablesIn.endedMods.contains(body.serial())) {
                DazzleProjection z=new DazzleProjection(actor,body,soul);
                dazzleLive.put(z.body,z);z.sample();z.updateButtons();break;
            }
        }
        dazzleTouch.values().removeIf(at->input.now-at>3000);
        for (Launch l:launchData.launches) if (good(l.source())&&good(l.target())&&DZ_POISON.equals(input.spell(input.entity(l.ability()))))
            dazzleTouch.put(dazzlePair(l.source(),l.target()),input.now);
        for (Modifier m:tablesIn.pendingMods) if (DZ_HIT_MOD.equals(m.name())&&input.slot(m.parent())>=0&&rules.enabled(DZ_POISON)&&
                DZ_POISON.equals(input.spell(input.entity(m.ability()))) &&
                dazzleTouch.remove(dazzlePair(m.caster(),m.parent()))!=null) {
            DazzleProjection z=dazzleSpirit(m.caster());
            int actor=z==null?input.slot(m.caster()):z.actor,target=input.slot(m.parent());
            Point at=position(input.entity(m.parent()));
            if (actor>=0 && "dazzle".equals(game.heroName(actor)) && at!=null &&
                    !Objects.equals(game.team(actor),game.team(target)))
                journal.add(journal.hits,input.now,journal.key(DZ_POISON),actor,target,input.mask(input.entity(m.parent())),x(at),y(at),tick,m.parent(),
                    0,-1,-1,DZ_TOUCH,-1);
        }
    }
    private static final String CINDER="brewmaster_cinder_brew", CLAP="brewmaster_thunder_clap",
        BARREL="brewmaster_barrel_of_ale";
    private final List<Object[]> brewStates=new ArrayList<>();
    private final Map<Integer,Float> brewExpiry=new HashMap<>();
    private final Set<Integer> ignited=new HashSet<>();
    private static final String SIL_LAST="silencer_last_word", SIL_GLOBAL="silencer_global_silence",
        SIL_CURSE="silencer_curse_of_the_silent", SIL_AREA_TALENT="special_bonus_unique_silencer_4";
    private final List<Object[]> silencerStates=new ArrayList<>();
    private final Map<Integer,TrackedDebuff> trackedDebuffs=new LinkedHashMap<>();
    private final Map<Integer,Float> targetCreation=new HashMap<>();

    private static int silencerKind(String name) {
        if (name==null) return -1;
        return switch (name) {
            case "modifier_"+SIL_LAST -> 0;
            case "modifier_"+SIL_LAST+"_disarm" -> 1;
            case "modifier_"+SIL_GLOBAL -> 2;
            case "modifier_"+SIL_CURSE -> 3;
            default -> -1;
        };
    }
    private static final String GALE="venomancer_venomous_gale", PLAGUE="venomancer_noxious_plague",
        PLAGUE_WARD="venomancer_plague_ward", PLAGUE_UNIT="npc_dota_"+PLAGUE_WARD;
    private final List<Object[]> venomancerStates=new ArrayList<>();
    private static int venomKind(String name) {
        if (name==null) return -1;
        return switch (name) {
            case "modifier_"+PLAGUE+"_primary" -> 0;
            case "modifier_"+PLAGUE+"_contagious" -> 1;
            case "modifier_"+PLAGUE+"_secondary" -> 2;
            case "modifier_"+GALE -> 3;
            default -> -1;
        };
    }

    // A modifier on an unselected Meepo or another carrier needs a
    // separate position and vision stream. Never borrow a roster path.
    private final class TrackedDebuff {
        final Modifier m;
        final List<Object[]> rows;
        final int from,kind,target,actor,targetMask,sourceMask;
        final boolean copy;
        final List<Integer> track=new ArrayList<>();
        TrackedDebuff(List<Object[]> rows,Modifier m,int kind,int target,int actor,boolean copy,int start) {
            this.rows=rows;from=start;
            this.m=m;this.kind=kind;this.target=target;this.actor=actor;this.copy=copy;
            targetMask=input.mask(input.entity(m.parent()));sourceMask=input.mask(input.entity(m.caster()));
        }
        void sample() throws IOException {
            if (!copy) return;
            Entity unit=input.entity(m.parent());
            Point point=position(unit);
            int x=x(point),y=y(point),vis=input.mask(unit),n=track.size();
            if (point==null || n>0&&track.get(n-3)==x&&track.get(n-2)==y&&track.get(n-1)==vis) return;
            journal.point();
            track.add(n==0?from:input.now);track.add(x);track.add(y);track.add(vis);
        }
        void close(int end) throws IOException {
            trimAfter(track,4,end-1);
            if (end<=from||copy&&track.isEmpty()) return;
            Object[] row=a(from,end,kind,target,actor,m.parent(),m.serial(),m.duration(),targetMask,sourceMask,copy?1:0,track);
            if (rows==venomancerStates) {
                row=Arrays.copyOf(row,13);
                row[12]=m.ability();
            }
            journal.add(rows,row);
        }
    }
    // Noxious Plague can transfer Gale's remaining duration. Only a
    // projectile collision has the separate, victim-bound impact effect.
    private boolean galeContact(int h) {
        for (Particle p:particles.values())
            if (p.age==0 && p.owner==h && (GALE+"_impact").equals(p.name)) return true;
        return false;
    }
    private void updateVenomancer() throws IOException {
        for (Modifier m:tablesIn.pendingMods) {
            int kind=venomKind(m.name());
            if (kind<0||tablesIn.endedMods.contains(m.serial())||endedUnit(m.parent())) continue;
            String skill=kind==3?GALE:PLAGUE;
            int actor=input.slot(m.caster()),target=input.slot(m.parent());
            if (actor<0||!rules.enabled(skill)||!skill.equals(input.spell(input.entity(m.ability())))) continue;
            Entity unit=input.entity(m.parent());
            if (Objects.equals(game.team(actor),integer(n(unit,"m_iTeamNum"),0))) continue;
            boolean copy=target<0;
            if (copy) target=plagueHero(unit);
            // Gale only needs hero contacts. For Plague, non-hero units
            // can be the actual source of the following volley.
            if (kind==3 && (target<0 || !galeContact(m.parent()))) continue;
            // Creation belongs to this serial, even when several Meepos
            // share a combat-log name or two ticks arrive in one packet.
            Float creation=targetCreation.get(m.serial());
            int at=creation==null?input.now:millis(creation-game.startTime());
            if (at>input.now || at<0 || input.now-at>70) at=input.now;
            TrackedDebuff state=new TrackedDebuff(venomancerStates,m,kind,target,actor,copy,at);
            TrackedDebuff prior=trackedDebuffs.put(m.serial(),state);
            if (prior!=null) prior.close(input.now);
            state.sample();
        }
    }
    private void updateTrackedDebuffs(int tick) throws IOException {
        for (var it=trackedDebuffs.values().iterator();it.hasNext();) {
            TrackedDebuff state=it.next();
            if (tablesIn.endedMods.contains(state.m.serial())||endedUnit(state.m.parent())) {
                int end=input.now;
                if (state.rows==venomancerStates && state.m.duration()>0 && Math.abs(input.now-state.from-state.m.duration())<=1)
                    end=Math.min(input.now,state.from+state.m.duration());
                state.close(end);it.remove();
            } else state.sample();
        }
        for (Modifier m:tablesIn.pendingMods) {
            boolean brew=("modifier_"+CINDER).equals(m.name())||("modifier_"+CLAP).equals(m.name());
            int kind=brew?(m.name().endsWith(CLAP)?2:ignited.contains(m.serial())?1:0):silencerKind(m.name());
            if (kind<0||tablesIn.endedMods.contains(m.serial())||endedUnit(m.parent())) continue;
            int actor=input.slot(m.caster()),target=input.slot(m.parent());
            if (actor<0||m.caster()==m.parent()) continue;
            String button=input.spell(input.entity(m.ability()));
            if (brew) {
                String expected=kind==2?CLAP:CINDER;
                if (m.isAura()||m.duration()<=0||!expected.equals(button)||!rules.enabled(expected)) continue;
            } else {
                if (!"silencer".equals(game.heroName(actor))) continue;
                String expected=kind<2?SIL_LAST:kind==2?SIL_GLOBAL:SIL_CURSE;
                if (!rules.enabled(expected)||!(expected.equals(button)||kind==3&&SIL_GLOBAL.equals(button))) continue;
            }
            Entity unit=input.entity(m.parent());
            boolean copy=target<0;
            if (copy) {
                // A Geomancer has no selected-hero path. Keep the attacked
                // handle and its own vision/position, never the main hero's.
                if (!"meepo".equals(game.unitName(unit))) continue;
                target=input.ownerSlot(unit);
                if (target<0||!"meepo".equals(game.heroName(target))) continue;
            }
            if (Objects.equals(game.team(actor),game.team(target))) continue;
            TrackedDebuff state=new TrackedDebuff(brew?brewStates:silencerStates,m,kind,target,actor,copy,input.now);
            TrackedDebuff prior=trackedDebuffs.put(m.serial(),state);
            if (prior!=null) prior.close(input.now);
            state.sample();
        }
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()!=tick||!SIL_LAST.equals(c.key())||!rules.enabled(SIL_LAST)||c.slot()<0||
                    !"silencer".equals(game.heroName(c.slot()))||(c.flags()&(1|32|256))!=0) continue;
            Object[] cast=journal.casts.get(c.id());
            if (!Integer.valueOf(5).equals(cast[11])||
                    !castIndex.talents.getOrDefault(c.source(),Set.of()).contains(SIL_AREA_TALENT)) continue;
            // Observed point order consumed by the successful cast. The
            // optional late order is usable only when the same cast owns it.
            Point point=c.click();
            if (point==null) {
                int orderTick=(int)cast[15];
                for (Iterator<Order> ordersIt=commands.orders.descendingIterator();ordersIt.hasNext();) {
                    Order order=ordersIt.next();
                    if (order.tick()==orderTick&&order.source()==c.source()&&order.ability()==c.ability()&&
                            order.sequence()==commands.consumedOrders.getOrDefault(c.source(),-1)) {point=order.point();break;}
                }
            }
            if (point==null) continue;
            int radius=250+areaBonus(c);
            boolean mismatch=false;
            for (Modifier m:tablesIn.pendingMods) if (("modifier_"+SIL_LAST).equals(m.name())&&m.caster()==c.source()&&m.ability()==c.ability()) {
                Point target=position(input.entity(m.parent()));
                if (target!=null&&point.distance(target)>radius+64) {mismatch=true;break;}
            }
            if (mismatch) continue;
            int at=Math.max(c.time(),input.now),proof=BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
            journal.add(journal.regions,at,at,c.id(),0,point.x(),point.y(),radius,0,0,proof,at,List.of(),List.of(),
                0,at,0,0,0,at,-1,0,radius,input.now,input.now,0);
        }
    }
    private static final String ES_STONE="earth_spirit_stone_caller", ES_SMASH="earth_spirit_boulder_smash",
        ES_ROLL="earth_spirit_rolling_boulder", ES_GRIP="earth_spirit_geomagnetic_grip",
        ES_MAG="earth_spirit_magnetize", ES_PETRIFY="earth_spirit_petrify",
        ES_STONE_UNIT="npc_dota_earth_spirit_stone";
    private static final String ES_SMASH_MOD="modifier_"+ES_SMASH,
        ES_ROLL_MOD="modifier_"+ES_ROLL+"_caster",
        ES_GRIP_MOD="modifier_"+ES_GRIP, ES_GRIP_SILENCE="modifier_"+ES_GRIP+"_debuff",
        ES_MAG_MOD="modifier_"+ES_MAG, ES_PETRIFY_MOD="modifier_earthspirit_petrify";
    private final List<Object[]> earthSpiritStates=new ArrayList<>(), earthSpiritFlows=new ArrayList<>();
    private final Map<Integer,EsState> esStatesActive=new LinkedHashMap<>();
    private final Map<Integer,EsFlow> esFlowsActive=new LinkedHashMap<>();
    private final Map<Integer,Float> esMagCreation=new HashMap<>();
    private final Map<Integer,Cast> esMagnetizeCast=new HashMap<>();
    private final Map<Integer,Point> esConsumedStones=new HashMap<>();
    private final Set<Integer> esDirectGripHits=new HashSet<>(), esRollHeroHits=new HashSet<>();

    private boolean isEarthSpirit(int j) { return j>=0 && "earth_spirit".equals(game.heroName(j)); }
    private boolean isEarthSpiritStone(Entity e) {
        return e!=null && (ES_STONE_UNIT.equals(game.unitName(e)) || ES_STONE_UNIT.equals(input.definition(e)));
    }
    private Cast esFindCast(String skill,int caster,int ability) {
        Cast c=good(ability)?castIndex.byAbility.get(ability):null;
        if (c!=null && skill.equals(c.key()) && c.source()==caster && Math.abs(input.now-c.time())<=150) return c;
        return castIndex.closest(skill,caster,ability,150);
    }
    private boolean esHasMagnetize(int targetHandle,int casterHandle) {
        for (EsState s:esStatesActive.values())
            if (s.kind==0 && s.m.parent()==targetHandle && s.m.caster()==casterHandle && !s.serials.isEmpty()) return true;
        return false;
    }
    private boolean esRollEnhanced(int casterHandle) {
        for (EsFlow f:esFlowsActive.values())
            if (f.kind==0 && f.handle==casterHandle && f.stoneAt>=0) return true;
        return false;
    }
    private boolean esInterrupted(int heroHandle) {
        for (Modifier m:tablesIn.pendingMods) {
            if (m.parent()!=heroHandle || m.caster()==heroHandle || tablesIn.endedMods.contains(m.serial()) || m.isAura()) continue;
            if (BattleRules.control(m.name()) || m.name().equals("modifier_stunned") || m.name().equals("modifier_bashed")
                    || m.name().endsWith("_hex") || m.name().endsWith("_fear") || m.name().equals("modifier_eul_cyclone"))
                return true;
        }
        return false;
    }
    private final class EsState {
        final Modifier m;
        final int from=input.now, kind, target, actor, targetMask, sourceMask, castId, castTime;
        int flags;
        final Set<Integer> serials=new HashSet<>();
        final List<Integer> samples=new ArrayList<>();
        EsState(Modifier m,int kind,int target,int actor,int flags,int castId,int castTime) {
            this.m=m;this.kind=kind;this.target=target;this.actor=actor;this.flags=flags;
            this.castId=castId;this.castTime=castTime;
            this.serials.add(m.serial());
            Entity src=input.entity(m.caster());
            sourceMask=input.mask(src);
            targetMask=target>=0?input.mask(input.entity(m.parent())):sourceMask;
        }
        void sample() throws IOException {
            if (target>=0) return;
            Entity unit=input.entity(m.parent());
            Point point=position(unit);
            if (point==null) return;
            int x=point.ix(),y=point.iy(),vis=input.mask(input.entity(m.caster())),n=samples.size();
            if (n>0 && samples.get(n-3)==x && samples.get(n-2)==y && samples.get(n-1)==vis) return;
            journal.point();
            samples.add(input.now);samples.add(x);samples.add(y);samples.add(vis);
        }
        void close(int end,boolean expired) throws IOException {
            if (expired && kind==2 && castId>=0) {
                for (Particle p:particles.values()) {
                    if (p.used || !"earthspirit_petrify_shockwave".equals(p.name)
                            || p.owner!=m.parent() || p.caster!=m.caster()
                            || p.rx<350 || p.rx>1200 || Math.abs(p.rx-p.ry)>=1) continue;
                    Point atPt=p.origin!=null?p.origin:position(input.entity(m.parent()));
                    if (atPt!=null) {
                        int radius=Math.round(p.rx);
                        int vis=target>=0?input.mask(input.entity(m.parent())):input.mask(input.entity(m.caster()));
                        int at=Math.max(input.now,castTime);
                        int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SPECIAL
                            |BattleRules.SIZE|BattleRules.INSTANT;
                        journal.add(journal.regions,at,at,castId,m.parent(),atPt.x(),atPt.y(),radius,0,vis,proof,at,
                            List.of(),List.of(),0,at,0,0,0,at,-1,p.rx,450+areaBonus(m.caster()),input.now,input.now,-1);
                    }
                    p.used=true;
                    break;
                }
            }
            trimAfter(samples,4,end-1);
            if (end>from && (target>=0 || !samples.isEmpty()))
                journal.add(earthSpiritStates,from,end,kind,target,actor,m.parent(),m.serial(),m.duration(),
                    targetMask,sourceMask,flags,samples);
        }
    }
    private final class EsFlow {
        final Modifier m;
        final int castId, kind, actor, handle, from, startMask;
        int x0, y0, x1, y1, stoneAt=-1;
        final List<Integer> track=new ArrayList<>();
        EsFlow(Modifier m,Cast c,int kind,int actor,int handle,Point refPoint) {
            this.m=m;this.castId=c.id();this.kind=kind;this.actor=actor;this.handle=handle;
            this.from=Math.max(input.now,c.time());
            this.startMask=input.mask(input.entity(m.caster()));
            this.x0=x(refPoint);this.y0=y(refPoint);
            if (kind!=0) this.stoneAt=0;
        }
        void append(int time,Point point,int vis) throws IOException {
            if (point==null) return;
            int px=point.ix(),py=point.iy(),n=track.size();
            if (n>=4) {
                int lt=track.get(n-4);
                if (time<lt) return;
                if (time==lt) {
                    track.set(n-3,px);track.set(n-2,py);track.set(n-1,vis);
                    return;
                }
                if (track.get(n-3)==px && track.get(n-2)==py && track.get(n-1)==vis) return;
            }
            journal.point();
            track.add(time);track.add(px);track.add(py);track.add(vis);
        }
        void sample() throws IOException {
            Entity unit=input.entity(handle);
            Point point=position(unit);
            int vis=kind==0?input.mask(unit):input.mask(input.entity(m.caster()));
            append(Math.max(input.now,from),point,vis);
        }
        void close(int end,int outcome) throws IOException {
            if (end<=from) return;
            trimAfter(track,4,end);
            Entity unit=input.entity(handle);
            Point finalPt=position(unit);
            if (finalPt!=null && (kind!=0 || integer(n(unit,"m_iHealth"),0)>0)) {
                int vis=kind==0?input.mask(unit):input.mask(input.entity(m.caster()));
                append(end,finalPt,vis);
            }
            if (track.isEmpty()) return;
            int n=track.size();
            int fx=track.get(0+1),fy=track.get(0+2),lx=track.get(n-3),ly=track.get(n-2);
            int prepEnd=kind==0?Math.min(end,from+600):0;
            int sAt=kind==0?(stoneAt>=0?Math.max(from,Math.min(end,stoneAt)):-1):0;
            int ax0=x0,ay0=y0,ax1=x1,ay1=y1;
            if (kind!=0) {
                if (ax0<=0 || ay0<=0) {ax0=fx;ay0=fy;}
                ax1=lx;ay1=ly;
                if (Math.hypot(ax1-ax0,ay1-ay0)<1) return;
            } else if (sAt<0) {
                ax1=0;ay1=0;
            }
            journal.add(earthSpiritFlows,from,end,castId,kind,actor,handle,prepEnd,sAt,outcome,
                startMask,ax0,ay0,ax1,ay1,track);
        }
    }
    private void esCheckRollStone() {
        for (Particle p:particles.values()) {
            if (p.used || !"espirit_rollingboulder_stone".equals(p.name)) continue;
            for (EsFlow f:esFlowsActive.values()) {
                if (f.kind!=0 || f.stoneAt>=0 || f.handle!=p.caster) continue;
                f.stoneAt=Math.max(f.from,input.now);
                Point sp=esConsumedStones.get(f.handle);
                if (sp==null) {
                    Point heroPt=position(input.entity(f.handle));
                    double best=Double.MAX_VALUE;
                    for (Area z:active.values()) {
                        if (!ES_STONE.equals(z.cast.key()) || z.cast.source()!=f.handle) continue;
                        Entity se=input.entity(z.parent);
                        if (!tablesIn.deleted.contains(z.parent) && integer(n(se,"m_iHealth"),1)>0
                                && integer(n(se,"m_lifeState"),0)==0) continue;
                        Point cand=position(se);
                        if (cand==null) cand=z.center;
                        if (cand==null) continue;
                        double d=heroPt==null?0:heroPt.distance(cand);
                        if (d<best) {best=d;sp=cand;}
                    }
                }
                if (sp==null) sp=position(input.entity(f.handle));
                f.x1=x(sp);f.y1=y(sp);
                p.used=true;
                break;
            }
        }
    }
    private void updateEarthSpirit(int tick) throws IOException {
        for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
            Cast c=it.next();
            if (c.tick()<tick) break;
            if (c.tick()==tick && ES_MAG.equals(c.key()) && isEarthSpirit(c.slot()) && rules.enabled(ES_MAG))
                esMagnetizeCast.put(c.source(),c);
        }
        esCheckRollStone();
        Set<Integer> rollStunCasters=new HashSet<>();
        for (Modifier m:tablesIn.pendingMods) {
            if ("modifier_stunned".equals(m.name()) && !tablesIn.endedMods.contains(m.serial()) && !m.isAura()
                    && input.slot(m.parent())>=0 && isEarthSpirit(input.slot(m.caster()))
                    && ES_ROLL.equals(input.spell(input.entity(m.ability()))))
                rollStunCasters.add(m.caster());
        }
        Set<Integer> enhancedRollCasters=new HashSet<>();
        for (var it=esFlowsActive.values().iterator();it.hasNext();) {
            EsFlow f=it.next();
            boolean unitDead=endedUnit(f.handle) || (f.kind!=0 && integer(n(input.entity(f.handle),"m_lifeState"),0)!=0);
            if (tablesIn.endedMods.contains(f.m.serial()) || unitDead) {
                if (f.kind==0 && f.stoneAt>=0) enhancedRollCasters.add(f.handle);
                int outcome;
                if (f.kind==0) {
                    boolean hit=rollStunCasters.contains(f.handle) || esRollHeroHits.contains(f.handle);
                    if (hit) outcome=1;
                    else if (input.now-f.from<580) outcome=2;
                    else if (unitDead || esInterrupted(f.handle)) outcome=3;
                    else outcome=0;
                } else {
                    outcome=unitDead?1:0;
                }
                f.close(input.now,outcome);
                it.remove();
            } else f.sample();
        }
        for (var it=esStatesActive.values().iterator();it.hasNext();) {
            EsState state=it.next();
            state.serials.removeAll(tablesIn.endedMods);
            boolean dead=endedUnit(state.m.parent())
                || (state.target<0 && integer(n(input.entity(state.m.parent()),"m_lifeState"),0)!=0);
            if (state.serials.isEmpty() || dead) {
                state.close(input.now,state.serials.isEmpty());
                it.remove();
            } else state.sample();
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (tablesIn.endedMods.contains(m.serial()) || m.isAura()) continue;
            int actor=input.slot(m.caster());
            if (!isEarthSpirit(actor)) continue;
            String button=input.spell(input.entity(m.ability()));
            if (ES_ROLL_MOD.equals(m.name()) && ES_ROLL.equals(button) && m.parent()==m.caster()
                    && rules.enabled(ES_ROLL) && !endedUnit(m.parent())) {
                Cast c=esFindCast(ES_ROLL,m.caster(),m.ability());
                if (c==null) continue;
                Point aim=c.click();
                for (Particle p:particles.values()) {
                    if (p.used || !"espirit_rollingboulder".equals(p.name)
                            || (p.owner!=m.parent() && p.caster!=m.parent())
                            || Math.abs(input.now-p.created)>70) continue;
                    if (p.end!=null) aim=p.end;
                    p.used=true;
                    break;
                }
                EsFlow flow=new EsFlow(m,c,0,actor,m.parent(),aim);
                EsFlow prior=esFlowsActive.put(m.serial(),flow);
                if (prior!=null) prior.close(input.now,0);
                flow.sample();
                continue;
            }
            if ((ES_SMASH_MOD.equals(m.name()) && ES_SMASH.equals(button) && rules.enabled(ES_SMASH)
                    || ES_GRIP_MOD.equals(m.name()) && ES_GRIP.equals(button) && rules.enabled(ES_GRIP))
                    && input.slot(m.parent())<0 && isEarthSpiritStone(input.entity(m.parent()))) {
                int kind=ES_SMASH_MOD.equals(m.name())?1:2;
                Cast c=esFindCast(kind==1?ES_SMASH:ES_GRIP,m.caster(),m.ability());
                if (c==null) continue;
                for (var it=esFlowsActive.values().iterator();it.hasNext();) {
                    EsFlow prev=it.next();
                    if (prev.kind!=0 && prev.handle==m.parent()) {
                        prev.close(input.now,0);
                        it.remove();
                    }
                }
                EsFlow flow=new EsFlow(m,c,kind,actor,m.parent(),position(input.entity(m.parent())));
                EsFlow prior=esFlowsActive.put(m.serial(),flow);
                if (prior!=null) prior.close(input.now,0);
                flow.sample();
                continue;
            }
            if (ES_MAG_MOD.equals(m.name()) && ES_MAG.equals(button) && rules.enabled(ES_MAG)) {
                int target=input.slot(m.parent());
                if (target<0 || endedUnit(m.parent())) continue;
                boolean self=target==actor;
                if (!self && Objects.equals(game.team(actor),game.team(target))) continue;
                EsState state=new EsState(m,0,target,actor,self?2:0,-1,0);
                EsState prior=esStatesActive.put(m.serial(),state);
                if (prior!=null) prior.close(input.now,false);
                continue;
            }
            if (ES_GRIP_SILENCE.equals(m.name()) && ES_GRIP.equals(button) && rules.enabled(ES_GRIP)) {
                int target=input.slot(m.parent());
                if (target<0 || endedUnit(m.parent()) || Objects.equals(game.team(actor),game.team(target))) continue;
                boolean direct=esDirectGripHits.contains(m.parent());
                int flags=!direct && esHasMagnetize(m.parent(),m.caster())?1:0;
                EsState merged=null;
                for (EsState existing:esStatesActive.values()) {
                    if (existing.kind==1 && existing.target==target && existing.actor==actor
                            && existing.from==input.now && existing.m.duration()==m.duration()) {
                        merged=existing;break;
                    }
                }
                if (merged!=null) {
                    merged.serials.add(m.serial());
                    if (direct) merged.flags&=~1;
                    continue;
                }
                EsState state=new EsState(m,1,target,actor,flags,-1,0);
                EsState prior=esStatesActive.put(m.serial(),state);
                if (prior!=null) prior.close(input.now,false);
                continue;
            }
            if (ES_PETRIFY_MOD.equals(m.name()) && ES_PETRIFY.equals(button) && rules.enabled(ES_PETRIFY)) {
                if (endedUnit(m.parent())) continue;
                int target=input.slot(m.parent()), flags;
                if (target>=0) flags=target==actor?1:(Objects.equals(game.team(actor),game.team(target))?2:0);
                else if (isEarthSpiritStone(input.entity(m.parent()))) flags=4;
                else continue;
                Cast c=esFindCast(ES_PETRIFY,m.caster(),m.ability());
                EsState state=new EsState(m,2,target,actor,flags,c!=null?c.id():-1,c!=null?c.time():0);
                EsState prior=esStatesActive.put(m.serial(),state);
                if (prior!=null) prior.close(input.now,false);
                state.sample();
                continue;
            }
            if ("modifier_stunned".equals(m.name()) && ES_ROLL.equals(button) && rules.enabled(ES_ROLL)) {
                int target=input.slot(m.parent());
                if (target<0 || endedUnit(m.parent()) || Objects.equals(game.team(actor),game.team(target))) continue;
                int flags=(enhancedRollCasters.contains(m.caster()) || esRollEnhanced(m.caster()))?1:0;
                EsState state=new EsState(m,3,target,actor,flags,-1,0);
                EsState prior=esStatesActive.put(m.serial(),state);
                if (prior!=null) prior.close(input.now,false);
            }
        }
        esCheckRollStone();
        Set<String> seenMagSpread=new HashSet<>();
        for (Particle p:particles.values()) {
            if (p.used || !"espirit_stone_explosion".equals(p.name) || p.origin==null) continue;
            int actor=input.slot(p.caster);
            if (!isEarthSpirit(actor) || !rules.enabled(ES_MAG)) continue;
            if (p.rx<300 || p.rx>1200 || Math.abs(p.rx-p.ry)>=1 || Math.abs(p.rx-p.rz)>=1) continue;
            int radius=Math.round(p.rx);
            if (radius<520) {
                Cast c=esFindCast(ES_MAG,p.caster,0);
                if (c==null) continue;
                esMagnetizeCast.put(c.source(),c);
                int at=Math.max(input.now,c.time()), vis=input.mask(input.entity(c.source()));
                int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
                journal.add(journal.regions,at,at,c.id(),c.source(),p.origin.x(),p.origin.y(),radius,0,vis,proof,at,
                    List.of(),List.of(),0,at,0,0,0,at,-1,p.rx,350+areaBonus(c),input.now,input.now,-1);
                p.used=true;
            } else {
                Cast c=esMagnetizeCast.get(p.caster);
                if (c==null || input.now<c.time()) continue;
                String dedup=p.caster+":"+p.origin.ix()+":"+p.origin.iy()+":"+radius;
                if (!seenMagSpread.add(dedup)) {p.used=true;continue;}
                int stoneHandle=0;
                double bestDist=96;
                Particle matchedXpld=null;
                for (Particle q:particles.values()) {
                    if (q.used || !"espirit_stoneismagnetized_xpld".equals(q.name)
                            || q.caster!=p.caster || !good(q.owner)) continue;
                    Point qp=q.origin!=null?q.origin:position(input.entity(q.owner));
                    if (qp==null) continue;
                    double d=qp.distance(p.origin);
                    if (d<bestDist) {bestDist=d;stoneHandle=q.owner;matchedXpld=q;}
                }
                if (matchedXpld!=null) matchedXpld.used=true;
                int vis=input.mask(input.entity(c.source()));
                int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE
                    |BattleRules.INSTANT|BattleRules.SECONDARY;
                journal.add(journal.regions,input.now,input.now,c.id(),stoneHandle,p.origin.x(),p.origin.y(),radius,0,vis,proof,input.now,
                    List.of(),List.of(),0,input.now,0,0,0,input.now,-1,p.rx,600+areaBonus(c),input.now,input.now,-1);
                p.used=true;
            }
        }
        esConsumedStones.clear();
        esDirectGripHits.clear();
        esRollHeroHits.clear();
    }
    private static final String GAZE="medusa_stone_gaze", GAZE_SELF="modifier_"+GAZE,
        GAZE_STONE=GAZE_SELF+"_stone", COLD_BLOODED="medusa_cold_blooded";
    private final List<Object[]> medusaGazeRows=new ArrayList<>();
    private final Map<Integer,MedusaGaze> medusaGazes=new LinkedHashMap<>();
    private final class MedusaGaze {
        final Modifier mod;
        final int start=input.now,target,actor,source,targetMask,sourceMask,radius,kind;
        // Duplicate hero classes have no selected-hero path. Keep only the
        // unit's own sparse observations while this specific effect is live.
        final List<Integer> positions=new ArrayList<>();
        int lastX,lastY,lastMask=-1;
        MedusaGaze(Modifier mod,int target,int actor,String ability,int kind) {
            this.mod=mod;this.target=target;this.actor=actor;source=journal.key(ability);this.kind=kind;
            targetMask=input.mask(input.entity(mod.parent()));sourceMask=input.mask(input.entity(mod.caster()));
            radius=kind==0?1200+areaBonus(mod.caster()):0;
        }
        void sample() throws IOException {
            if (kind!=2) return;
            Entity e=input.entity(mod.parent());
            Point p=position(e);
            int mask=input.mask(e),x=x(p),y=y(p);
            if (lastX==x && lastY==y && lastMask==mask) return;
            journal.point();
            positions.add(input.now);positions.add(x);positions.add(y);positions.add(mask);
            lastX=x;lastY=y;lastMask=mask;
        }
        void finish(int end) throws IOException {
            if (end>start && (kind!=2 || !positions.isEmpty()))
                journal.add(medusaGazeRows,start,end,kind,target,actor,mod.parent(),mod.caster(),mod.serial(),
                    source,mod.duration(),targetMask,sourceMask,radius,positions);
        }
    }
    private void updateMedusaGaze() throws IOException {
        for (var it=medusaGazes.values().iterator();it.hasNext();) {
            MedusaGaze mark=it.next();
            if (tablesIn.endedMods.contains(mark.mod.serial()) || endedUnit(mark.mod.parent())) {
                mark.finish(input.now);it.remove();
            } else mark.sample();
        }
        for (Modifier m:tablesIn.pendingMods) {
            if ((!GAZE_SELF.equals(m.name()) && !GAZE_STONE.equals(m.name())) || tablesIn.endedMods.contains(m.serial())
                    || endedUnit(m.parent())) continue;
            String ability=medusaShardStone(m)?COLD_BLOODED:input.spell(input.entity(m.ability()));
            int actor=input.slot(m.caster()),target=input.slot(m.parent());
            boolean self=GAZE_SELF.equals(m.name());
            if (actor<0 || !"medusa".equals(game.heroName(actor)) ||
                    !(GAZE.equals(ability) || !self && COLD_BLOODED.equals(ability)) ||
                    !rules.enabled(ability) || self!=(m.parent()==m.caster())) continue;
            int kind=self?0:1;
            if (target<0) {
                Entity parent=input.entity(m.parent());
                if (!"meepo".equals(game.unitName(parent))) continue;
                target=input.ownerSlot(parent);
                if (target<0 || !"meepo".equals(game.heroName(target))) continue;
                kind=2;
            }
            MedusaGaze mark=new MedusaGaze(m,target,actor,ability,kind);
            if (medusaGazes.putIfAbsent(m.serial(),mark)==null) mark.sample();
        }
    }
    private static final String DEATH_WARD="witch_doctor_death_ward",
        WARD_UNIT="npc_dota_"+DEATH_WARD, WARD_EFFECT="modifier_"+DEATH_WARD,
        SWITCHEROO="witch_doctor_voodoo_switcheroo", SWITCHEROO_FORM="modifier_"+SWITCHEROO,
        SWITCHEROO_SPEED=WARD_EFFECT+"_switcheroo_attackspeed_reduction";
    private final Map<Integer,DeathWardCue> deathWardCues=new LinkedHashMap<>();
    private final Map<Integer,Modifier> wardForms=new LinkedHashMap<>();
    private final List<Object[]> deathWardRows=new ArrayList<>();
    private boolean isWitchDoctorHandle(int handle) {
        int j=input.slot(handle);
        return j>=0 && "witch_doctor".equals(game.heroName(j));
    }
    private final class DeathWardCue {
        final Modifier effect;
        final Modifier form;
        final int start=input.now,actor,ward,startMask,ownerMask,nominal;
        final Cast cast;
        final Point origin;
        final List<Integer> track=new ArrayList<>();
        int lastX,lastY,lastMask;
        DeathWardCue(Modifier effect,Modifier form,Cast cast,Entity e,Point p) {
            this.effect=effect;this.form=form;this.cast=cast;
            actor=input.slot(effect.caster());ward=handle(e);origin=p;
            startMask=lastMask=input.mask(e);ownerMask=input.mask(input.entity(effect.caster()));
            lastX=x(p);lastY=y(p);
            nominal=form==null?0:form.duration();
        }
        void sample(Entity e) throws IOException {
            Point p=position(e);int vis=input.mask(e);
            if (p==null || (lastX==x(p) && lastY==y(p) && lastMask==vis)) return;
            journal.point();
            lastX=x(p);lastY=y(p);lastMask=vis;
            track.add(input.now);track.add(lastX);track.add(lastY);track.add(lastMask);
        }
        void finish(int end) throws IOException {
            if (end<=start) return;
            while (track.size()>=4 && track.get(track.size()-4)>=end)
                track.subList(track.size()-4,track.size()).clear();
            journal.add(deathWardRows,start,end,form==null?0:1,actor,ward,x(origin),y(origin),
                nominal,startMask,ownerMask,track);
        }
    }
    private void updateDeathWards(int tick) throws IOException {
        for (var it=wardForms.values().iterator();it.hasNext();) {
            Modifier m=it.next();
            if (tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) it.remove();
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (SWITCHEROO_FORM.equals(m.name()) && m.parent()==m.caster() && isWitchDoctorHandle(m.caster()) &&
                    !tablesIn.endedMods.contains(m.serial()) && rules.enabled(SWITCHEROO) &&
                    DEATH_WARD.equals(input.spell(input.entity(m.ability()))))
                wardForms.put(m.caster(),m);
        }
        // Self-applied ward stun is the observed cease-fire before the
        // dead shell despawns. Enemy crowd control is not this event.
        Set<Integer> disabled=null;
        for (Modifier m:tablesIn.pendingMods) if (m.name().equals("modifier_stunned") && m.parent()==m.caster()) {
            DeathWardCue cue=deathWardCues.get(m.parent());
            if (cue!=null && cue.effect.ability()==m.ability()) {
                if (disabled==null) disabled=new HashSet<>();
                disabled.add(m.parent());
            }
        }
        for (var it=deathWardCues.values().iterator();it.hasNext();) {
            DeathWardCue d=it.next();
            Channel ch=openChannels.get(d.effect.ability());
            if (endedUnit(d.ward) || endedUnit(d.effect.caster()) || tablesIn.endedMods.contains(d.effect.serial()) ||
                    disabled!=null && disabled.contains(d.ward) ||
                    d.form!=null && (tablesIn.endedMods.contains(d.form.serial()) || wardForms.get(d.effect.caster())!=d.form) ||
                    d.form==null && d.cast!=null && (ch==null || ch.cast()!=d.cast)) {
                d.finish(input.now);it.remove();
            } else d.sample(input.entity(d.ward));
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (!WARD_EFFECT.equals(m.name()) || !isWitchDoctorHandle(m.caster()) ||
                    tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) continue;
            Entity ward=input.entity(m.parent());
            if (!WARD_UNIT.equals(input.definition(ward)) ||
                    handle(game.reference(ward,"m_hOwnerEntity"))!=m.caster()) continue;
            Point p=position(ward);
            if (p==null) continue;
            Modifier form=wardForms.get(m.caster());
            String ability=input.spell(input.entity(m.ability()));
            Channel ch=openChannels.get(m.ability());
            Cast cast=null;
            if (form!=null && rules.enabled(SWITCHEROO)) {
                // The hero transform and summon carry the ordinary Death
                // Ward handle. The attack-speed modifier links this exact
                // ward to the separate Switcheroo ability and cast.
                Cast swap=castIndex.closest(SWITCHEROO,m.caster(),0,100);
                boolean sameWard=false;
                for (Modifier speed:tablesIn.pendingMods) {
                    if (SWITCHEROO_SPEED.equals(speed.name()) && speed.parent()==m.parent() && speed.caster()==m.caster() &&
                            swap!=null && speed.ability()==swap.ability() && !tablesIn.endedMods.contains(speed.serial())) sameWard=true;
                }
                if (!sameWard || Math.abs(swap.tick()-tick)>2 || form.ability()!=m.ability() ||
                        !DEATH_WARD.equals(ability)) form=null;
            }
            if (form==null) {
                if (!rules.enabled(DEATH_WARD) || !DEATH_WARD.equals(ability)) continue;
                if (ch!=null && DEATH_WARD.equals(ch.cast().key()) && ch.cast().source()==m.caster() &&
                        Math.abs(ch.cast().tick()-tick)<=2) cast=ch.cast();
                else {
                    Cast prior=castIndex.closest(DEATH_WARD,m.caster(),m.ability(),100);
                    if (prior==null || Math.abs(prior.tick()-tick)>2) continue;
                    // A same-tick start/stop may only expose the unit's own
                    // modifier and subsequent self-stun, not an open channel.
                }
            }
            deathWardCues.putIfAbsent(m.parent(),new DeathWardCue(m,form,cast,ward,p));
        }
    }
    private void updateTroll(int tick) throws IOException {
        if (rules.enabled("troll_warlord_battle_trance")) {
            for (int serial:tablesIn.endedMods) trollVision.remove(serial);
            // Same ability, caster and full entity handle; never use
            // display names, damage (including cleave) or proximity.
            for (Modifier m:tablesIn.pendingMods) {
                if (m.caster()==m.parent() && m.name().equals("modifier_"+"troll_warlord_battle_trance")
                        && !m.isAura() && !tablesIn.endedMods.contains(m.serial())) {
                    Cast c=castIndex.byAbility.get(m.ability());
                    if (c!=null && "troll_warlord_battle_trance".equals(c.key()) && c.source()==m.caster()
                            && c.slot()>=0 && "troll_warlord".equals(game.heroName(c.slot()))
                            && Math.abs(c.tick()-tick)<=2) {
                        Connection old=trollTrances.put(m.ability(),new Connection(c,m.serial()));
                        if (old!=null) old.close(input.now,false);
                        trollVision.values().removeIf(v->v.ability()==m.ability());
                    }
                }
            }
            if (!trollTrances.isEmpty()) {
                for (Modifier m:tablesIn.pendingMods) {
                    Connection c=trollTrances.get(m.ability());
                    if (c!=null && m.caster()==c.cast.source() && m.caster()!=m.parent() && !m.isAura()
                            && !tablesIn.endedMods.contains(m.serial()) && m.name().equals("modifier_"+"troll_warlord_battle_trance"+"_vision"))
                        trollVision.put(m.serial(),m);
                }
                for (var it=trollTrances.values().iterator();it.hasNext();) {
                    Connection c=it.next();
                    if (tablesIn.endedMods.contains(c.serial) || endedUnit(c.cast.source())) {
                        c.close(input.now,false);it.remove();continue;
                    }
                    Modifier target=null;
                    boolean ambiguous=false;
                    for (Modifier v:trollVision.values()) {
                        if (v.ability()!=c.cast.ability() || v.caster()!=c.cast.source() || endedUnit(v.parent())) continue;
                        if (target!=null && target.parent()!=v.parent()) {ambiguous=true;break;}
                        target=v;
                    }
                    // Repeated vision refreshes with new serials on the
                    // same exact unit do not start a new leg or timer.
                    if (ambiguous || target==null) {
                        if (c.target!=0) c.close(input.now,false);
                    } else if (c.target!=target.parent()) c.attach(tick,target.parent(),target.serial());
                }
            }
            if (trollTrances.isEmpty()) trollVision.clear();
        }
        for (var it=trollAxes.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (tablesIn.endedMods.contains(z.serial) || endedUnit(z.parent)) {z.finish(input.now);it.remove();}
            else z.sample();
        }
    }
    private final Map<Integer,Connection> connecting=new LinkedHashMap<>();
    private static final String IO_OVERCHARGE="wisp_overcharge", IO_OVERCHARGE_MOD="modifier_wisp_overcharge";
    private final Map<Integer,Modifier> ioOvercharge=new LinkedHashMap<>();
    private final List<Object[]> ioTethers=new ArrayList<>();
    private boolean ioTether(Cast c) {
        return "wisp_tether".equals(c.key()) && c.slot()>=0 && "wisp".equals(game.heroName(c.slot()));
    }
    private void updateIoTethers() throws IOException {
        if (ioOvercharge.isEmpty() && connecting.isEmpty() && tablesIn.pendingMods.isEmpty()) return;
        for (int ended:tablesIn.endedMods) ioOvercharge.remove(ended);
        for (Modifier m:tablesIn.pendingMods) {
            if (!IO_OVERCHARGE_MOD.equals(m.name()) || m.parent()==m.caster() ||
                    tablesIn.endedMods.contains(m.serial()) || !rules.enabled(IO_OVERCHARGE)) continue;
            int caster=input.slot(m.caster());
            if (caster>=0 && "wisp".equals(game.heroName(caster)) &&
                    IO_OVERCHARGE.equals(input.spell(input.entity(m.ability()))))
                ioOvercharge.put(m.serial(),m);
        }
        for (Connection s:connecting.values()) if (s.target!=0 && ioTether(s.cast)) {
            if (endedUnit(s.cast.source())||endedUnit(s.target)) {s.close(input.now,false);continue;}
            boolean active=false;
            for (Modifier m:ioOvercharge.values()) if (m.caster()==s.cast.source() && m.parent()==s.target) {
                active=true;break;
            }
            s.sampleIo(active);
        }
    }

    private record DrainLeg(Cast cast,int target,int targetSlot,int casterSerial,int recipient,int started,int tick) {}
    private final Map<Integer,DrainLeg> draining=new LinkedHashMap<>();
    private final List<Object[]> connections=new ArrayList<>();
    private final Set<Launch> movementMarkers=new HashSet<>();
    private final class Connection {
        final Cast cast;
        final int serial;
        int target,recipient,started,tick,targetSlot,marker;
        int boostStart=-1, targetKind;
        List<Integer> boosts, ioPositions;
        Connection(Cast c,int serial) {cast=c;this.serial=serial;}
        void close(int end,boolean clipped) throws IOException {
            if (target!=0 && end>started) {
                journal.add(connections,started,end,cast.id(),target,targetSlot,serial,recipient,tick,marker,clipped?1:0);
                ioBoost(false,end);
                if (boosts!=null || ioPositions!=null) {
                    if (ioPositions!=null && ioPositions.get(ioPositions.size()-4)>=end)
                        ioPositions.subList(ioPositions.size()-4,ioPositions.size()).clear();
                    if (boosts!=null || !ioPositions.isEmpty())
                        journal.add(ioTethers,started,end,cast.id(),target,targetKind,
                            boosts==null?List.of():boosts,ioPositions==null?List.of():ioPositions);
                }
            }
            boostStart=-1;boosts=null;ioPositions=null;targetKind=0;
            target=0;
        }
        void attach(int t,int handle,int status) throws IOException {
            // A new target can arrive a packet before the previous one's
            // modifier is removed. Retire the old leg at the switch.
            close(input.now,false);
            target=handle;recipient=status;tick=t;targetSlot=input.slot(handle);
            started=Math.max(input.now,cast.time());marker=0;
        }
        void ioBoost(boolean active,int t) {
            if (active && boostStart<0) boostStart=t;
            else if (!active && boostStart>=0) {
                if (t>boostStart) {
                    if (boosts==null) boosts=new ArrayList<>();
                    boosts.add(boostStart);boosts.add(t);
                }
                boostStart=-1;
            }
        }
        void sampleIo(boolean active) {
            if (input.now<started) return;
            ioBoost(active,input.now);
            if (targetSlot>=0) return;
            Entity e=input.entity(target);
            Point v=position(e);
            if (v==null) return;
            int team=integer(n(e,"m_iTeamNum"),0);
            int kind=BattleCreeps.kind(name(e),game.unitName(e),team,false);
            targetKind=kind<0?0:kind<4?1:2;
            // Keep the exact handle even when several clones share a name.
            // The cast side cannot see an enemy-only unit through this track.
            int mask=input.mask(e);
            if (team==integer(n(input.entity(cast.source()),"m_iTeamNum"),0) && (team==2||team==3)) mask|=team==2?5:10;
            int x=v.ix(),y=v.iy(),i=ioPositions==null?0:ioPositions.size();
            if (i>0) {
                int dt=input.now-ioPositions.get(i-4),oldMask=ioPositions.get(i-1);
                if (dt<0 || dt>0 && oldMask==mask && (dt<90 ||
                        ioPositions.get(i-3)==x && ioPositions.get(i-2)==y)) return;
                if (dt==0) ioPositions.subList(i-4,i).clear();
            }
            if (ioPositions==null) ioPositions=new ArrayList<>();
            ioPositions.add(input.now);ioPositions.add(x);ioPositions.add(y);ioPositions.add(mask);
        }
        boolean matches(Launch l) {
            if (l.attack() || l.source()!=0 || l.ability()!=0 || !l.resource().isEmpty() || l.origin()==null
                    || l.id()<=0 || l.target()==cast.source() || target!=0 && target!=l.target()) return false;
            if (cast.key().equals("huskar_life_break")) {
                Entity victim=input.entity(l.target());
                if (l.speed()!=1200 || victim==null || (good(cast.target()) ? cast.target()!=l.target() :
                        !BattleRules.sameUnit(cast.targetName(),input.definition(victim)) &&
                        !BattleRules.targetMatches(cast.targetName(),game.unitName(victim),integer(n(victim,"m_iTeamNum"),0))))
                    return false;
            } else if (target==0 || cast.key().equals("wisp_tether") && l.speed()!=1000) return false;
            Point p=position(input.entity(cast.source()));
            return p!=null && p.distance(l.origin())<=64;
        }
    }
    private void closeDrain(DrainLeg leg,int end,boolean clipped) throws IOException {
        if (end>leg.started)
            journal.add(connections,leg.started,end,leg.cast.id(),leg.target,leg.targetSlot,
                leg.casterSerial,leg.recipient,leg.tick,0,clipped?1:0);
    }
    private void updateConnections(int tick) throws IOException {
        for (var it=draining.values().iterator();it.hasNext();) {
            DrainLeg leg=it.next();
            if (tablesIn.endedMods.contains(leg.recipient) || tablesIn.deleted.contains(leg.target) || tablesIn.deleted.contains(leg.cast.source())) {
                closeDrain(leg,input.now,false);it.remove();
            }
        }
        for (var it=connecting.values().iterator();it.hasNext();) {
            Connection s=it.next();
            if (tablesIn.endedMods.contains(s.serial) || tablesIn.deleted.contains(s.cast.source())) {
                s.close(input.now,false);it.remove();
            } else if (s.target!=0 && (tablesIn.endedMods.contains(s.recipient) || tablesIn.deleted.contains(s.target))) {
                s.close(input.now,false);
            }
        }
        // Mana Drain attaches one target modifier per drained unit (up to 3
        // simultaneously with Shard). Without Shard there is no caster modifier.
        Map<Integer,Integer> drainImmunity=null;
        for (Modifier m:tablesIn.pendingMods) {
            if (tablesIn.endedMods.contains(m.serial()) || !good(m.ability())) continue;
            if (m.caster()==m.parent() && "modifier_lion_mana_drain_immunity".equals(m.name())) {
                if (drainImmunity==null) drainImmunity=new HashMap<>();
                drainImmunity.put(m.ability(),m.serial());
            }
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (tablesIn.endedMods.contains(m.serial()) || m.caster()==m.parent() || !good(m.ability())
                    || !"modifier_lion_mana_drain".equals(m.name())) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null || !"lion_mana_drain".equals(c.key()) || !rules.enabled(c.key())
                    || c.slot()<0 || c.source()!=m.caster() || c.tick()!=tick) continue;
            int casterSerial=drainImmunity==null?0:drainImmunity.getOrDefault(m.ability(),0);
            DrainLeg old=draining.put(m.serial(),new DrainLeg(c,m.parent(),input.slot(m.parent()),
                casterSerial,m.serial(),Math.max(input.now,c.time()),tick));
            if (old!=null) closeDrain(old,input.now,false);
        }
        // The two table entries can be delivered in either order.
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=m.parent() || tablesIn.endedMods.contains(m.serial())) continue;
            String key=BattleRules.connectionSource(m.name());
            if (key==null || !rules.enabled(key)) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null || !c.key().equals(key) || c.slot()<0 || c.source()!=m.caster() || c.tick()!=tick) continue;
            Connection old=connecting.put(c.ability(),new Connection(c,m.serial()));
            if (old!=null) old.close(input.now,false);
        }
        if (connecting.isEmpty()) return;
        for (Modifier m:tablesIn.pendingMods) {
            Connection s=connecting.get(m.ability());
            if (s==null || m.caster()!=s.cast.source() || m.caster()==m.parent() || tablesIn.endedMods.contains(m.serial())
                    || !BattleRules.connectionTarget(s.cast.key(),m.name())) continue;
            s.attach(tick,m.parent(),m.serial());
        }
        // These anonymous position launches guide hero movement. Life
        // Break has no target modifier at takeoff, so additionally require
        // one unique same-packet marker matching the cast and charge.
        for (Connection s:connecting.values()) {
            boolean leap=s.cast.key().equals("huskar_life_break");
            if ((leap?s.cast.tick():s.tick)!=tick) continue;
            Launch found=null;
            for (Launch l:launchData.launches) if (s.matches(l)) {
                if (found!=null) {found=null;break;}
                found=l;
            }
            if (found==null) continue;
            boolean shared=false;
            for (Connection other:connecting.values()) if (other!=s &&
                    (other.cast.tick()==tick || other.tick==tick) && other.matches(found)) {shared=true;break;}
            if (shared) continue;
            if (leap) s.attach(tick,found.target(),0);
            s.marker=found.id();
            movementMarkers.add(found);
        }
    }

    private static final String RELOCATE="wisp_relocate",
        RELOCATE_PREP="modifier_teleporting", RELOCATE_AWAY="modifier_wisp_relocate_return",
        RELOCATE_DEST="modifier_wisp_relocate_thinker", RELOCATE_JUMP="wisp_relocate_teleport_out";
    // 7.42 Relocate's return timer starts only after an observed departure.
    // Do not use the actual removal time to predict death or interruption.
    private static final int RELOCATE_RETURN=12000;
    private final Map<Integer,Relocation> relocating=new LinkedHashMap<>();
    private final List<Object[]> relocateRows=new ArrayList<>();

    private final class Relocation {
        final Cast cast;
        final int prep,started,normal,tick,sourceMask;
        final Point origin,destination;
        int away=-1,awaySerial,awayTick,awayMask;
        Point departure,arrival;
        Relocation(Cast c,Modifier m,int tick,Point destination) {
            cast=c;prep=m.serial();started=Math.max(input.now,c.time());normal=m.duration();this.tick=tick;
            this.destination=destination; origin=position(input.entity(c.source()));sourceMask=input.mask(input.entity(c.source()));
        }
        void phase(int from,int end,int kind,Point a,Point b,int time,int length,int visibility,
                   int target,int targetMask,Point pa,Point pb) throws IOException {
            if (end<=from || a==null) return;
            journal.add(relocateRows,from,end,cast.id(),kind,cast.slot(),target,x(a),y(a),x(b),y(b),visibility,targetMask,
                length,time,x(pa),y(pa),x(pb),y(pb));
        }
        void stop(int end) throws IOException {
            if (away<0) phase(started,end,0,origin,destination,tick,normal,sourceMask,-1,0,null,null);
            else phase(away,end,2,departure,arrival,awayTick,RELOCATE_RETURN,awayMask,-1,0,null,null);
        }
    }
    private static boolean relocateSelf(Modifier m,Cast c) {
        return !m.isAura() && m.parent()==c.source() && m.caster()==c.source() && m.ability()==c.ability();
    }
    private Point relocateDestination(Cast c) {
        // Position comes from the same ability's destination thinker, not
        // spectator orders (including double tap or a queued order).
        Point destination=null;
        for (Modifier m:tablesIn.pendingMods) {
            if (!m.name().equals(RELOCATE_DEST) || m.caster()!=c.source() || m.ability()!=c.ability() ||
                    m.isAura() || tablesIn.endedMods.contains(m.serial())) continue;
            Entity thinker=input.entity(m.parent());
            if (!"npc_dota_thinker".equals(game.unitName(thinker))) continue;
            Point point=position(thinker);
            if (destination!=null || point==null) return null;
            destination=point;
        }
        if (destination!=null) for (Particle p:particles.values()) {
            if (p.age==0 && p.caster==c.source() && p.name.equals("wisp_relocate_marker_endpoint") &&
                    p.origin!=null && destination.distance(p.origin)>2) return null;
        }
        return destination;
    }
    private boolean relocateEffect(int caster,int subject) {
        int found=0;
        for (Particle p:particles.values()) {
            if (p.age!=0 || !p.name.equals(RELOCATE_JUMP) || p.caster!=caster || p.owner!=subject) continue;
            if (++found>1) return false;
        }
        return found==1;
    }
    private Point relocateMarker(int caster,Point before) {
        if (before==null) return null;
        Point marker=null;
        for (Particle p:particles.values()) {
            if (p.age!=0 || !p.name.equals("wisp_relocate_marker") || p.caster!=caster ||
                    p.origin==null || p.origin.distance(before)>120) continue;
            if (marker!=null) return null;
            marker=p.origin;
        }
        return marker;
    }
    private void relocateLeg(Relocation leg,boolean outbound,int tick,Point after) throws IOException {
        Cast c=leg.cast;
        Point before=actors.previous[c.slot()];
        Entity caster=input.entity(c.source());
        if (before==null || after==null || !relocateEffect(c.source(),c.source())) return;
        Point marker=outbound?relocateMarker(c.source(),before):null;
        if (marker!=null) before=marker;
        int target=-1,targetMask=0;
        Point pa=null,pb=null;
        for (Connection s:connecting.values()) {
            if (!"wisp_tether".equals(s.cast.key()) || s.cast.source()!=c.source() || s.targetSlot<0 ||
                    s.targetSlot==c.slot() || !relocateEffect(c.source(),s.target)) continue;
            Entity ally=input.entity(s.target);
            if (!awake(ally) || input.slot(s.target)!=s.targetSlot ||
                    integer(n(ally,"m_iTeamNum"),0)!=integer(n(caster,"m_iTeamNum"),-1)) continue;
            Point prior=actors.previous[s.targetSlot],next=position(ally);
            // The recipient's own full-handle arrival effect and tether
            // both have to agree with a position discontinuity this tick.
            // A nearby ally's own TP scroll has neither Relocate arrival proof.
            if (prior==null || next==null || prior.distance(next)<24 ||
                    prior.distance(before)>1300 || next.distance(after)>240) continue;
            if (target>=0) {target=-1;targetMask=0;pa=null;pb=null;break;}
            target=s.targetSlot;targetMask=input.mask(ally);pa=prior;pb=next;
        }
        if (outbound) {
            leg.departure=before;leg.arrival=after;
            leg.awayMask=input.mask(caster);
        }
        if (before.distance(after)>=2) {
            leg.phase(input.now,input.now+1,outbound?1:3,before,after,tick,0,input.mask(caster),target,targetMask,pa,pb);
            actors.paths[c.slot()].at(input.now,after,input.mask(caster),true);
            if (target>=0) actors.paths[target].at(input.now,pb,targetMask,true);
        }
    }
    private void updateRelocates(int tick) throws IOException {
        if (!rules.enabled(RELOCATE)) return;
        for (var it=relocating.values().iterator();it.hasNext();) {
            Relocation leg=it.next();
            Cast c=leg.cast;
            Entity caster=input.entity(c.source());
            if (input.slot(c.source())!=c.slot() || !awake(caster) || tablesIn.deleted.contains(c.source())) {
                leg.stop(input.now);it.remove();continue;
            }
            if (leg.away>=0) {
                if (tablesIn.endedMods.contains(leg.awaySerial)) {
                    // Death, reset, or expiry alone cannot produce an arrow.
                    relocateLeg(leg,false,tick,position(caster));
                    leg.stop(input.now);it.remove();
                }
                continue;
            }
            if (!tablesIn.endedMods.contains(leg.prep)) continue;
            leg.stop(input.now);
            Modifier returned=null;
            for (Modifier m:tablesIn.pendingMods) {
                if (!m.name().equals(RELOCATE_AWAY) || !relocateSelf(m,c) || tablesIn.endedMods.contains(m.serial())) continue;
                if (returned!=null) {returned=null;break;}
                returned=m;
            }
            if (returned==null || !relocateEffect(c.source(),c.source())) {it.remove();continue;}
            leg.away=input.now;leg.awaySerial=returned.serial();leg.awayTick=tick;
            relocateLeg(leg,true,tick,position(caster));
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (!m.name().equals(RELOCATE_PREP) || m.duration()<=0 || m.duration()>10000 ||
                    tablesIn.endedMods.contains(m.serial())) continue;
            Cast c=castIndex.byAbility.get(m.ability());
            if (c==null || !RELOCATE.equals(c.key()) || c.slot()<0 || c.tick()!=tick ||
                    !relocateSelf(m,c) || !awake(input.entity(c.source())) || relocating.containsKey(c.source())) continue;
            relocating.put(c.source(),new Relocation(c,m,tick,relocateDestination(c)));
        }
    }

    private static final String MEDUSA_SNAKE="medusa_mystic_snake", MEDUSA_COUNTER="medusa_cold_blooded";
    private static final String MEDUSA_STONE="modifier_medusa_stone_gaze_stone";
    private final class SnakeSequence {
        final Cast activeCast;
        final int owner, slot;
        final List<Tracking> legs=new ArrayList<>();
        boolean confirmed;
        SnakeSequence(Cast cast,int owner,int slot,boolean confirmed) {
            activeCast=cast;this.owner=owner;this.slot=slot;this.confirmed=confirmed;
        }
        String key() {return activeCast==null&&confirmed?MEDUSA_COUNTER:MEDUSA_SNAKE;}
        void confirm() {
            if (activeCast!=null || confirmed) return;
            confirmed=true;
            for (Tracking t:legs) {
                t.name=journal.key(MEDUSA_COUNTER);
                if (t.emitted!=null) t.emitted[2]=t.name;
            }
        }
    }
    private record SnakeHop(Tracking track, SnakeSequence sequence) {}
    private record SnakeArrival(SnakeHop previous, SnakeSequence sequence) {}
    private final List<SnakeHop> snakeHops=new ArrayList<>();

    private static boolean returningSnake(Launch l) {return l.resource().endsWith("_return");}
    private boolean snakeParticle(Launch l) {
        return !l.attack() && l.resource().startsWith("medusa_") &&
            (l.resource().endsWith("_projectile") || l.resource().endsWith("_projectile_return"));
    }
    private boolean counterLink(SnakeHop h,Launch next) {
        Launch before=h.track.launch;
        // A retarget packet has the same launch speed; a real hit then
        // returns with one speed step. Full endpoint handles are mandatory.
        return before.ability()==next.ability() && before.target()==next.source() &&
            (returningSnake(next)?next.target()==h.sequence.owner && next.speed()==before.speed()+200:
             next.target()!=h.sequence.owner && next.speed()==before.speed());
    }
    private boolean directSnakeTrigger(Launch l) {
        for (Cast c:castIndex.recent) if (c.source()==l.target() && c.target()==l.source() &&
                c.time()<=input.now+70 && c.time()>=input.now-3500 && good(c.ability())) return true;
        return false;
    }
    private boolean medusaShardStone(Modifier m) {
        if (!MEDUSA_STONE.equals(m.name()) || m.duration()<1 || m.duration()>1000) return false;
        // Retained ActiveModifiers prove actual impact, not position or a
        // guessed countdown. A same-packet return distinguishes this from
        // the identical modifier emitted by the normal ultimate.
        SnakeHop proof=null;
        for (SnakeHop h:snakeHops) {
            if (h.sequence.activeCast!=null || h.sequence.owner!=m.caster() ||
                    h.track.launch.target()!=m.parent() || input.now-h.track.from>3500) continue;
            for (Launch next:launchData.launches) if (snakeParticle(next) && returningSnake(next) && counterLink(h,next)) {
                if (proof!=null) return false;
                proof=h;
            }
        }
        if (proof==null) return false;
        proof.sequence.confirm();
        return true;
    }
    private SnakeArrival medusaSnake(Launch l,String k) {
        if (!MEDUSA_SNAKE.equals(k) || !rules.enabled(k) || l.attack()) return null;
        int j=input.slot(l.source());
        if (j>=0 && input.sameSource("medusa",input.entity(l.source()))) {
            int owner=l.source();
            if (returningSnake(l)) return null;
            // Match an active cast on the same button. An automatic
            // projectile uses that button too, but produces no active cast.
            Cast c=castIndex.closest(k,owner,l.ability(),70);
            if (c!=null && Math.abs(c.time()-input.now)<=70 && c.ability()==l.ability() &&
                    (!good(c.target()) || c.target()==l.target()))
                return new SnakeArrival(null,new SnakeSequence(c,owner,j,false));
            if (!rules.enabled(MEDUSA_COUNTER) || !snakeParticle(l) ||
                    integer(n(input.entity(l.target()),"m_iTeamNum"),0)==integer(n(input.entity(owner),"m_iTeamNum"),0) ||
                    !game.hasUpgrade(owner,false)) return null;
            return new SnakeArrival(null,new SnakeSequence(null,owner,j,directSnakeTrigger(l)));
        }
        SnakeHop prior=null;
        for (SnakeHop h:snakeHops) {
            Launch before=h.track.launch;
            if (before.ability()!=l.ability() || before.target()!=l.source()) continue;
            if (h.sequence.activeCast==null) {
                if (!snakeParticle(l) || !counterLink(h,l)) continue;
            } else if (l.speed()!=before.speed()+200 || returningSnake(l)!=(l.target()==h.sequence.owner)) continue;
            if (prior!=null) return null;
            prior=h;
        }
        return prior==null?null:new SnakeArrival(prior,prior.sequence);
    }

    private static final String WD_DEATH_WARD="witch_doctor_death_ward", WD_SWITCHEROO="witch_doctor_voodoo_switcheroo";
    private static final String WD_WARD_UNIT="npc_dota_witch_doctor_death_ward";
    private record WardFlight(Cast cast,int ward,int prior) {}
    private final Map<Integer,WardFlight> wardFlightOrigins=new HashMap<>();
    private final List<Tracking> wardTrail=new ArrayList<>();

    private boolean canonicalDeathWard(Entity unit) {
        return WD_WARD_UNIT.equals(game.unitName(unit));
    }
    private boolean witchDoctor(int j) {
        return j>=0&&j<game.count()&&"witch_doctor".equals(game.heroName(j));
    }
    private void registerWardFlightOrigin(Entity ward,int tick) {
        if (!canonicalDeathWard(ward)) return;
        int j=input.ownerSlot(ward);
        if (!witchDoctor(j)) return;
        int owner=handle(game.hero(j));
        Cast observed=null;
        for (Cast c:castIndex.recent) {
            if (c.slot()!=j || c.source()!=owner || Math.abs(c.tick()-tick)>1 || !rules.enabled(c.key()) ||
                    !WD_DEATH_WARD.equals(c.key()) && !WD_SWITCHEROO.equals(c.key())) continue;
            if (observed!=null) return;
            observed=c;
        }
        if (observed!=null) wardFlightOrigins.put(ward.getHandle(),new WardFlight(observed,ward.getHandle(),0));
    }
    private WardFlight wardShot(Launch l) {
        if (!l.attack()) return null;
        WardFlight evidence=wardFlightOrigins.get(l.source());
        if (evidence!=null) return evidence;
        // Existing exact summon binding is enough for an ordinary ward
        // even if its initial appearance did not align to the cast packet.
        Area summon=active.get(l.source());
        if (summon==null || !WD_DEATH_WARD.equals(summon.cast.key()) ||
                !witchDoctor(summon.cast.slot()) || !rules.enabled(WD_DEATH_WARD) ||
                !canonicalDeathWard(input.entity(l.source()))) return null;
        return new WardFlight(summon.cast,l.source(),0);
    }

    private boolean nativeWardBounce(Launch l) {
        return !l.attack() && l.origin()!=null && !good(l.source()) &&
            l.resource().equals("witchdoctor_ward_attack") && rules.enabled(WD_DEATH_WARD);
    }
    private Tracking wardPredecessor(Launch l) {
        if (!nativeWardBounce(l)) return null;
        Tracking found=null;
        for (Tracking old:wardTrail) {
            if (!old.launch.resource().equals(l.resource()) || old.launch.target()==l.target() ||
                    old.ward==null || (old.ward.cast.flags()&2)==0) continue;
            Point target=position(input.entity(old.launch.target()));
            // Source-location packets carry a point rather than a caster
            // handle. Require agreement with the PRECEDING target, as well
            // as the timing/position of that independently recorded shot.
            // Never select an enemy by its proximity to the original ward.
            if (target==null || l.origin().distance(target)>42 ||
                    (old.emitted!=null && Math.abs(input.now-(int)old.emitted[1])>170) ||
                    l.origin().distance(old.pos)>old.launch.speed()*.14f+16) continue;
            if (found!=null) return null;
            found=old;
        }
        return found;
    }

    private Number lastEnchAttack;
    private int lastEnchSource;
    private final Deque<Tracking> enchArrivals=new ArrayDeque<>();
    private static boolean impetusShot(Launch l) {
        return l.attack() && (IMPETUS.equals(l.resource()) || l.resource().startsWith("ench_impetus"));
    }
    // Sproink fires Impetus halfway through its native hop. An extra
    // packet of delay is possible. Accept it only if the ordinary attack
    // clock still belongs to the preceding shot from the same full handle.
    private Cast hopShot(Launch shot) {
        Number attack=n(input.entity(shot.source()),"m_flLastAttackTime");
        boolean extra=lastEnchSource==shot.source() && attack!=null && attack.equals(lastEnchAttack);
        lastEnchAttack=attack;lastEnchSource=shot.source();
        if (!impetusShot(shot) || !rules.enabled(HOP)) return null;
        for (ArcMotion a:arcs.values()) if (a.stage==5 && a.cast.source()==shot.source() &&
                a.mod.duration()>0) {
            int delay=input.now-a.start-a.mod.duration()/2;
            if (delay< -35 || delay>(extra?68:35)) return null;
            // An ordinary projectile can leave with the two bonus ones.
            // Do not guess which two are the extra attacks in that case.
            int count=0;
            for (Launch l:launchData.launches) if (l.attack() && l.source()==shot.source() &&
                    impetusShot(l) && ++count>2) return null;
            return a.cast;
        }
        return null;
    }
    private void hopHit(Log l,int actor,int victim,Point point,Object[] hit) throws IOException {
        Tracking only=null;
        for (Tracking tr:tracking.values()) if (impetusShot(tr.launch) && tr.actor==actor &&
                tr.launch.target()==victim && tr.launch.source()==handle(game.hero(actor)) &&
                tr.impact<0 && tr.from<l.time() && tr.pos.distance(point)<=tr.launch.speed()*.2) {
            if (only!=null) return;
            only=tr;
        }
        // A combat event can arrive in the next packet with the exact
        // timestamp of an already closed flight. Never revive a dodge.
        for (Tracking tr:enchArrivals) if (tr.actor==actor && tr.launch.target()==victim &&
                tr.launch.source()==handle(game.hero(actor)) && (int)tr.emitted[1]==l.time() &&
                tr.impact<0 && tr.pos.distance(point)<=tr.launch.speed()*.2) {
            if (only!=null) return;
            only=tr;
        }
        if (only==null || only.castId<0 || !journal.casts.get(only.castId)[1].equals(journal.key(HOP))) return;
        only.impact=l.time();
        if (only.emitted!=null) only.emitted[15]=4;
        else only.path.at(l.time(),point,input.mask(input.entity(victim)),false);
        hit[13]=only.castId;
    }
    private final Deque<Tracking> vsArrivals=new ArrayDeque<>();
    private boolean vengeBolt(Tracking r) {
        return r.castId>=0&&!r.launch.attack()&&Objects.equals(journal.names.get(VS_MISSILE),r.name);
    }
    private Tracking vengePivot(Launch l,Point p) {
        Tracking result=null;
        for (Tracking r:tracking.values()) {
            if (!vengeBolt(r)||r.launch.target()!=l.source()||r.launch.source()==l.source()||
                    r.launch.ability()!=l.ability()||input.now-r.last>100||r.pos.distance(p)>r.launch.speed()*.12) continue;
            Object[] c=journal.casts.get(r.castId);
            if ((int)c[5]!=r.launch.source()||(int)c[6]!=l.ability() || (int)c[7]!=l.source()) continue;
            if (result!=null) return null;
            result=r;
        }
        for (Tracking r:vsArrivals) {
            if (r.launch.target()!=l.source()||r.launch.source()==l.source()||r.launch.ability()!=l.ability()||
                    input.now-(int)r.emitted[1]>100||r.pos.distance(p)>r.launch.speed()*.12) continue;
            Object[] c=journal.casts.get(r.castId);
            if ((int)c[5]!=r.launch.source()||(int)c[6]!=l.ability() || (int)c[7]!=l.source()) continue;
            if (result!=null) return null;
            result=r;
        }
        return result;
    }
    private void startTracking(Launch l) throws IOException {
        Entity source=input.entity(l.source()), dest=input.entity(l.target());
        Point p=l.origin()!=null ? l.origin() : position(source);
        String k=input.spell(input.entity(l.ability()));
        boolean spark=!l.attack() && p==null && "arc_warden_spark_wraith".equals(k) && rules.enabled(k);
        if (spark) p=tablesIn.removedThinkers.get(l.source());
        if (!l.attack() && source==null && p==null && rules.attack(k,l.resource(),l.speed()))
            p=removedWisps.get(l.source());
        if (dest==null || p==null || position(dest)==null) {journal.note("missingEndpoints");return;}
        int actor=input.slot(l.source()),target=input.slot(l.target());
        DazzleProjection projection=dazzleSpirit(l.source());
        if (projection!=null) {
            if ("dazzle_nothl_voyage_soul_ride".equals(l.resource())) return; // rendered as the matched return phase
            if (projection.phase==0) actor=projection.actor;
        }
        Cast c=null;
        Tracking vengePivot=VS_MISSILE.equals(k)&&rules.enabled(k)?vengePivot(l,p):null;
        SnakeArrival snake=null;
        WardFlight ward=wardShot(l);
        Tracking previousWard=wardPredecessor(l);
        if (previousWard!=null) ward=new WardFlight(previousWard.ward.cast,previousWard.ward.ward,previousWard.launch.id());
        if (ward!=null) {
            c=ward.cast;k=c.key();actor=c.slot();
        } else if (nativeWardBounce(l)) {
            // No unique predecessor. The recorded origin and recipient
            // still describe a real projectile; do not attach it to a
            // guessed caster, ward, or earlier cast.
            k=WD_DEATH_WARD;
        } else if (vengePivot!=null) {
            c=castIndex.recent.stream().filter(r->r.id()==vengePivot.castId).findFirst().orElse(null);
            if (c!=null) actor=c.slot();
        } else if (!l.attack()) {
            String bounce=l.origin()!=null && l.source()==0 && l.ability()==0
                ? rules.talentFlight(l.resource(),l.speed(),castIndex.talents.values()) : null;
            snake=medusaSnake(l,k);
            if (snake!=null) {
                c=snake.sequence.activeCast;
                k=snake.sequence.key();
                actor=snake.sequence.slot;
            } else if (spark) {
                // Multiple traps from the same hero may be active. Match
                // the emitting thinker, never the most recent placement.
                Area wraith=active.get(l.source());
                if (wraith!=null && wraith.cast.key().equals(k) && wraith.cast.ability()==l.ability()) {
                    c=wraith.cast;
                    actor=c.slot();
                }
            } else if (bounce!=null) {
                // The talent identifies the effect, not a particular
                // active cast or the hero who owned the previous target.
                k=bounce;
            } else if (STEAL.equals(k) && rules.enabled(STEAL)) {
                // This tracking shot flies from the victim back to Rubick.
                Cast request=castIndex.byAbility.get(l.ability());
                if (request!=null && request.source()==l.target() && request.target()==l.source() &&
                        request.tick()==input.packetTick && STEAL.equals(request.key())) {
                    c=request;actor=request.slot();
                }
            } else if (anonymousEcho(l)) {
                c=falconEcho(l);
            } else if ("grimstroke_ink_creature".equals(k) && rules.enabled(k)) {
                // A surviving Phantom returns from its own entity to its
                // caster. It does not launch again from the hero.
                Area phantom=active.get(l.source());
                // Soulbind can give a secondary phantom its own ability
                // handle. Preserve it in the launch and verify the exact
                // originating phantom, spell name and return target.
                if (phantom!=null && good(l.ability()) && k.equals(phantom.cast.key()) &&
                        l.target()==phantom.cast.source()) c=phantom.cast;
            } else if (k!=null) c=castIndex.closest(k,l.source(),l.ability(),3500);
            else if (l.origin()!=null && l.resource().startsWith("necrolyte_pulse_") &&
                    rules.enabled("necrolyte_death_seeker")) c=seekerAt(p);
            else if (source!=null && l.resource().equals("siren_net_projectile") && rules.enabled("naga_siren_ensnare"))
                c=netCopy(l,source);
            else c=matchResource(l.resource(),l.source(),6000);
            // Net copies originate on different units. Preserve their
            // handles, never let a visual replica prove the hero's hit.
            if (c!=null) {k=c.key();if (!good(l.source()) || l.source()==c.source()) actor=c.slot();}
            if (k==null) k=rules.linear(l.resource());
            if (k==null) {journal.unknown("trackingNoSpell",l.resource(),game.unitName(source));return;}
        } else if (actor<0) return;
        else if ("hero_snapfire_shells_projectile".equals(l.resource())) k="snapfire_lil_shredder";
        else if ("enchantress".equals(game.heroName(actor))) {
            Cast hop=hopShot(l);
            if (hop!=null && target>=0) {c=hop;k=IMPETUS;}
        }
        int vis=input.mask(source)&input.mask(dest);
        if (tracking.size()>4096 || tracking.containsKey(l.id())) {journal.note("trackingReuse");return;}
        // A targeted projectile with the very same ability and actor is
        // stronger evidence than an order, including a missing log target.
        if (c!=null && !good(c.target()) && l.source()==c.source() && l.ability()==c.ability()
                && Math.abs(c.time()-input.now)<=70 && good(l.ability())) {
            Object[] row=journal.casts.get(c.id());
            if ((int)row[16]==0) {
                Point aim=position(dest);
                row[3]=target;row[7]=l.target();row[16]=BattleRules.PROJECTILE;
                row[17]=x(aim);row[18]=y(aim);row[19]=Math.max(c.time(),input.now);
            } else if ((int)row[7]!=l.target()) {
                row[3]=-1;row[7]=0;row[16]=-1;row[17]=0;row[18]=0;
            }
        }
        // Secondary shards have a native launch location but no source
        // entity. Check vision at both the actual pivot and destination.
        boolean split=c!=null && SPLINTER.equals(k) && !l.attack() && c.slot()==actor;
        if (split && l.source()==0 && l.origin()!=null && good(c.target()))
            vis=input.mask(input.entity(c.target()))&input.mask(dest);
        Tracking track=new Tracking(l,p,actor,target,c==null?-1:c.id(),journal.key(k),vis);
        if (split) track.splitRadius=500+areaBonus(c)+(castIndex.talents.getOrDefault(c.source(),Set.of())
            .contains("special_bonus_unique_winter_wyvern_2")?175:0);
        track.ward=ward;
        tracking.put(l.id(),track);
        if (vengePivot!=null&&c!=null) {
            tracking.remove(vengePivot.launch.id(),vengePivot);
            vengePivot.nativeArrival(p,input.mask(source));
            vsArrivals.remove(vengePivot);
        }
        if (previousWard!=null) {
            tracking.remove(previousWard.launch.id(),previousWard);
            previousWard.nativeArrival(p,input.mask(input.entity(previousWard.launch.target())));
            wardTrail.remove(previousWard);
        }
        if (ward!=null && wardTrail.size()<256) wardTrail.add(track);
        if (snake!=null) {
            if (snake.previous!=null) {
                Tracking old=snake.previous.track;
                tracking.remove(old.launch.id(),old);
                old.nativeArrival(p,input.mask(source));
                snakeHops.remove(snake.previous);
            }
            if (snake.sequence.activeCast==null) snake.sequence.legs.add(track);
            if (!returningSnake(l) && snakeHops.size()<32) snakeHops.add(new SnakeHop(track,snake.sequence));
        }
    }
    private Cast lineCast(Linear l) {
        String k=rules.linear(l.resource());
        if (RM_DAGGER.equals(k)) {
            Cast direct=castIndex.closest(k,l.source(),0,100);
            return direct!=null && Math.abs(direct.time()-input.now)<=70 && l.distance()>=1500?direct:null;
        }
        if ("tinker_march_of_the_machines".equals(k)) {
            // Rearm can create overlapping marches. Every machine starts
            // on the back edge of its own square and crosses the full span.
            // Project that edge onto the reported direction, then check
            // the caster-to-centre direction independently.
            Cast found=null;
            double v=Math.hypot(l.vx(),l.vy()),r=l.distance()/2;
            if (!(v>0 && r>0)) return null;
            for (Area z:active.values()) {
                Cast c=z.cast;
                if (!c.key().equals(k) || c.source()!=l.source() || z.center==null || c.origin()==null) continue;
                double dx=z.center.x()-l.origin().x(),dy=z.center.y()-l.origin().y();
                double ux=z.center.x()-c.origin().x(),uy=z.center.y()-c.origin().y();
                if (Math.abs((dx*l.vx()+dy*l.vy())/v-r)>1 || Math.abs(dx*l.vy()-dy*l.vx())/v>r+1 ||
                        (ux*l.vx()+uy*l.vy())<.99*Math.hypot(ux,uy)*v) continue;
                if (found!=null) return null;
                found=c;
            }
            return found;
        }
        if ("tinker_deploy_turrets".equals(k)) {
            Area turret=active.get(l.source());
            return turret!=null && k.equals(turret.cast.key())?turret.cast:null;
        }
        if ("kunkka_ghostship".equals(k)) {
            Cast c=castIndex.closest(k,l.source(),0,5100);
            return c!=null && (c.flags()&2)!=0?c:null;
        }
        return matchResource(l.resource(),l.source(),3500);
    }
    private record FlameLanding(Cast cast,Point point,int radius) {}
    private final List<Particle> flameStarts=new ArrayList<>();
    private final Map<Integer,FlameLanding> flameLandings=new HashMap<>();
    private void flameLanding(Linear l,Cast c) {
        // CP5 supplies the ground point. The launch distance includes
        // vertical travel, so an extrapolated 2D endpoint can overshoot it.
        for (Particle p:flameStarts) if (p.caster==l.source() &&
                p.axis!=null && p.origin!=null && p.origin.near(l.origin()) && Math.abs(p.rx-Math.hypot(l.vx(),l.vy()))<1) {
            flameLandings.put(l.id(),new FlameLanding(c,p.axis,radius(c)));
            return;
        }
    }
    private void flameImpact(FlameLanding f) throws IOException {
        int proof=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE;
        journal.add(journal.regions,input.now,input.now,f.cast.id(),0,f.point.x(),f.point.y(),f.radius,0,0,proof,input.now,List.of(),List.of(),
            0,input.now,0,0,0,input.now,-1,0,f.radius,input.now,input.now,f.cast.clickError(f.point));
    }
    private void startLine(Linear l) throws IOException {
        // A shard model and a native linear launch share CP0 and velocity.
        // CP5 fixes the ground endpoint independently of the terrain height.
        for (Particle p:grenadeLaunches) if (rules.enabled(GRENADE) && p.caster==l.source() && p.axis!=null &&
                p.origin!=null && p.origin.near(l.origin()) && Math.abs(p.rx-Math.hypot(l.vx(),l.vy()))<1) {
            Cast c=castIndex.closest(GRENADE,l.source(),0,100);
            if (c==null || c.slot()<0 || Math.abs(c.time()-input.now)>100 || Math.abs(p.width-radius(c))>=1 ||
                    !flashes.add(c.id())) return;
            float len=p.origin.distance(p.axis);
            if (len<1) return;
            float scale=p.rx/len;
            linear.put(l.id(),a(c.time(),0,journal.key(GRENADE),c.slot(),-1,2,c.id(),l.source(),0,l.id(),
                p.origin.x(),p.origin.y(),(p.axis.x()-p.origin.x())*scale,(p.axis.y()-p.origin.y())*scale,0,0,len,0,0,0));
            flameLandings.put(l.id(),new FlameLanding(c,p.axis,radius(c)));
            return;
        }
        BoxPop pop=boxProjectile(l);
        Ship ship=ships.get(l.id());
        Cast cast=ship!=null?ship.cast:pop==null?lineCast(l):pop.box.cast;
        String k=pop!=null?RM_DAGGER:cast==null?rules.linear(l.resource()):cast.key();
        if (k==null) {journal.unknown("linearNoSpell",l.resource(),game.unitName(input.entity(l.source())));return;}
        if (RM_DAGGER.equals(k) && pop==null && cast==null && l.distance()<1500) {
            journal.note("ringmasterUnboundShortDagger"); // Don't present a guessed manual cast.
            return;
        }
        int actor=input.slot(l.source());
        if (linear.size()>4096) {journal.note("linearOverflow");return;}
        if (pop!=null) {
            actor=cast.slot();
            if (emittedBoxPops.add(pop)) ringmasterImpact(cast,pop.box.modifier.parent(),pop.point,225+areaBonus(cast),pop.visibility);
        }
        BattleRules.Width width=cast==null?null:rules.width(k,l.distance());
        int bonus=width==null?0:areaBonus(cast);
        if ("invoker_deafening_blast".equals(k)) {
            // FOW radius is an independent corroboration, not itself
            // hit geometry. A different resource or payload keeps a thin trace.
            if (!l.resource().equals("invoker_deafening_blast") || !(Math.abs(l.fowRadius()-(225+bonus))<=1) ||
                    !(Math.abs(l.distance()-(1000+bonus))<=1) ||
                    !(Math.abs(Math.hypot(l.vx(),l.vy())-1100)<=1) ||
                    !(Math.hypot(l.ax(),l.ay())<=1)) width=null;
        }
        boolean mars=MARS_SPEAR.equals(k) && actor>=0 && "mars".equals(game.heroName(actor)) && cast!=null &&
            cast.source()==l.source() && cast.tick()==input.packetTick && rules.enabled(k) && k.equals(l.resource());
        if (MARS_SPEAR.equals(k) && !mars) width=null;
        if (width!=null && ("lion_impale".equals(k) || GALE.equals(k) || mars)
                && !(l.fowRadius()>0 && Math.abs(l.fowRadius()-(width.near()+bonus))<=1))
            width=null;
        if (width!=null && TIDE_GUSH.equals(k)
                && !("tidehunter_gush_upgrade".equals(l.resource()) && l.fowRadius()>0
                    && Math.abs(l.fowRadius()-(width.near()+bonus))<=1))
            width=null;
        int meteorSize=0;
        if (METEOR.equals(k) && l.resource().equals(METEOR) && invokerMeteor(l.source())) {
            meteorSize=meteorRadius(l.source());
            MeteorDrop drop=null;
            for (MeteorDrop q:meteorDrops) {
                int dt=input.now-q.from;
                if (q.caster!=l.source() || dt<1100 || dt>1500 || q.point.distance(l.origin())>1) continue;
                if (drop!=null) {drop=null;break;}
                drop=q;
            }
            if (drop!=null && cast!=null && Math.abs(drop.from-cast.time())<=100 && cast.source()==l.source()) {
                meteorDrops.remove(drop);
                meteorSize=drop.radius;
                int from=Math.max(drop.from,cast.time());
                // Reuse the terminal-region contract: show the warning
                // until radiusAt, then a short impact at that same point.
                Area ring=new Area(cast,0,drop.id,from,0,drop.point,
                    BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.WARNING|BattleRules.TERMINAL);
                ring.radius=meteorSize;
                ring.activated=ring.radiusAt=input.now;
                ring.finish(input.now);
            }
        }
        Object[] line=a(input.now,0,journal.key(k),actor,-1,2,cast==null?-1:cast.id(),l.source(),0,l.id(),
                l.origin().x(),l.origin().y(),l.vx(),l.vy(),l.ax(),l.ay(),l.distance(),l.maxSpeed(),
                width==null?meteorSize:width.near()+bonus,width==null?meteorSize:width.far()+bonus);
        if (MAG_WAVE.equals(k) && MAG_WAVE.equals(l.resource()) && nativeMagnus(cast) && cast.source()==l.source()) {
            int radius=200+areaBonus(cast);
            if (Math.abs(radius-l.fowRadius())<1) line[18]=line[19]=radius;
        }
        if (mars && Math.abs(cast.time()-input.now)<=70) line[0]=cast.time();
        if (cast!=null && TIDAL.equals(k) && cast.source()==l.source() && rules.enabled(k) &&
                "kunkka_shard_tidal_wave".equals(l.resource()) && Math.abs(l.distance()-1800)<1 &&
                Math.abs(Math.hypot(l.vx(),l.vy())-700)<1) {
            int radius=750+kunkkaBonus(cast);
            if (Math.abs(radius-l.fowRadius())<1) line[18]=line[19]=radius;
        }
        if (cast!=null && CHAKRAM.equals(k) && rules.enabled(k)) {
            if (!launchData.stops.contains(l.id())) line[0]=Math.min(input.now,cast.time());
            line[18]=line[19]=radius(cast);
        }
        if (pop!=null) {
            line=Arrays.copyOf(line,21);
            line[20]=RM_BOX_DAGGER;
        }
        flameLandings.remove(l.id());
        if (cast!=null && FLAMEBREAK.equals(k) && cast.source()==l.source() && rules.enabled(k))
            flameLanding(l,cast);
        if (linear.put(l.id(),line)!=null)
            journal.note("linearReuse");
    }
    private void updateFlights() throws IOException {
        while (!enchArrivals.isEmpty() && input.now-(int)enchArrivals.peekFirst().emitted[1]>80) enchArrivals.removeFirst();
        while (!vsArrivals.isEmpty() && input.now-(int)vsArrivals.peekFirst().emitted[1]>100) vsArrivals.removeFirst();
        for (Iterator<Tracking> it=tracking.values().iterator();it.hasNext();) if (it.next().update()) it.remove();
        wardTrail.removeIf(f->input.now-f.from>3000 || f.emitted!=null&&input.now-(int)f.emitted[1]>170);
        snakeHops.removeIf(h->input.now-h.track.from>3500);
        for (Modifier m:tablesIn.pendingMods) if (MEDUSA_STONE.equals(m.name())) medusaShardStone(m);
        for (Launch l:launchData.launches) if (!movementMarkers.contains(l)&&!mirrors.containsKey(l.source())) startTracking(l);
        movementMarkers.clear();
        meteorDrops.removeIf(q->input.now-q.from>1500);
        for (Linear l:launchData.starts) startLine(l);
        if (!linear.isEmpty() && journal.names.containsKey(MARS_SPEAR) && rules.enabled(MARS_SPEAR)) marsSpearHits();
        for (int h:launchData.stops) {
            Object[] row=linear.remove(h);
            Ship ship=ships.remove(h);
            FlameLanding landing=flameLandings.remove(h);
            if (row!=null && landing!=null && GRENADE.equals(landing.cast.key())) {
                int at=Math.max(landing.cast.time(),input.now);
                // The packet clock can be a tick ahead or behind the
                // damage clock. Keep this single impact on the hit frame.
                for (int i=journal.hits.size()-1;i>=0;i--) {
                    Object[] hit=journal.hits.get(i);
                    if ((int)hit[7]!=game.previousTick()) break;
                    if (hit[1].equals(row[2]) && hit[2].equals(row[3]) && Math.abs((int)hit[0]-input.now)<=70) {
                        at=Math.max(landing.cast.time(),(int)hit[0]);
                        break;
                    }
                }
                row[1]=at;
                journal.add(journal.flights,row);
                int flags=BattleRules.INSTANT|BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE;
                journal.add(journal.regions,at,at,landing.cast.id(),0,landing.point.x(),landing.point.y(),landing.radius,0,0,
                    flags,at,List.of(),List.of(),0,at,0,0,0,at,-1,landing.radius,landing.radius,input.now,input.now,
                    landing.cast.clickError(landing.point));
            } else if (row!=null && (int)row[0]<=input.now) {
                // A same-tick destroy still proves a launch. A zero length
                // interval must not invent visible travel or a hit.
                row[1]=chakramTurns.getOrDefault((int)row[6],input.now);
                if (row[2].equals(journal.names.get(MARS_SPEAR)) && rules.enabled(MARS_SPEAR)) marsSpearImpact(row);
                journal.add(journal.flights,row);
                if (ship!=null && ship.cast.id()==(int)row[6]) shipImpact(ship,h);
                if (landing!=null) flameImpact(landing);
                tuskWall(row);
            }
        }
        marsImpacts.clear();endedBurns.clear();
        launchData.dodges.clear();launchData.launches.clear();launchData.starts.clear();launchData.stops.clear();flameStarts.clear();
        grenadeLaunches.clear();
    }

    /** Successful cast plus adjacent complete entity packets. The point
     * on the cast row is often already post-rewind, and a 5 s old sampled
     * path is not evidence of where the server actually placed the hero. */
    private void weaverRewind(Cast c,Log l,int recipient) throws IOException {
        if (!rules.enabled(c.key()) || c.slot()<0 || !"weaver".equals(game.heroName(c.slot())) ||
                (c.flags()&(1|32|128|256))!=0 || Math.abs(c.time()-input.now)>70) return;
        boolean ally=WEAVER_ALLY.equals(c.key());
        int j=ally?recipient:c.slot();
        if (j<0 || ally&&(!l.realTarget() || c.slot()==j || !good(c.target()) ||
                (c.flags()&2)==0 || !Objects.equals(game.team(c.slot()),game.team(j)))) return;
        Entity unit=game.hero(j);
        int h=handle(unit);
        if (!good(h) || ally&&h!=c.target() || h!=actors.previousHeroHandle[j] ||
                !actors.previousHeroAlive[j] || integer(n(unit,"m_iHealth"),0)<=0) return;
        Point from=actors.previous[j],to=position(unit);
        if (from==null || to==null) return;
        int at=Math.max(input.now,c.time());
        // Even a stationary use can restore vitals. Preserve the witnessed
        // landing but leave the decision to omit a tiny arrow to the viewer.
        journal.add(journal.moves,at,at,c.id(),j,x(from),y(from),x(to),y(to),actors.previousHeroMask[j]&input.mask(unit));
        if (from.distance(to)>=48) actors.instantCuts.add(j);
    }
    private static final String BALL="storm_spirit_ball_lightning", BALL_MOD="modifier_"+BALL,
        VORTEX="storm_spirit_electric_vortex", VORTEX_PULL="modifier_"+VORTEX+"_pull",
        REMNANT="storm_spirit_static_remnant", REMNANT_THINKER="modifier_"+REMNANT+"_thinker",
        REMNANT_UNIT="npc_dota_stormspirit_remnant";
    private static final int REMNANT_SOUND=1514823966, VORTEX_SOUND=2069496485;
    private record StormMove(Modifier mod,Motion move,Object[] link) {}
    private final Map<Integer,StormMove> stormMoves=new LinkedHashMap<>();
    private final Map<String,Integer> stormStarts=new HashMap<>(),stormEnds=new HashMap<>();
    private final Map<Integer,Point> vortexSounds=new HashMap<>(),remnantSounds=new HashMap<>();
    private final Set<Integer> remnantBursts=new HashSet<>();
    private final Map<String,Integer> remnantDamageTime=new HashMap<>();

    private void clearStormPacket() {
        stormStarts.clear();stormEnds.clear();vortexSounds.clear();
        remnantSounds.clear();remnantBursts.clear();remnantDamageTime.clear();
    }
    private void stormSound(skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
        if (!m.hasSourceEntityIndex()) return;
        Point p=soundPoint(m);
        if (p==null) return;
        int i=m.getSourceEntityIndex();
        if (m.getSoundeventHash()==VORTEX_SOUND) {
            int h=handle(input.index(i));
            if (input.slot(h)>=0) vortexSounds.put(h,p);
        } else if (p.near(remnantSounds.put(i,p))) {
            // 7.42 sends one sound on expiry, two at the same point on
            // detonation. The sound index still needs a live full handle.
            remnantBursts.add(i);
        }
    }
    private boolean stormModifier(Modifier m,int tick) throws IOException {
        int actor=input.slot(m.caster()),victim=input.slot(m.parent());
        if (actor<0 || m.isAura()) return false;
        Cast c=castIndex.byAbility.get(m.ability());
        if (!"storm_spirit".equals(game.heroName(actor)) &&
                !(stolenCast(c) && c.source()==m.caster() && (BALL.equals(c.key())||REMNANT.equals(c.key())))) return false;
        if (REMNANT_THINKER.equals(m.name())) {
            Entity e=input.entity(m.parent());
            if (!rules.enabled(REMNANT) || !REMNANT_UNIT.equals(input.definition(e)) ||
                    handle(game.reference(e,"m_hOwnerEntity"))!=m.caster() ||
                    !REMNANT.equals(input.spell(input.entity(m.ability())))) return false;
            // Auto remnants have no cast log. Associate them only with a
            // live native flight and the actual talent, never a previous Q.
            boolean manual=c!=null && c.tick()==tick && c.source()==m.caster() && REMNANT.equals(c.key());
            if (!manual) {
                if (!castIndex.talents.getOrDefault(m.caster(),Set.of()).contains("special_bonus_unique_storm_spirit_4")) return false;
                c=null;
                for (StormMove move:stormMoves.values())
                    if (move.mod.parent()==m.caster() && BALL_MOD.equals(move.mod.name())) c=move.move.cast();
                if (c==null) return false;
            }
            Area z=new Area(c,m.parent(),m.serial(),manual?c.time():input.now,m.duration(),position(e),
                BattleRules.ENTITY|BattleRules.SUMMON|(manual?0:BattleRules.SECONDARY));
            z.bindingName=journal.key(REMNANT_UNIT);
            active.put(m.parent(),z);
            return true;
        }
        boolean flight=BALL_MOD.equals(m.name());
        if (victim<0 || flight!=(m.caster()==m.parent()) || c==null || c.source()!=m.caster() ||
                c.tick()!=tick || !(flight?BALL:VORTEX).equals(c.key()) || !rules.enabled(c.key())) return false;
        int from=Math.max(c.time(),stormStarts.getOrDefault(game.heroName(victim),c.time()));
        int vis=input.mask(input.entity(m.parent()));
        Point origin=flight?c.origin():actors.previous[victim];
        Object[] link=a(from,victim,journal.key(m.name()),actor,m.aura(),m.serial(),m.parent(),m.caster(),
            journal.key(c.key()),-1,m.duration(),m.ability(),vis,c.id());
        journal.add(journal.links,link);
        if (flight && origin!=null) actors.paths[victim].at(from,origin,vis,false);
        stormMoves.put(m.serial(),new StormMove(m,new Motion(c,victim,from,origin,vis,null),link));
        return true;
    }
    private void finishStormPacket() throws IOException {
        for (var it=stormMoves.values().iterator();it.hasNext();) {
            StormMove s=it.next();
            Modifier mod=s.mod;
            Motion m=s.move;
            // The combat-log removal can lead the entity deletion by one
            // packet. The caster may already have walked by that next tick.
            Integer removed=stormEnds.get(game.heroName(m.target()));
            if (removed!=null && removed<=m.start()) removed=null;
            if (removed==null && !tablesIn.endedMods.contains(mod.serial()) && !tablesIn.deleted.contains(mod.parent()) && game.active()) continue;
            it.remove();
            int end=removed!=null?removed:game.active()?input.now:input.now+1;
            s.link[9]=end;
            Entity unit=input.entity(mod.parent());
            Point to=position(unit);
            if (m.from()==null || to==null || end<=m.start() || input.slot(mod.parent())!=m.target()) continue;
            if (BALL.equals(m.cast().key()) && game.active() && end<=input.now+70) actors.paths[m.target()].at(end,to,input.mask(unit),false);
            journal.add(journal.moves,m.start(),end,m.cast().id(),m.target(),x(m.from()),y(m.from()),x(to),y(to),m.visibility());
        }
        if (!remnantSounds.isEmpty()) for (int h:tablesIn.deleted) {
            Area z=active.get(h);
            if (z==null || z.serial<=0 || !tablesIn.endedMods.contains(z.serial) ||
                    !Objects.equals(journal.names.get(REMNANT_UNIT),z.bindingName)) continue;
            int i=h&0x3fff;
            Point point=remnantSounds.get(i);
            // A moving remnant can travel one more sample before deletion.
            // Use the final sound position, not the last sampled location.
            if (point==null || z.lastMask<0 || point.distance(new Point(z.lastX,z.lastY))>45) continue;
            Integer damage=remnantDamageTime.get(game.heroName(z.cast.slot()));
            int at=damage!=null?damage:input.now;
            if (!remnantBursts.contains(i) && !(damage!=null && remnantSounds.size()==1)) {
                journal.note("stormRemnantNoBurst");continue;
            }
            int size=300+areaBonus(z.cast);
            journal.add(journal.regions,at,at,z.cast.id(),h,point.x(),point.y(),size,0,z.lastMask,
                BattleRules.ENTITY|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT|
                (z.evidence&BattleRules.SECONDARY),at,List.of(),List.of(),0,at,z.serial,
                0,0,at,-1,0,size,input.now,input.now,-1,z.bindingName);
        }
    }

    private final Map<MotionStamp,Integer> motionTimes=new HashMap<>();

    private final Map<Integer,Displacement> displacements=new LinkedHashMap<>();
    private void instantPull(Cast c,int j,Point origin,int serial) throws IOException {
        Entity hero=game.hero(j);
        if (!actors.previousHeroAlive[j] || actors.previousHeroHandle[j]!=handle(hero)) return;
        Point from=origin==null?actors.previous[j]:origin,to=position(hero);
        if (from==null || to==null || from.near(to)) return;
        int vision=actors.previousHeroMask[j]&input.mask(hero)&input.mask(game.hero(c.slot()));
        journal.add(journal.moves,c.time(),c.time(),c.id(),j,x(from),y(from),x(to),y(to),vision,handle(hero),0,serial);
        actors.instantCuts.add(j);
    }
    private void displacement(Modifier m,Cast c,int j,int tick,Point origin,boolean instant) throws IOException {
        if (j<0 || c.slot()<0 || m.serial()<=0 || input.slot(m.parent())!=j) return;
        Object[] link=timedLink(m,j,c.slot(),c.key(),tick,c.id());
        if (instant) {
            instantPull(c,j,origin,m.serial());
            return;
        }
        if (c.tick()==tick && (m.name().equals("modifier_magnataur_skewer_movement") ||
                m.name().equals("modifier_magnataur_horn_toss"))) link[0]=c.time();
        Entity hero=game.hero(j);
        if (!actors.previousHeroAlive[j] || actors.previousHeroHandle[j]!=handle(hero)) return;
        Point start=origin;
        if (start==null && SKEWER.equals(c.key())) start=magnusLanding(c,j);
        if (start==null) start=actors.previous[j];
        if (start==null) return;
        int vision=actors.previousHeroMask[j]&input.mask(hero)&input.mask(game.hero(c.slot()));
        displacements.put(m.serial(),new Displacement(m,c,j,start,vision,link));
    }

    private void finishDisplacements() throws IOException {
        for (var it=displacements.values().iterator();it.hasNext();) {
            Displacement d=it.next();
            Modifier m=d.mod();
            int j=d.target(),from=(int)d.link()[0],end=(int)d.link()[9];
            Entity hero=game.hero(j);
            boolean lost=handle(hero)!=m.parent() || !awake(hero) || tablesIn.deleted.contains(m.parent());
            Point to=null;
            if (lost) {
                // Keep the observed prefix of a fatal displacement. A death
                // position or replacement handle must not become its landing.
                if (end<0) {
                    d.link()[9]=end=Math.max(from,input.now);
                    timedMods.remove(m.serial());
                    heroEffects.remove(m.serial(),d.link());
                }
                if (actors.previousHeroAlive[j] && actors.previousHeroHandle[j]==m.parent()) to=actors.previous[j];
            } else if (MAG_WAVE.equals(d.cast().key()) && actors.instantCuts.contains(j) &&
                    actors.previousHeroHandle[j]==m.parent() && actors.previousHeroAlive[j]) {
                // A blink or phase can remove the controller in its launch
                // packet. Its destination belongs to that next skill.
                to=actors.previous[j];
            } else if ("modifier_magnataur_horn_toss".equals(m.name())) {
                to=magnusLanding(d.cast(),j);
                if (to!=null && end<0) end=input.now;
            }
            if (MARS_IMPALE.equals(m.name())) {
                // An impale can linger after a pin, including a lethal one.
                // Keep the raw serial lifetime independent of the motion.
                int stop=marsPinTime(d.cast().slot(),m.caster(),m.ability());
                if (stop<0) for (int id:launchData.stops) {
                    Object[] f=linear.get(id);
                    if (f!=null && (int)f[6]==d.cast().id()) {stop=input.now;break;}
                }
                if (stop>=0 && (end<0 || end>stop)) end=stop;
            }
            if (end<0 && game.active()) continue;
            it.remove();
            if (end<0) end=input.now;
            if (to==null && !lost) to=position(hero);
            if (to==null || end<=from || d.from().near(to)) continue;
            int vis=d.vision()&(lost?actors.previousHeroMask[j]:input.mask(hero))&input.mask(game.hero(d.cast().slot()));
            journal.add(journal.moves,from,end,d.cast().id(),j,x(d.from()),y(d.from()),x(to),y(to),vis,m.parent(),0,m.serial());
        }
    }

    private final Map<Integer,Point> reverseEnds=new HashMap<>();
    private final Map<Integer,Motion> forced=new LinkedHashMap<>();
    private void endMotions(int tick) throws IOException {
        for (var it=forced.entrySet().iterator();it.hasNext();) {
            var entry=it.next();
            Motion m=entry.getValue();
            boolean ended=tablesIn.endedMods.contains(entry.getKey());
            int end=input.now;
            if (TIMBER.equals(m.cast().key())) {
                end=modifierTime(m.target(),tick,"modifier_"+TIMBER,"modifier_remove",ended?input.now:Integer.MIN_VALUE);
                if (entry.getKey()<0) ended=end>=m.start();
            }
            if (!ended && input.now-m.start()<6000) continue;
            it.remove();
            Entity hero=game.hero(m.target());
            Point p=position(hero);
            if (TIDAL.equals(m.cast().key()) && (p==null || !awake(hero) || input.now<=m.start() || m.from().distance(p)>650)) continue;
            if (TIMBER.equals(m.cast().key())) {
                actors.paths[m.target()].speedHint=0;
                if (handle(hero)==m.cast().source() && p!=null && ended) {
                    // A successful arrival can displace the unit from
                    // blocked terrain. A tree-break particle at the same
                    // anchor takes precedence over the resulting gap.
                    boolean interrupted=p.distance(m.requested())>160;
                    if (interrupted) for (Particle tree:particles.values())
                        if (tree.age==1 && "shredder_tree_dmg".equals(tree.name) &&
                                tree.caster==m.cast().source() && m.requested().near(tree.origin)) interrupted=false;
                    if (end>=m.start()) journal.add(journal.moves,m.start(),end,m.cast().id(),m.target(),x(m.from()),y(m.from()),x(p),y(p),
                        m.visibility()&input.mask(hero),x(m.requested()),y(m.requested()),(interrupted?-1:1)*Math.abs(entry.getKey()));
                }
                continue;
            }
            if (ADAPTIVE.equals(m.cast().key())) {
                // The first unstunned packet can include a walking step.
                // Use the last position still under the motion controller.
                if (handle(hero)!=m.cast().target() || input.now<=m.start()) continue;
                p=actors.previous[m.target()];
            }
            if ("faceless_void_time_walk_reverse".equals(m.cast().key())) {
                if (handle(hero)!=m.cast().source() || integer(n(hero,"m_iHealth"),0)<=0) continue;
                Point terminal=reverseEnds.get(entry.getKey());
                // The removal packet can contain a normal movement step.
                // Prefer the actual return destination before that step
                // when either snapshot independently matches its particle.
                if (actors.previous[m.target()]!=null && actors.previous[m.target()].near(m.requested())) p=actors.previous[m.target()];
                else if (terminal!=null && (p==null || !p.near(m.requested()))) p=terminal;
            }
            if ((ES_SMASH.equals(m.cast().key()) || ES_GRIP.equals(m.cast().key()))
                    && actors.previous[m.target()]!=null && p!=null && p.distance(actors.previous[m.target()])>200)
                p=actors.previous[m.target()];
            if (p==null || m.from().distance(p)<1 || !tablesIn.endedMods.contains(entry.getKey())) continue;
            if ((BLIND.equals(m.cast().key())||INNER.equals(m.cast().key())) && (input.now<=m.start() || m.from().distance(p)>650 ||
                    input.slot(handle(hero))!=m.target())) continue;
            if (("snapfire_firesnap_cookie".equals(m.cast().key()) || ES_SMASH.equals(m.cast().key()) || ES_GRIP.equals(m.cast().key())) && input.now<=m.start()) continue;
            journal.add(journal.moves,m.start(),input.now,m.cast().id(),m.target(),x(m.from()),y(m.from()),x(p),y(p),
                m.visibility() & input.mask(hero));
        }
        reverseEnds.clear();
    }
    private record Warning(Point point,int radius,int observed) {}
    private final Map<Integer,Warning> hammerWarnings=new HashMap<>();

    private final Map<Integer,Teleport> tpEnds=new HashMap<>();

    private int pullEnd(int from,Packet first,Packet last,Cast cast) {
        int duration=last.time()-first.time(),normal=BattleCatalog.channel(cast.key(),cast.level());
        // The sampled pause flag can include both transition packets. Use
        // the rules counter when it is available and consistent with elapsed
        // ticks, retaining both raw endpoints for a differential audit.
        int span=last.tick()-first.tick(),paused=last.paused()-first.paused();
        if (first.paused()>=0 && paused>0 && paused<=span) {
            int measured=(int)Math.round((span-paused)*game.tickMs());
            if (Math.abs(measured-duration)<=2*game.tickMs()+1) duration=measured;
        }
        if (normal>0 && Math.abs(duration-normal)<=game.tickMs()+1) duration=normal;
        return from+duration;
    }

    private final Map<Integer,Area> tricksAreas=new HashMap<>();
    private int startTricks(Cast c,int normal) {
        // The cast particle can be at the clicked point while the actual
        // field is displaced by collision resolution. Match CP0 against
        // the phased caster: its same-packet position can be just over
        // four units past CP0. Still require the measured CP1 radius.
        Modifier phase=null,host=null;
        for (Modifier m:tablesIn.pendingMods) if (m.caster()==c.source() && m.ability()==c.ability() && !m.isAura()) {
            if ("modifier_riki_tricks_of_the_trade_phase".equals(m.name()) && m.parent()==c.source() && m.duration()>0)
                phase=m;
            if ("modifier_riki_tricks_of_the_trade_speed".equals(m.name()) && m.parent()!=c.source())
                host=m;
        }
        if (phase==null) return normal;
        actors.instantCuts.add(c.slot());
        boolean follow=host!=null && (c.flags()&2)!=0 && host.parent()==c.target() &&
            Objects.equals(integer(n(input.entity(host.parent()),"m_iTeamNum"),0),game.team(c.slot()));
        if (!follow && (host!=null || good(c.target()) && c.target()!=c.source())) return phase.duration();
        int parent=follow?host.parent():c.source();
        for (Particle p:particles.values()) {
            if (p.age!=0 || p.used || !"riki_tricks".equals(p.name) || p.caster!=c.source() ||
                    p.origin==null || c.origin()==null || p.origin.distance(c.origin())>5) continue;
            int size=rules.size(c.key(),p.name,radius(c),p.rx,p.ry,p.rz);
            if (size<=0) continue;
            int proof=BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL;
            Area z=new Area(c,parent,phase.serial(),c.time(),phase.duration(),p.origin,proof|(follow?BattleRules.FOLLOW:0));
            z.radius=z.expected=size;
            z.measured=p.rx;
            z.residual=Math.round(p.origin.distance(c.origin())*1000);
            z.firstMask=input.mask(input.entity(parent));
            z.peer=follow?host.serial():0;
            tricksAreas.put(c.ability(),z);
            // The generic point-order pass runs later in this packet.
            p.used=true;p.dirty=false;
            break;
        }
        return phase.duration();
    }
    private final Map<Integer,Modifier> shamanChannelTargets=new HashMap<>();
    private final Map<Integer,List<Integer>> shamanChannelTracks=new HashMap<>();
    private static final int SS_SHOCK_PULSE=8192;
    private void sampleShamanTarget(Channel ch) throws IOException {
        Modifier anchor=shamanChannelTargets.get(ch.cast().ability());
        int h=anchor==null?ch.cast().target():anchor.parent();
        if (!good(h) || input.slot(h)>=0 || endedUnit(h)) return;
        Entity target=input.entity(h);
        Point p=position(target);
        if (p==null) return;
        List<Integer> track=shamanChannelTracks.computeIfAbsent(ch.cast().ability(),k->new ArrayList<>());
        int i=track.size()-4, vis=input.mask(target);
        if (i>=0&&track.get(i+1)==p.ix()&&track.get(i+2)==p.iy()&&track.get(i+3)==vis) return;
        journal.point();
        track.add(input.now);track.add(p.ix());track.add(p.iy());track.add(vis);
    }
    private boolean shamanPulse(Log l,int actor) {
        if (actor<0 || !SS_SHACKLES.equals(l.name()) || !rules.enabled(l.name())) return false;
        int origin=handle(game.hero(actor));
        Cast cast=castIndex.closest(SS_SHACKLES,origin,0,6500);
        Channel activeChannel=cast==null?null:openChannels.get(cast.ability());
        if (cast==null||!game.hasUpgrade(origin,true)||l.time()<cast.time()||
                activeChannel==null&&Math.abs(l.time()-cast.time())>70) return false;
        // Periodic drain affects only the bound enemy. Same packet real
        // side hits are Scepter shock, not drain; identify pulses to the
        // bound enemy too when their actual per-target particle appears.
        int victim=l.realTarget()?handle(game.hero(input.slot(l.target()))):0;
        int bound=(int)journal.casts.get(cast.id())[7];
        if (!good(bound)||!good(victim)) return false;
        if (bound!=victim) return true;
        for (Particle p:particles.values()) if ("shadowshaman_ether_shock".equals(p.name)&&p.caster==origin&&
                p.victim==victim && Math.abs(input.now-p.created)<=35) return true;
        return false;
    }
    private final Map<Integer,Channel> openChannels=new LinkedHashMap<>();
    private record SpringRelease(Channel channel,Object[] row,int end,boolean early,int radius) {}
    private final Map<Integer,SpringRelease> springReleases=new HashMap<>();
    private void finishSpring(Channel ch,int end,int handle) throws IOException {
        Cast c=ch.cast();
        int start=ch.packetStart().time();
        if (end<=start) return;
        Cast early=castIndex.closest("monkey_king_primal_spring_early",c.source(),0,70);
        boolean manual=early!=null && Math.abs(early.time()-end)<=70 && early.time()>=start && early.slot()==c.slot();
        boolean launched=false, interrupted=!awake(input.entity(c.source()));
        for (Modifier m:tablesIn.pendingMods) {
            if (m.parent()!=c.source() || tablesIn.endedMods.contains(m.serial())) continue;
            if (m.caster()==c.source() && m.name().equals(LEAP) && !m.isAura()) launched=true;
            else if (BattleRules.control(m.name()) || switch (m.name()) {
                case "modifier_stunned", "modifier_bashed", "modifier_nevermore_requiem_fear",
                     "modifier_monkey_king_unperched_stunned", "modifier_lion_voodoo",
                     "modifier_shadow_shaman_voodoo", "modifier_sheepstick_debuff" -> true;
                default -> false;
            }) interrupted=true;
        }
        // The actual control or death can occur in the same packet as
        // an early command and a one-tick leap. The command alone never
        // proves an outcome; a later landing carries its own evidence time.
        int outcome=interrupted?3:launched && manual?2:0;
        Object[] row=a(start,end,c.id(),ch.normal(),handle,0,0,0,ch.packetStart().tick(),outcome,outcome==0?0:end);
        journal.add(journal.channels,row);
        springReleases.put(c.source(),new SpringRelease(ch,row,end,manual,375+areaBonus(c)));
    }
    private void expireSpringReleases() {
        for (var it=springReleases.values().iterator();it.hasNext();) {
            SpringRelease release=it.next();
            if (input.now-release.end>1800) it.remove();
        }
    }
    private void springLand(Particle p) throws IOException {
        SpringRelease release=springReleases.get(p.caster);
        if (release==null || p.origin==null || p.age>1 || !Float.isFinite(p.springCharge) ||
                p.springCharge<0 || p.springCharge>1.1 || input.now<release.end || input.now-release.end>1800) return;
        Cast c=release.channel.cast();
        // Shard-bound Boundless Strike reuses this very particle. A
        // shot launched after our release belongs to a different move.
        Cast boundless=castIndex.closest("monkey_king_boundless_strike",c.source(),0,1800);
        if (boundless!=null && (boundless.flags()&4)!=0 && boundless.time()>=release.end) {
            springReleases.remove(p.caster);
            return;
        }
        // A confirmed position belongs to the independent landing packet,
        // not the selected destination. The renderer only has a short
        // instantaneous ring; the normal hits/slows are unchanged.
        int currentRadius=375+areaBonus(c);
        if (p.rx!=p.ry || p.rx!=p.rz || (p.rx!=release.radius && p.rx!=currentRadius)) return;
        springReleases.remove(p.caster);
        p.used=true;
        if ((int)release.row[9]==0 || (int)release.row[9]==3) {
            release.row[9]=release.early?2:p.springCharge>=.98f?1:2;
            release.row[10]=input.now;
        }
        int at=input.now;
        int proof=BattleRules.PARTICLE|BattleRules.SPECIAL|BattleRules.SIZE|BattleRules.INSTANT;
        journal.add(journal.regions,at,at,c.id(),0,p.origin.x(),p.origin.y(),(int)p.rx,0,0,proof,at,List.of(),List.of(),
            0,at,0,0,0,at,-1,p.rx,(int)p.rx,input.now,input.now,c.clickError(p.origin));
    }
    private void channelEnd(int handle) throws IOException {
        Channel ch=openChannels.remove(handle);
        if (ch==null) return;
        if (TRICKS.equals(ch.cast().key()) && riki(ch.cast())) {
            // The last slash can leave a particle behind after a cancel.
            Area z=tricksAreas.remove(handle);
            if (z!=null) z.finish(input.now);
            actors.instantCuts.add(ch.cast().slot());
        }
        if (monkeySpring(ch.cast())) {
            finishSpring(ch,input.now,handle);
            return;
        }
        boolean pull="enigma_black_hole".equals(ch.cast().key()) && rules.enabled(ch.cast().key());
        Packet last=pull?input.packet():null;
        int end=pull?pullEnd(ch.start(),ch.packetStart(),last,ch.cast()):input.now;
        if (end<=ch.start()) return;
        if (ch.cast().key().equals("ringmaster_tame_the_beasts") && rules.enabled(ch.cast().key()))
            whipTimes.put(ch.cast().id(),input.now-ch.packetStart().time());
        Point dest=ch.tp()==null?null:ch.tp().destination();
        Warning warning=hammerWarnings.get(ch.cast().id());
        if (warning!=null)
            journal.add(journal.channels,ch.start(),input.now,ch.cast().id(),ch.normal(),handle,warning.point.x(),warning.point.y(),
                warning.radius,warning.observed);
        else if (pull) journal.add(journal.channels,ch.start(),end,ch.cast().id(),ch.normal(),handle,0,0,0,ch.packetStart().time(),input.now,
            last.tick()-ch.packetStart().tick(),ch.packetStart().paused()>=0?last.paused()-ch.packetStart().paused():-1);
        else if (ch.tp()!=null && ch.start()>ch.cast().time())
            journal.add(journal.channels,ch.start(),end,ch.cast().id(),ch.normal(),handle,x(dest),y(dest),
                -2,ch.packetStart().tick(),ch.tp().serial());
        else if (BARRAGE.equals(ch.cast().key()) && rules.enabled(BARRAGE) && ch.cast().click()!=null)
            journal.add(journal.channels,ch.start(),end,ch.cast().id(),ch.normal(),handle,0,0,0,x(ch.cast().click()),y(ch.cast().click()));
        else if (SS_SHACKLES.equals(ch.cast().key())) {
            Modifier anchor=shamanChannelTargets.remove(handle);
            List<Integer> points=shamanChannelTracks.remove(handle);
            journal.add(journal.channels,ch.start(),end,ch.cast().id(),ch.normal(),handle,0,0,0,ch.packetStart().tick(),
                anchor==null?ch.cast().target():anchor.parent(),points==null?List.of():points);
        } else journal.add(journal.channels,ch.start(),end,ch.cast().id(),ch.normal(),handle,x(dest),y(dest));
        if (RETURN_BEAR.equals(ch.cast().key()) && rules.enabled(RETURN_BEAR)) {
            Area z=active.get(ch.cast().source());
            Entity e=input.entity(ch.cast().source());
            Point p=position(e);
            // A full channel can still end in a cancellation. Require
            // both native Return particles on the very same bear. Even
            // very short successful jumps have an observed start and end.
            Point start=null;
            boolean landed=false;
            for (Particle part:particles.values()) if (part.age==0 && part.caster==ch.cast().source()) {
                if ("lone_druid_bear_blink_start".equals(part.name)) start=part.origin;
                if ("lone_druid_bear_blink_end".equals(part.name)) landed=true;
            }
            if (z!=null && z.health!=null && z.from<=ch.start() && z.lastMask>=0 && start!=null &&
                    landed && p!=null && integer(n(e,"m_iHealth"),0)>0)
                journal.add(journal.moves,input.now,input.now,ch.cast().id(),-1,start.ix(),start.iy(),p.ix(),p.iy(),z.lastMask&input.mask(e));
        }
        if (ch.tp()!=null && ch.cast().slot()>=0 && ch.cast().origin()!=null && dest!=null) {
            Entity hero=game.hero(ch.cast().slot());
            Point p=position(hero);
            if (p!=null && p.distance(dest)<300 && ch.cast().origin().distance(p)>300)
                journal.add(journal.moves,input.now,input.now,ch.cast().id(),ch.cast().slot(),x(ch.cast().origin()),y(ch.cast().origin()),x(p),y(p),input.mask(hero));
        }
    }
    // Repeated pauses can separate the tick clock from the combat clock by
    // more than the normal matching window. The last scroll may already
    // have lost m_hCaster, so require the cast, channel change and unique
    // self modifier in one packet, with the full scroll and hero handles.
    private Cast packetTeleport(int id,int tick) {
        Cast c=castIndex.byAbility.get(id);
        Teleport tp=tpEnds.get(id);
        if (c==null || c.tick()!=tick || c.slot()<0 || !c.key().equals("item_tpscroll")
                || c.ability()!=id || !good(id) || input.slot(c.source())!=c.slot()
                || tp==null || tp.normal()<=0 || tp.destination()==null) return null;
        for (Cast other:castIndex.recent)
            if (other!=c && other.tick()==tick && other.ability()==id) return null;
        boolean found=false;
        for (Modifier m:tablesIn.pendingMods) {
            if (m.ability()!=id || !m.name().equals("modifier_teleporting")) continue;
            if (found || m.serial()!=tp.serial() || m.caster()!=c.source() || m.parent()!=c.source()) return null;
            found=true;
        }
        return found?c:null;
    }
    private void updateChannels(int tick) throws IOException {
        for (Entity button:tablesIn.channelChanges.values()) {
            int id=button.getHandle();
            float value=real(n(button,"m_flChannelStartTime"),0);
            if (!(value>0)) {channelEnd(id);continue;}
            String k=input.spell(button);
            if (k==null || ILLUMINATE.equals(k) && rules.enabled(k)) continue;
            Cast c=castIndex.byAbility.get(id);
            if (c==null || !c.key().equals(k) || input.now-c.time()>200)
                c=castIndex.closest(k,handle(game.reference(button,"m_hCaster")),id,200);
            boolean delayed=c==null && k.equals("item_tpscroll");
            if (delayed) c=packetTeleport(id,tick);
            if (c==null) {journal.note("unmatchedChannel");continue;}
            Channel old=openChannels.get(id);
            if (old!=null && old.cast()==c) continue;
            channelEnd(id);
            int normal="monkey_king_primal_spring".equals(k) && !monkeySpring(c)?0:BattleCatalog.channel(k,c.level());
            if (TRICKS.equals(k) && riki(c) && c.tick()==tick) normal=startTricks(c,normal);
            if (GRIP.equals(k) && rules.enabled(k)) {
                // The advertised grip includes spell duration amplification.
                for (Modifier m:tablesIn.pendingMods) if (baneKind(m.name())==2&&m.caster()==c.source()&&
                        m.ability()==id&&m.parent()==c.target()&&m.duration()>0) normal=m.duration();
            }
            if (RETURN_BEAR.equals(k) && rules.enabled(k)) normal=3000;
            String chanMod=BattleRules.channelModifier(k);
            if (chanMod!=null) {
                for (Modifier m:tablesIn.pendingMods) {
                    if (chanMod.equals(m.name()) && m.caster()==c.source() && m.ability()==c.ability() && m.duration()>0) {
                        normal=m.duration();
                        if (SS_SHACKLES.equals(k)) {
                            shamanChannelTargets.put(id,m);
                            Object[] row=journal.casts.get(c.id());
                            row[7]=m.parent();
                            row[3]=input.slot(m.parent());
                            row[16]=(int)row[16]|BattleRules.LOG_TARGET;
                            Point recipient=position(input.entity(m.parent()));
                            row[17]=x(recipient);row[18]=y(recipient);row[19]=Math.max(c.time(),input.now);
                        }
                        break;
                    }
                }
            }
            // TP time can vary with other teleports. A fixed base time is
            // not a promise that this specific channel finishes in 3 seconds.
            Teleport tp=tpEnds.remove(id);
            if (k.equals("item_tpscroll")) normal=tp==null?0:tp.normal();
            // A delayed destination becomes visible on the modifier clock.
            openChannels.put(id,new Channel(delayed||DEATH_WARD.equals(k)&&isWitchDoctorHandle(c.source())?input.now:c.time(),c,normal,tp,input.packet()));
        }
        tablesIn.channelChanges.clear();
        for (int id:new ArrayList<>(openChannels.keySet())) {
            Channel ch=openChannels.get(id);
            if (TRICKS.equals(ch.cast().key())) {
                Area z=tricksAreas.get(id);
                if (z!=null) {
                    if (tablesIn.endedMods.contains(z.serial) || endedUnit(ch.cast().source()) ||
                            z.peer!=0 && (tablesIn.endedMods.contains(z.peer) || endedUnit(z.parent))) {
                        channelEnd(id);continue;
                    }
                    if (z.peer!=0) z.sample();
                }
            }
            if (SS_SHACKLES.equals(ch.cast().key())) {
                Modifier anchor=shamanChannelTargets.get(id);
                if (endedUnit(ch.cast().source()) || anchor!=null &&
                        (tablesIn.endedMods.contains(anchor.serial())||endedUnit(anchor.parent())) ||
                        anchor==null&&good(ch.cast().target())&&endedUnit(ch.cast().target())) {
                    channelEnd(id);continue;
                }
                sampleShamanTarget(ch);
            }
            if (RETURN_BEAR.equals(ch.cast().key()) && endedUnit(ch.cast().source()) ||
                    ch.tp()!=null && tablesIn.endedMods.contains(ch.tp().serial()) ||
                    (monkeySpring(ch.cast()) || DEATH_WARD.equals(ch.cast().key())&&isWitchDoctorHandle(ch.cast().source())) &&
                        !awake(input.entity(ch.cast().source()))) channelEnd(id);
        }
        tpEnds.clear();
        for (int h:tablesIn.deleted) {
            channelEnd(h);
            castIndex.byAbility.remove(h);
        }
    }

    private void global(Log l) throws IOException {
        if (l.realTarget()) {
            int j=input.slot(l.target());
            if (j<0) return;
            Point p=position(game.hero(j));
            List<Integer> lifeLog=actors.life.get(j);
            if (!lifeLog.isEmpty() && lifeLog.get(lifeLog.size()-1)==1 && l.time()>=lifeLog.get(lifeLog.size()-2)) {
                lifeLog.add(l.time());lifeLog.add(0);
            }
            boolean consumed=good(aegis[j]) && (l.flags()&64)!=0;
            if (consumed) {
                triggered.add(j);
                journal.add(journal.shields,l.time(),2,j,aegis[j],x(p),y(p),l.mask(),l.tick());
            }
            journal.add(journal.globals,l.time(),consumed?1:0,j,x(p),y(p),l.tick());
            return;
        }
        boolean roshan="npc_dota_roshan".equals(l.target());
        boolean tower=l.target().contains("_tower");
        int team=l.target().contains("goodguys")?2:3;
        Entity match=null;
        for (Entity e:objectives.values()) {
            String unit=game.unitName(e);
            if (roshan) {
                if (!l.target().equals(unit)) continue;
            } else {
                if (integer(n(e,"m_iTeamNum"),0)!=team ||
                    !name(e).contains(tower?"Tower":"Barracks")) continue;
                if (unit!=null && (unit.contains("_tower") || BARRACKS.matcher(unit).matches())
                        && !unit.equals(l.target())) continue;
            }
            if (integer(n(e,"m_iHealth"),-1)!=0 || objectiveHealth.getOrDefault(e.getHandle(),0)<=0) continue;
            if (match!=null) {match=null;journal.note("ambiguousObjective");break;}
            match=e;
        }
        Point p=position(match);
        journal.add(journal.globals,l.time(),roshan?4:tower?2:3,input.slot(l.actor()),x(p),y(p),l.tick(),journal.key(l.target()));
    }
    // Confirm non-hero relays by the stun's parent, ability and caster.
    // A nearby lane creep or a disappearing projectile is not proof of a hit.
    private int caskRelay(Log l,int actor) {
        int result=0;
        for (Modifier m:tablesIn.pendingMods) {
            if (!m.name().equals("modifier_stunned") || input.slot(m.caster())!=actor || input.slot(m.parent())>=0 ||
                    !"witch_doctor_paralyzing_cask".equals(input.spell(input.entity(m.ability())))) continue;
            if (result!=0 && result!=m.parent()) return 0;
            result=m.parent();
        }
        if (result!=0) return result;
        // A lethal bounce can add and remove the stun in one packet, so
        // there is no surviving ActiveModifiers row. Require the paired
        // stun log AND one live dart to the matching unit on that team.
        boolean stun=false;
        for (Log event:logbook.logs) if (event.tick()==l.tick() && event.time()==l.time() &&
                "modifier_stunned".equals(event.name()) && event.type().equals("modifier_add") &&
                Objects.equals(event.actor(),l.actor()) && Objects.equals(event.target(),l.target())) stun=true;
        if (!stun) return 0;
        for (Tracking tr:tracking.values()) {
            Entity dest=input.entity(tr.launch.target());
            if (tr.actor!=actor || tr.name!=journal.key(l.name()) || tr.target>=0 || dest==null ||
                    !BattleRules.targetMatches(l.target(),game.unitName(dest),integer(n(dest,"m_iTeamNum"),0))) continue;
            if (result!=0 && result!=tr.launch.target()) return 0;
            result=tr.launch.target();
        }
        return result;
    }
    // Non-hero names are not unique. In a group of identical creeps we
    // cannot assign one of several siphon damage records to the ordered unit.
    private int ripUnit(Log l,int actor) {
        if (actor<0 || l.target()==null || (l.flags()&128)!=0) return 0;
        Cast c=castIndex.closest(UD_RIP,handle(game.hero(actor)),0,100);
        if (c==null || c.tick()!=l.tick() || !good(c.target()) || input.slot(c.target())>=0 ||
                !l.target().equals(c.targetName()) || active.containsKey(c.target())&&UD_TOMB.equals(active.get(c.target()).cast.key())) return 0;
        for (Log other:logbook.logs) if (other!=l && l.tick()==other.tick() && l.type().equals(other.type()) && UD_RIP.equals(other.name())
                && Objects.equals(l.actor(),other.actor()) && l.target().equals(other.target())) return 0;
        return c.target();
    }
    private int silencerMeepoHit(int actor,int owner) {
        int source=handle(game.hero(actor)),victim=0;
        // Combat-log hero names do not distinguish the Geomancers. Bind
        // only a unique same-packet silence application to its full handle.
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=source || !("modifier_"+SIL_LAST+"_disarm").equals(m.name()) ||
                    !SIL_LAST.equals(input.spell(input.entity(m.ability())))) continue;
            Entity unit=input.entity(m.parent());
            if (!"meepo".equals(game.unitName(unit)) || (input.slot(m.parent())!=owner && input.ownerSlot(unit)!=owner)) continue;
            if (victim!=0 && victim!=m.parent()) return 0;
            victim=m.parent();
        }
        return victim;
    }
    // Creep names need not be unique. Match a complete group only when
    // the same owner's armor changes in this packet identify exactly the
    // logged victims. Never choose between different damage values.
    private void barrageHits() throws IOException {
        for (var entry:shredTargets.entrySet()) {
            int h=entry.getKey(),source=entry.getValue(),actor=input.slot(source);
            Entity unit=input.entity(h);
            if (unit==null || input.slot(h)>=0 || actor<0 || !"clinkz".equals(game.heroName(actor))) continue;
            String type=input.definition(unit);
            int team=integer(n(unit,"m_iTeamNum"),0);
            if (BattleCreeps.kind(name(unit),type,team,false)<0) continue;
            Log hit=null;
            int count=0;
            boolean unique=true;
            for (Log l:barrageDamage) if (l.target().equals(type)) {
                if (hit!=null) {
                    if (l.time()!=hit.time() || l.mask()!=hit.mask()) {count=0;break;}
                    if (l.amount()!=hit.amount()) unique=false;
                }
                hit=l;
                count++;
            }
            if (count==0) continue;
            for (var other:shredTargets.entrySet()) if (other.getValue()==source &&
                    type.equals(input.definition(input.entity(other.getKey())))) count--;
            Point at=position(unit);
            if (count==0 && at!=null) journal.add(journal.hits,hit.time(),journal.key(BARRAGE),actor,-1,hit.mask()&input.mask(unit),
                at.ix(),at.iy(),hit.tick(),h,unique?hit.amount():0,hit.category(),actor,hit.flags(),-1);
        }
    }
    private void recordLogs() throws IOException {
        if (!barrageDamage.isEmpty()) {
            barrageHits();
            barrageDamage.clear();
        }
        shredTargets.clear();
        Map<Integer,List<Object[]>> pulses=maledictSounds.isEmpty()?null:new HashMap<>();
        if (!logbook.opening.isEmpty()) {
            for (OpeningCast p:logbook.opening) if (p.event().tick()==game.startTick() && p.stamp()>=game.startTime())
                cast(p.event(),millis(p.stamp()-game.startTime()));
            logbook.opening.clear();
        }
        // Both the projectile's hit and the detonation carry SD_POISON
        // as inflictor. Target's explosion sound plus its ordered removal
        // identifies the first matching positive damage after that removal.
        // A fresh add/stack cancels the candidate; a lethal dart logs its
        // damage before the removal and has no detonation sound.
        Map<String,Integer> poisonRemovals=shadowBurstSounds.isEmpty()?null:new HashMap<>();
        for (Log l:logbook.logs) {
            String poisonPair=l.realActor()&&l.realTarget()&&poisonRemovals!=null
                && (SD_POISON_MOD.equals(l.name())||SD_POISON.equals(l.name()))
                ?l.actor()+":"+l.target():null;
            if (poisonPair!=null && SD_POISON_MOD.equals(l.name())) {
                if (l.type().equals("modifier_remove")) poisonRemovals.put(poisonPair,l.tick());
                else poisonRemovals.remove(poisonPair);
            }
            switch (l.type()) {
                case "ability","item","ability_trigger" -> cast(l,l.time());
                case "death" -> global(l);
                case "modifier_add" -> {
                    int j=input.slot(l.target());
                    if (j>=0 && good(aegis[j]) && "modifier_aegis_regen".equals(l.name())) {
                        triggered.add(j);
                        journal.add(journal.shields,l.time(),3,j,aegis[j],0,0,l.mask(),l.tick());
                    }
                }
                case "damage","heal" -> {
                    int target=l.realTarget()?input.slot(l.target()):-1;
                    int actor=l.realActor()?input.slot(l.actor()):-1;
                    if (actor<0 && target<0) continue;
                    // Never attach a damage tick to the most recent cast by
                    // proximity alone. Keep the hit at the observed target.
                    boolean rip=UD_RIP.equals(l.name());
                    int victim=target>=0?handle(game.hero(target)):rip?ripUnit(l,actor):CG_HOOK.equals(l.name())?clockVictim(l,actor):caskRelay(l,actor);
                    int linaCast=-1;
                    if (actor>=0 && (DRAGON_SLAVE.equals(l.name()) || "lina_laguna_blade".equals(l.name())) && rules.enabled(l.name())) {
                        LinaHit strike=linaHit(l,handle(game.hero(actor)),victim);
                        if (strike!=null) {
                            linaCast=strike.cast;
                            victim=strike.victim;
                            target=input.slot(victim);
                        } else if (target<0) continue;
                    }
                    boolean silMeepo=actor>=0&&"silencer".equals(game.heroName(actor))&&"meepo".equals(l.target())
                        &&SIL_LAST.equals(l.name())&&rules.enabled(SIL_LAST);
                    if (silMeepo) {
                        int owner=input.slot(l.target());
                        if (owner<0 || !good(victim=silencerMeepoHit(actor,owner))) continue;
                        target=input.slot(victim); // do not redirect a clone hit to the main hero
                    }
                    Point p=position(input.entity(victim));
                    if (p!=null) {
                        if (l.type().equals("damage") && actor>=0 && target>=0 && good(victim) && isEarthSpirit(actor)) {
                            if (ES_GRIP.equals(l.name())) esDirectGripHits.add(victim);
                            else if (ES_ROLL.equals(l.name())) esRollHeroHits.add(handle(game.hero(actor)));
                        }
                        int id=journal.key(l.name());
                        boolean poisonBurst=target>=0 && poisonPair!=null
                            && Objects.equals(l.tick(),poisonRemovals.remove(poisonPair))
                            && Objects.equals(l.tick(),shadowBurstSounds.get(victim));
                        Cast cull=axeCullCast(l,actor,victim);
                        boolean execute=cull!=null&&axeExecuted(l,cull);
                        journal.add(journal.hits,l.time(),id,actor,target,l.mask(),p.ix(),p.iy(),l.tick(),victim,
                            l.amount(),l.category(),input.slot(l.owner()),l.flags()|hookContact(l,actor)|(rip&&l.type().equals("heal")?UD_RIP_HEAL:0)|(l.type().equals("heal")&&(DZ_GRAVE.equals(l.name())||DZ_WAVE.equals(l.name())||"snapfire_firesnap_cookie".equals(l.name()))?DZ_HEAL:0)
                            |(poisonBurst?SD_POISON_BURST_HIT:0)|(target>=0&&shamanPulse(l,actor)?SS_SHOCK_PULSE:0)|(ringmasterDamage(l,actor,target,victim)?RM_HIT:0)|(execute?AXE_EXECUTE:0),
                            cull==null?linaCast:cull.id());
                        if (IMPETUS.equals(l.name()) && l.amount()>0 && target>=0 && actor>=0 &&
                                "enchantress".equals(game.heroName(actor)) && rules.enabled(HOP))
                            hopHit(l,actor,victim,p,journal.hits.get(journal.hits.size()-1));
                        if (pulses!=null && maledictPulse(l,actor,target,victim))
                            pulses.computeIfAbsent(victim,x->new ArrayList<>()).add(journal.hits.get(journal.hits.size()-1));
                        // A direct hit may precede the geometric arrival by
                        // a hull radius. Do not extend a dart past its victim.
                        if (DAGGER.equals(l.name()) && actor>=0 && l.amount()>0 && rules.enabled(DAGGER)) {
                            // Duplicated casts can launch separate handles on
                            // the same tick. Only cut co-arriving projectiles.
                            Tracking first=null;
                            for (Tracking tr:tracking.values()) if (tr.name==id && tr.actor==actor &&
                                    tr.launch.target()==victim && tr.pos.distance(p)<=tr.launch.speed()*.18) {
                                if (first!=null && (first.from!=tr.from || first.launch.source()!=tr.launch.source() ||
                                        !first.origin.near(tr.origin))) {first=null;break;}
                                first=tr;
                            }
                            if (first!=null) for (Tracking tr:tracking.values()) if (tr.name==id &&
                                    tr.launch.target()==victim && tr.from==first.from && tr.launch.source()==first.launch.source() &&
                                    tr.pos.distance(p)<=tr.launch.speed()*.18 && l.time()>tr.from) {
                                tr.impact=l.time();
                                tr.path.at(l.time(),p,input.mask(input.entity(victim)),false);
                                if (tr.castId>=0) journal.hits.get(journal.hits.size()-1)[13]=tr.castId;
                            }
                        } else if (BattleRules.direct(l.name())||(BOLT.equals(l.name())||LANCE.equals(l.name()))&&rules.enabled(l.name())) {
                            Tracking candidate=null;
                            for (Tracking tr:tracking.values()) {
                                if (tr.name!=id || tr.actor!=actor || tr.launch.target()!=victim ||
                                        tr.pos.distance(p)>Math.max(275,tr.launch.speed()*.18)) continue;
                                if (candidate!=null) {candidate=null;break;}
                                candidate=tr;
                            }
                            if (candidate!=null) {
                                candidate.impact=l.time();
                                journal.hits.get(journal.hits.size()-1)[13]=candidate.castId;
                            }
                        }
                    }
                }
            }
        }
        if (pulses!=null) for (List<Object[]> rows:pulses.values()) {
            // The hit attached to the pulse usually arrives before the
            // ordinary DoT when both share one packet. Exact timestamp
            // ties do not identify a damage amount: preserve both original
            // damage rows and emit just one cue with unknown amount.
            rows.sort(Comparator.comparingInt(r->(int)r[0]));
            Object[] first=rows.get(0);
            if (rows.size()>1 && first[0].equals(rows.get(1)[0])) {
                first=first.clone();
                first[9]=0;
                journal.add(journal.hits,first);
            }
            first[12]=(int)first[12]|MALEDICT_BURST_HIT;
        }
        logbook.logs.clear();
    }
    private void updateInvisibility() throws IOException {
        for (var it=stealth.entrySet().iterator();it.hasNext();) {
            var entry=it.next();
            int serial=entry.getKey();
            Stealth state=entry.getValue();
            Modifier m=state.modifier;
            Entity hero=game.hero(state.slot);
            if (tablesIn.endedMods.contains(serial)||m.parent()!=handle(hero)||integer(n(hero,"m_iHealth"),0)<=0) {
                it.remove();
                Object[] previous=heroEffects.remove(serial);
                if (previous!=null) previous[9]=input.now;
                continue;
            }
            Number flags=n(hero,"m_nUnitState64");
            boolean invisible=flags!=null && (flags.longValue()&UNIT_INVISIBLE)!=0;
            Object[] current=heroEffects.get(serial);
            if (state.walk!=null) {
                if (current==null || flags==null) continue;
                int phase=(int)current[13];
                if (invisible && phase==-1) current[13]=Math.max(state.start,input.now);
                // Pulverize or Assassinate can temporarily force visibility.
                // Keep the same serial and split out the revealed segment
                // (-2); only the modifier removal ends the entire walk.
                else if (invisible && phase==-2 || !invisible && phase>=0) {
                    current[9]=input.now;
                    Object[] next=a(input.now,state.slot,journal.key(m.name()),state.slot,m.aura(),serial,m.parent(),m.caster(),
                        journal.key(SKELETON_WALK),-1,Math.max(0,m.duration()-(input.now-state.start)),m.ability(),input.mask(hero),invisible?input.now:-2);
                    journal.add(journal.links,next);
                    heroEffects.put(serial,next);
                }
                continue;
            }
            if (invisible && current==null) {
                Object[] row=a(input.now,state.slot,journal.key(m.name()),state.slot,m.aura(),serial,m.parent(),m.caster(),
                    journal.key(WEAVER_SHUKUCHI),-1,Math.max(0,state.start+m.duration()-input.now),m.ability(),input.mask(hero));
                journal.add(journal.links,row);heroEffects.put(serial,row);
            } else if (!invisible && current!=null) {
                current[9]=input.now;
                heroEffects.remove(serial);
            }
        }
    }
    // Replicas are pooled: the same full handle can acquire a new
    // modifier_illusion. A duration refresh keeps the original serial.
    private static final String PL="phantom_lancer", CK="chaos_knight",
        LANCE=PL+"_spirit_lance", DOPPEL=PL+"_doppelwalk", RUSH=PL+"_phantom_edge",
        JUXTA=PL+"_juxtapose", PHANTASM=CK+"_phantasm", BOLT=CK+"_chaos_bolt",
        RIFT=CK+"_reality_rift", CHARGE=CK+"_armageddon";

    private final Map<Integer,Birth> births=new LinkedHashMap<>(),vsBirths=new LinkedHashMap<>();
    private final Map<Integer,Integer> variants=new HashMap<>();
    private final Map<Integer,Replica> copies=new LinkedHashMap<>();
    private final List<Object[]> replicas=new ArrayList<>(),phases=new ArrayList<>();
    private final Map<Integer,Object[]> livePhases=new HashMap<>();
    private final Map<String,Integer> stateTimes=new HashMap<>();
    private int lancer=-1,knight=-1;
    private static boolean absent(Entity e) {
        Number state=n(e,"m_nUnitState64");
        return state!=null && (state.longValue()&(1L<<33))!=0;
    }
    private final class Replica {
        final Birth birth;
        final int model,owner,controller,variant,from;
        final String skill;
        final List<Integer> track=new ArrayList<>();
        Point last;
        int stamp=-1,flags=-1;
        int hp,max;
        Replica(Birth b,int model,int owner,Entity e,String skill,int start) {
            this.birth=b;this.model=model;this.owner=owner;this.from=start;
            controller=integer(n(e,"m_iPlayerID"),-1);
            variant=variants.getOrDefault(b.parent(),-1);
            this.skill=skill;
        }
        void sample(Entity unit,int t) throws IOException {
            Point pos=position(unit);
            if (pos==null || t<from) return;
            hp=integer(n(unit,"m_iHealth"),0);max=integer(n(unit,"m_iMaxHealth"),0);
            int state=input.mask(unit)|(absent(unit)?16:0)|
                (max>0&&hp>0?Math.min(100,Math.max(1,Math.round(hp*100f/max)))<<5:0);
            if (last!=null && flags==state && (last.near(pos)||t-stamp<64&&last.distance(pos)<90)) return;
            if (t==stamp) track.subList(track.size()-4,track.size()).clear();
            else journal.point();
            track.add(t);track.add(x(pos));track.add(y(pos));track.add(state);
            last=pos;flags=state;stamp=t;
        }
        void close(int end) throws IOException {
            trimAfter(track,4,end-1);
            if (!track.isEmpty()&&end>from) journal.add(replicas,from,end,model,owner,controller,birth.parent(),
                birth.serial(),journal.key(skill),birth.creator(),variant,track);
        }
    }
    private void phase(int from,int end,int actor,String skill,int handle,int target,
                       Point origin,Point dest,int vis,int normal,int detail) throws IOException {
        if (actor<0 || from<0 || end<=from || !rules.enabled(skill)) return;
        journal.add(phases,from,end,actor,journal.key(skill),handle,target,x(origin),y(origin),x(dest),y(dest),vis,normal,detail);
    }
    private int eventTime(String type,String name) {
        Integer time=stateTimes.get(type+name);
        return time!=null&&Math.abs(time-input.now)<=70?time:input.now;
    }
    private void beginPhase(Modifier m,int actor,String skill,int detail) {
        Point p=position(input.entity(m.parent()));
        int from=eventTime("modifier_add",m.name());
        livePhases.put(m.serial(),a(from,actor,skill,m,p,input.mask(input.entity(m.parent())),detail));
    }
    private void finishPhases(int end,boolean closing) throws IOException {
        for (var it=livePhases.values().iterator();it.hasNext();) {
            Object[] row=it.next();
            Modifier m=(Modifier)row[3];
            Entity unit=input.entity(m.parent());
            if (!closing && !tablesIn.endedMods.contains(m.serial()) && awake(unit) &&
                    (!JUXTA.equals(row[2]) || n(unit,"m_nUnitState64")!=null && (n(unit,"m_nUnitState64").longValue()&UNIT_INVISIBLE)!=0)) continue;
            int stop=closing?end:eventTime("modifier_remove",m.name());
            phase((int)row[0],stop,(int)row[1],(String)row[2],m.parent(),input.slot(m.parent()),
                (Point)row[4],position(unit),(int)row[5],m.duration(),(int)row[6]);
            it.remove();
        }
    }
    private final Map<Integer,Integer> vanished=new HashMap<>();
    private final Map<Integer,Point> departure=new HashMap<>();
    private void vanish(int j,String skill,int tick) throws IOException {
        if (j<0 || !rules.enabled(skill)) return;
        Entity e=game.hero(j);
        if (vanished.containsKey(j)) {
            if (absent(e)&&awake(e)) return;
            phase(vanished.remove(j),input.now,j,skill,handle(e),j,departure.remove(j),
                  awake(e)?position(e):null,input.mask(e),0,0);
            actors.instantCuts.add(j);
        }
        if (!absent(e)) return;
        Cast c=castIndex.closest(skill,handle(e),0,100);
        if (c!=null && c.tick()==tick && c.slot()==j) {
            vanished.put(j,Math.min(c.time(),input.now));departure.put(j,actors.previous[j]);
            actors.instantCuts.add(j);
        }
    }
    private void replicaTick(int tick) throws IOException {
        vanish(lancer,DOPPEL,tick);vanish(knight,PHANTASM,tick);
        // Scepter can also take living allies out of the world.
        if (knight>=0) {
            for (int j=0;j<10;j++) if (j!=lancer&&j!=knight&&vanished.containsKey(j)) vanish(j,PHANTASM,tick);
            for (Modifier m:tablesIn.pendingMods) {
                if (m.caster()!=handle(game.hero(knight))||!m.name().equals("modifier_"+PHANTASM)) continue;
                int j=input.slot(m.parent());
                if (j<0 || j==knight || !absent(input.entity(m.parent())) || vanished.containsKey(j)) continue;
                vanished.put(j,input.now);departure.put(j,actors.previous[j]);actors.instantCuts.add(j);
            }
        }
        if (knight>=0) knightTick(tick);

        for (Modifier m:tablesIn.pendingMods) {
            if (tablesIn.endedMods.contains(m.serial())) continue;
            if (lancer>=0 && input.slot(m.parent())==lancer && m.caster()==m.parent()) {
                if (m.name().equals("modifier_phantom_lancer_phantom_edge_boost")) beginPhase(m,lancer,RUSH,0);
                if (m.name().equals("modifier_phantom_lancer_juxtapose_invisibility") &&
                        n(input.entity(m.parent()),"m_nUnitState64")!=null &&
                        (n(input.entity(m.parent()),"m_nUnitState64").longValue()&UNIT_INVISIBLE)!=0) beginPhase(m,lancer,JUXTA,0);
            }
        }
        // The special Scepter modifier is authoritative for Venge; an
        // accompanying generic modifier_illusion must not replace its serial.
        births.putAll(vsBirths);vsBirths.clear();
        for (Birth b:births.values()) {
            Entity unit=input.entity(b.parent());
            if (mirrors.containsKey(b.parent())) continue;
            if (unit==null || input.slot(b.parent())>=0 || !awake(unit)) continue;
            int model=input.slot(integer(n(unit,"m_hReplicatingOtherHeroModel"),0));
            if (vsSlot>=0 && name(unit).equals(VS_UNIT) && input.ownerSlot(unit)==vsSlot &&
                    !awake(game.hero(vsSlot)) && rules.enabled(VS_SHADOW)) {
                Modifier source=null;
                for (Modifier m:tablesIn.pendingMods) if (m.parent()==b.parent() && m.serial()==b.serial() && m.name().equals(VS_SHADOW_MOD)) {source=m;break;}
                if (source!=null && source.caster()==handle(game.hero(vsSlot)) &&
                        VS_SHADOW.equals(input.spell(input.entity(source.ability())))) {
                    Replica old=copies.get(b.parent());
                    if (old!=null&&old.birth.serial()==b.serial()) continue;
                    if (old!=null) old.close(input.now);
                    Replica r=new Replica(b,vsSlot,vsSlot,unit,VS_SHADOW,input.now);
                    copies.put(b.parent(),r);
                    r.sample(unit,input.now);
                    continue;
                }
            }
            if (model<0) continue;
            int owner=input.ownerSlot(unit);
            Replica creator=copies.get(b.creator());
            int actor=creator==null?input.slot(b.creator()):creator.owner;
            // Scepter copies name the allied hero as caster of both
            // modifiers, but the ability handle belongs to Chaos Knight.
            String skill=null;
            if (knight>=0) for (Modifier m:tablesIn.pendingMods) {
                if (m.parent()!=b.parent() || !PHANTASM.equals(input.spell(input.entity(m.ability()))) ||
                        handle(input.findButton(game.hero(knight),PHANTASM))!=m.ability()) continue;
                if (m.name().equals("modifier_chaos_knight_phantasm_illusion")) skill=PHANTASM;
                if (m.name().equals("modifier_chaos_knight_phantasm_illusion_shard")) skill=BOLT;
            }
            if (terrorRoster&&skill==null&&actor>=0&&actor==model&&actor==owner) {
                for (Modifier m:tablesIn.pendingMods) if (m.parent()==b.parent()&&m.caster()==b.creator()&&
                        m.name().equals("modifier_terrorblade_conjureimage")&&TB_IMAGE.equals(input.spell(input.entity(m.ability())))&&
                        rules.enabled(TB_IMAGE)) skill=TB_IMAGE;
            }
            boolean terrorCopy=terrorRoster&&actor>=0&&actor==model&&actor==owner&&
                "terrorblade".equals(game.heroName(actor))&&rules.enabled(TB_IMAGE);
            if (actor<0 || !terrorCopy&&actor!=lancer&&actor!=knight&&skill==null || model!=actor&&skill==null) continue;
            if (owner<0 || integer(n(unit,"m_iTeamNum"),0)!=integer(n(game.hero(actor),"m_iTeamNum"),-1)) continue;
            Replica old=copies.get(b.parent());
            if (old!=null && old.birth.serial()==b.serial()) continue;
            if (old!=null) old.close(input.now);
            if (actor==lancer) for (Modifier m:tablesIn.pendingMods)
                if (m.caster()==b.creator() && m.name().equals("modifier_phantom_lancer_spirit_lance")) skill=LANCE;
            if (actor==lancer) {
                if (absent(unit)&&vanished.containsKey(actor)) skill=DOPPEL;
                else if (skill==null && variants.containsKey(b.parent())) skill=JUXTA;
            }
            if (actor==knight && vanished.containsKey(actor) && skill==null) skill=PHANTASM;
            int from=input.now;
            if (TB_IMAGE.equals(skill)) {
                Cast c=castIndex.closest(skill,b.creator(),0,70);
                if (c!=null&&c.tick()==tick) from=Math.max(input.now,c.time());
            }
            if (actor==lancer && JUXTA.equals(skill)) {
                Cast c=castIndex.closest(skill,handle(game.hero(actor)),0,70);
                if (c!=null&&c.tick()==tick) from=Math.min(input.now,c.time());
            }
            Replica copy=new Replica(b,model,owner,unit,skill,from);
            copies.put(b.parent(),copy);
            copy.sample(unit,from);
        }
        births.clear();variants.clear();
        for (var it=copies.values().iterator();it.hasNext();) {
            Replica r=it.next();
            Entity unit=input.entity(r.birth.parent());
            if (unit==null || tablesIn.deleted.contains(r.birth.parent()) || tablesIn.endedMods.contains(r.birth.serial()) ||
                    integer(n(unit,"m_iHealth"),1)<=0 || integer(n(unit,"m_lifeState"),0)!=0 ||
                    (VS_SHADOW.equals(r.skill)?awake(game.hero(r.owner)):
                        input.slot(integer(n(unit,"m_hReplicatingOtherHeroModel"),0))!=r.model)) {
                r.close(input.now);it.remove();
            } else r.sample(unit,input.now);
        }
    }

    private static final String EMBER="ember_spirit", FIST=EMBER+"_sleight_of_fist",
        CHAINS=EMBER+"_searing_chains", GUARD=EMBER+"_flame_guard",
        FIRE=EMBER+"_fire_remnant", DASH=EMBER+"_activate_fire_remnant";
    private int ember=-1,attackAt=-1;
    private final List<Object[]> remnants=new ArrayList<>();
    private final Map<Integer,Remnant> burning=new LinkedHashMap<>();
    private Sleight fist;
    private Modifier dash;
    private int dashStart;
    private Point dashOrigin;
    private final class Remnant {
        final Modifier m;
        final int from,source;
        final List<Integer> track=new ArrayList<>();
        Point last;
        int vis=-1;
        Remnant(Modifier m,int tick) {
            this.m=m;
            Cast c=castIndex.closest(FIRE,m.caster(),m.ability(),80);
            source=c!=null&&c.tick()==tick?1:!awake(input.entity(m.caster()))?2:0;
            from=source==1?c.time():eventTime("modifier_add","modifier_"+FIRE+"_timer");
        }
        void sample() throws IOException {
            Entity unit=input.entity(m.parent());
            Point p=position(unit);
            if (p==null || last!=null&&last.near(p)&&input.mask(unit)==vis) return;
            int time=last==null?from:Math.max(input.now,from);
            if (!track.isEmpty()&&track.get(track.size()-4)==time) track.subList(track.size()-4,track.size()).clear();
            journal.point();
            last=p;vis=input.mask(unit);
            track.add(time);track.add(x(p));track.add(y(p));track.add(vis);
        }
        void close(int end,Point hero,boolean activating) throws IOException {
            trimAfter(track,4,end-1);
            if (track.isEmpty() || end<=from) return;
            // One thinker per visit. The three hero timer entries may all
            // disappear at the last stop. Natural expiry is independent.
            boolean consumed=activating&&hero!=null&&last.distance(hero)<360&&
                end-from<m.duration()&&tablesIn.endedMods.contains(m.serial());
            journal.add(remnants,from,end,ember,m.parent(),m.serial(),m.duration(),source,consumed?1:0,track);
        }
    }
    // Each step is a held packet position. The combat log clock may be one
    // tick earlier than the entity update, including an in-flight cast.
    private final class Sleight {
        final Modifier m;
        final int from;
        final Point origin;
        Point point,prior;
        int at,tick,vis;
        Sleight(Modifier m) {
            this.m=m;from=eventTime("modifier_add",m.name());
            origin=actors.previous[ember];
        }
        void step(int t,int packet,Point pos,int mask) throws IOException {
            if (pos==null || t<from || point!=null&&point.ix()==pos.ix()&&point.iy()==pos.iy()&&vis==mask) return;
            if (point!=null) flush(t);
            prior=point==null?origin:point;
            point=pos;at=t;tick=packet;vis=mask;
        }
        void flush(int stop) throws IOException {
            if (point!=null) phase(at,stop,ember,FIST,m.parent(),ember,point,prior,vis,tick,1);
        }
        void close(int end,Point dest) throws IOException {
            flush(end);
            phase(from,end,ember,FIST,m.parent(),ember,origin,dest,input.mask(input.entity(m.parent())),0,0);
        }
    }
    private void emberTick(int tick) throws IOException {
        Entity hero=game.hero(ember);
        Point pos=position(hero);
        int h=handle(hero);
        Cast chain=castIndex.closest(CHAINS,h,0,80);
        if (chain!=null&&chain.tick()!=tick) chain=null;
        boolean ending=dash!=null&&(tablesIn.endedMods.contains(dash.serial())||!awake(hero));
        if (fist!=null&&(tablesIn.endedMods.contains(fist.m.serial())||!awake(hero))) {
            int end=eventTime("modifier_remove",fist.m.name());
            // One packet can include a cast strictly before the return.
            // Preserve that cast's observed position for the last substep.
            if (chain!=null && chain.time()<end && chain.time()>=fist.at)
                fist.step(chain.time(),tick,pos,input.mask(hero));
            fist.close(end,awake(hero)?pos:null);
            if (awake(hero)) actors.paths[ember].at(end,pos,input.mask(hero),true);
            fist=null;actors.instantCuts.add(ember);
        }
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=h||tablesIn.endedMods.contains(m.serial())) continue;
            if (m.name().equals("modifier_"+FIRE+"_thinker")&&rules.enabled(FIRE))
                burning.put(m.serial(),new Remnant(m,tick));
            if (m.name().equals("modifier_"+CHAINS)&&chain!=null&&chain.ability()==m.ability()) {
                Entity victim=input.entity(m.parent());
                Point dest=position(victim);
                if (pos!=null&&dest!=null)
                    phase(chain.time(),chain.time()+1,ember,CHAINS,m.parent(),input.slot(m.parent()),pos,dest,
                          input.mask(hero)&input.mask(victim),m.duration(),0);
            }
            if (m.parent()!=h) continue;
            if (m.name().equals("modifier_"+GUARD)) beginPhase(m,ember,GUARD,0);
            if (m.name().equals("modifier_"+FIST+"_caster")&&rules.enabled(FIST)) {
                fist=new Sleight(m);actors.instantCuts.add(ember);
            }
            if (m.name().equals("modifier_"+FIRE)&&rules.enabled(DASH)) {
                dash=m;dashOrigin=actors.previous[ember];dashStart=eventTime("modifier_add",m.name());
            }
        }
        if (fist!=null) {
            int at=input.now;
            if (attackAt>=0&&Math.abs(attackAt-input.now)<=70) at=attackAt;
            for (Iterator<Cast> it=castIndex.recent.descendingIterator();it.hasNext();) {
                Cast c=it.next();
                if (c.tick()!=tick) break;
                if (c.source()==h&&c.time()>=fist.from) at=Math.min(at,c.time());
            }
            fist.step(fist.point==null?fist.from:Math.max(at,fist.from),tick,pos,input.mask(hero));
            for (Particle p:particles.values()) if (p.age==0 && "ember_spirit_sleightoffist_tgt".equals(p.name)
                    && p.origin!=null&&good(p.binding)&&attackAt>=fist.from) {
                Entity target=input.entity(p.binding);
                int j=input.slot(p.binding);
                int kind=j>=0?2:target!=null&&good(integer(n(target,"m_hReplicatingOtherHeroModel"),0))?3:
                    target!=null&&name(target).contains("Creep_Lane")?4:
                    integer(n(target,"m_iTeamNum"),0)==4?5:6;
                phase(attackAt,attackAt+1,ember,FIST,p.binding,j,pos,p.origin,input.mask(hero)&input.mask(target),tick,kind);
            }
        }
        attackAt=-1;
        int finish=ending?eventTime("modifier_remove",dash.name()):input.now;
        for (var it=burning.values().iterator();it.hasNext();) {
            Remnant r=it.next();
            if (tablesIn.endedMods.contains(r.m.serial())||tablesIn.deleted.contains(r.m.parent())) {
                r.close(finish,pos,dash!=null);it.remove();
            } else r.sample();
        }
        if (ending) {
            phase(dashStart,finish,ember,DASH,h,ember,dashOrigin,pos,input.mask(hero),0,0);
            actors.paths[ember].at(finish,pos,input.mask(hero),false);
            dash=null;
        }
    }

    // Rift particles identify participants during the cast point. Keep
    // refreshing their positions until a successful cast, including creeps.
    private record RiftUnit(int seen,Point point,int vis) {}
    private final Map<Integer,RiftUnit> gathering=new LinkedHashMap<>();
    private final Map<Integer,Integer> riftStarts=new HashMap<>();
    private void knightTick(int tick) throws IOException {
        int source=handle(game.hero(knight));
        for (Modifier m:tablesIn.pendingMods) {
            if (m.caster()!=source || tablesIn.endedMods.contains(m.serial())) continue;
            if (m.name().equals("modifier_chaos_knight_armageddon_windup") && m.parent()==source)
                beginPhase(m,knight,CHARGE,0);
            if (m.name().equals("modifier_chaos_knight_armageddon_charge") && m.parent()==source)
                beginPhase(m,knight,CHARGE,1);
            if (m.name().equals("modifier_chaos_knight_armageddon_formation") && copies.containsKey(m.parent()))
                beginPhase(m,knight,CHARGE,2);
        }
        if (!rules.enabled(RIFT)) return;
        for (Particle p:particles.values()) if (p.age==0&&p.caster==source&&good(p.binding)&&
                (p.name.equals(RIFT)||p.name.equals(RIFT+"_lite"))) riftStarts.put(p.binding,input.now);
        Cast c=castIndex.closest(RIFT,source,0,100);
        if (c!=null&&c.tick()==tick) {
            for (Modifier m:tablesIn.pendingMods) if (m.caster()==source&&m.ability()==c.ability()&&
                    m.name().equals("modifier_chaos_knight_reality_rift_debuff")&&
                    (!good(c.target())||m.parent()==c.target())) {
                for (var pair:gathering.entrySet()) {
                    int id=pair.getKey();
                    RiftUnit old=pair.getValue();
                    Entity unit=input.entity(id);
                    Point to=position(unit);
                    if (old.seen+100<input.now||to==null||old.point.distance(to)<2) continue;
                    int role=id==source?0:id==m.parent()?1:2;
                    if (role==2 && !copies.containsKey(id)) continue;
                    int j=input.slot(id);
                    if (j>=0) {
                        actors.instantCuts.add(j);
                        actors.paths[j].at(c.time(),to,input.mask(unit),true);
                    }
                    phase(c.time(),c.time()+1,knight,RIFT,id,j,old.point,to,old.vis&input.mask(unit),0,role);
                }
                break;
            }
            gathering.clear();riftStarts.clear();
        }
        riftStarts.entrySet().removeIf(pair->pair.getValue()+900<input.now||tablesIn.deleted.contains(pair.getKey()));
        gathering.clear();
        for (int id:riftStarts.keySet()) {
            Entity unit=input.entity(id);
            Point point=position(unit);
            if (point!=null) gathering.put(id,new RiftUnit(input.now,point,input.mask(unit)));
        }
    }

    // Leshrac, 7.42. Defilement reads the total, including fractional
    // attribute gains. Particle radii already include BOTH kinds of bonus.
    private static final String EARTH="leshrac_split_earth", EDICT="leshrac_diabolic_edict",
        LIGHTNING="leshrac_lightning_storm", NIHIL="leshrac_greater_lightning_storm",
        DECREPIFY="modifier_leshrac_decrepify", BOLT_FX="leshrac_lightning_bolt";
    private int leshrac=-1,earthStart=-1,earthMask,talentBoltAt=-1;
    private final Map<Integer,Float> earlyEdicts=new HashMap<>();
    private record LeshracAura(Modifier m,String key,int start,int radius,int vis,int normal) {}
    private final Map<Integer,LeshracAura> leshracAuras=new LinkedHashMap<>();
    private record BoltEnd(int at,int handle,int slot,Point point,int mask,boolean automatic) {}
    private final List<BoltEnd> boltEnds=new ArrayList<>();
    private int leshracRadius(int source,int base) {
        if (base<=0) return 0;
        Entity unit=input.entity(source);
        Number flags=n(unit,"m_nUnitState64");
        // PASSIVES_DISABLED (7.42). Viper Strike disables Defilement.
        if (flags!=null && (flags.longValue()&(1L<<30))!=0) return base+areaBonus(source);
        float intel=real(n(unit,"m_flIntellectTotal"),-1);
        if (intel<0 || intel>3000) return 0;
        return base+areaBonus(source)+Math.round(.6f*intel);
    }
    private void splitEarth(Particle impact) throws IOException {
        if (impact.origin==null || impact.rx<=0 || impact.rx>4000 ||
                impact.rx!=impact.ry || impact.ry!=impact.rz) return;
        // The spell can land on empty ground. The impact particle itself,
        // not a damage count, ends the current warning. Prefer log time.
        int at=eventTime("damage",EARTH);
        Area z=null,due=null;
        int matches=0;
        for (Area a:active.values()) {
            if (!EARTH.equals(a.cast.key()) || a.cast.source()!=impact.caster ||
                    a.center==null || !a.center.near(impact.origin) || at<=a.from) continue;
            z=a;
            matches++;
            // A fresh cast can overlap a Shard repeat at the same point.
            // Use timing only to disambiguate an observed impact, allowing
            // two server ticks of skew. Never create a wave from the clock.
            if (Math.abs(at-a.from-a.normal)<=70) {
                if (due!=null) return;
                due=a;
            }
        }
        if (matches>1) z=due;
        if (z==null) return;
        z.evidence|=BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.WAVE|BattleRules.SPECIAL;
        z.measured=impact.rx;
        z.residual=Math.round(z.center.distance(impact.origin)*1000);
        z.activated=at;
        z.waves.addAll(List.of(at,z.center.ix(),z.center.iy(),Math.round(impact.rx)));
        if (z.radius==0) {z.radius=Math.round(impact.rx);z.radiusAt=at;}
        active.remove(z.parent);
        z.finish(at);
        impact.used=true;
        // Shard creates a separate CP1 for the next radius only on the
        // first two impacts. Never pre-schedule either of the repeats.
        if ((z.cast.flags()&4)==0 || tablesIn.endedMods.contains(z.serial)) return;
        for (Particle p:particles.values()) if (p.age==0 && !p.used && p.caster==impact.caster &&
                p.name.equals(EARTH+"_aoe") && impact.origin.near(p.origin) &&
                p.ry==0 && p.rz==0 && Math.abs(p.rx-impact.rx-45)<.05) {
            Area next=new Area(z.cast,z.parent,z.serial,at,5000,z.center,
                BattleRules.ENTITY|BattleRules.PARTICLE|BattleRules.SIZE|BattleRules.SPECIAL|
                BattleRules.WARNING|BattleRules.SECONDARY);
            next.radius=next.expected=Math.round(p.rx);
            next.firstMask=input.mask(input.entity(z.parent));
            active.put(z.parent,next);
            p.used=true;
            break;
        }
    }
    // CP0 is above the first victim, then at the preceding strike's
    // position. CP1 binds this victim and provides its hit position. A
    // missing or ambiguous predecessor must never bridge two distant hits.
    private void lightningBolt(Particle p,Entity hero) throws IOException {
        if (p.origin==null || p.end==null || !good(p.victim)) return;
        Entity victim=input.entity(p.victim);
        int source=handle(hero),target=input.slot(p.victim),vis=input.mask(victim);
        // A dying unit can still relay a bolt without taking damage.
        // Keep that particle as an endpoint but never synthesize a hit.
        Integer log=stateTimes.get("bolt"+input.definition(victim));
        int at=log!=null && Math.abs(log-input.now)<=80 ? log : input.now;
        BoltEnd prev=null;
        if (!good(p.owner) && p.origin.near(p.end)) {
            Cast c=castIndex.closest(LIGHTNING,source,0,340);
            // A queued order can refer to the next creep. Only supersede it
            // with a bound non-hero particle and matching cast + damage logs.
            boolean confirmed=target<0 && log!=null && log==at;
            boolean manual=c!=null && (c.flags()&256)==0 && at-c.time()>=180 &&
                (c.target()==p.victim || (!good(c.target())||confirmed)&&input.sameSource(c.targetName(),victim));
            boolean automatic=talentBoltAt>=0 && input.now-talentBoltAt<=80;
            if (manual==automatic) return;
            if (automatic) talentBoltAt=-1;
            prev=new BoltEnd(at,source,leshrac,position(hero),input.mask(hero)&(manual?c.mask():15),automatic);
        } else if (p.owner==p.victim) {
            for (BoltEnd b:boltEnds) if (at-b.at>=180 && at-b.at<=320 && p.origin.near(b.point)) {
                if (prev!=null) return;
                prev=b;
            }
        }
        if (prev==null || prev.point==null) return;
        for (BoltEnd b:boltEnds) if (b.at==at && b.handle==p.victim) return;
        phase(at,at+1,leshrac,LIGHTNING,p.victim,target,prev.point,p.end,
            vis&prev.mask&input.mask(hero),prev.handle,prev.slot+1+(prev.automatic?16:0));
        boltEnds.add(new BoltEnd(at,p.victim,target,p.end,vis,prev.automatic));
    }
    private void closeLeshracAuras(int tick,boolean closing) throws IOException {
        for (var it=leshracAuras.values().iterator();it.hasNext();) {
            LeshracAura a=it.next();
            Modifier m=a.m;
            if (!closing && !tablesIn.endedMods.contains(m.serial()) && !tablesIn.deleted.contains(m.parent())) continue;
            int end=closing?input.now+1:statusTime(tick,leshrac,leshrac,m.name(),false,input.now);
            phase(a.start,end,leshrac,a.key,m.parent(),leshrac,null,null,a.vis,a.normal,a.radius);
            it.remove();
        }
    }
    private void leshracTick(int tick) throws IOException {
        Entity hero=game.hero(leshrac);
        int source=handle(hero);
        if (rules.enabled(EARTH)) {
            Entity button=game.reference(hero,"m_vecAbilities."+SHORT[0]);
            boolean preparing=Boolean.TRUE.equals(p(button,"m_bInAbilityPhase")) && EARTH.equals(input.spell(button));
            if (preparing && earthStart<0) {earthStart=input.now;earthMask=input.mask(hero);}
            if (!preparing && earthStart>=0) {
                Cast c=castIndex.byAbility.get(handle(button));
                boolean cast=c!=null && c.tick()==tick && c.source()==source && EARTH.equals(c.key());
                if (good(source)) phase(earthStart,cast?c.time():input.now,leshrac,EARTH,source,leshrac,
                    null,null,earthMask,700,cast?1:0);
                earthStart=-1;
            }
            for (Particle p:particles.values()) if (p.age==0 && p.caster==source && EARTH.equals(p.name)) splitEarth(p);
        }
        if (rules.enabled(LIGHTNING)) {
            // Unlike a hand cast, the talent starts a native storm on the
            // Nova owner and strikes immediately or one packet later.
            for (Modifier m:tablesIn.pendingMods) if (m.parent()==source && m.caster()==source &&
                    m.name().equals("modifier_"+LIGHTNING) && LIGHTNING.equals(input.spell(input.entity(m.ability()))) &&
                    castIndex.talents.getOrDefault(source,Set.of()).contains("special_bonus_unique_leshrac_pulse_nova_lightning")) {
                Cast c=castIndex.byAbility.get(m.ability());
                if (c!=null && c.tick()==tick) continue;
                for (Modifier active:tablesIn.modifiers.values()) if (active.parent()==source && active.caster()==source &&
                        active.name().equals("modifier_leshrac_pulse_nova")) talentBoltAt=input.now;
            }
            if (!boltEnds.isEmpty()) boltEnds.removeIf(b->input.now-b.at>400);
            for (Particle p:particles.values()) if (p.age==0 && BOLT_FX.equals(p.name)) lightningBolt(p,hero);
        }
        closeLeshracAuras(tick,false);
        for (Modifier m:tablesIn.pendingMods) if (m.caster()==source && m.parent()==source && !tablesIn.endedMods.contains(m.serial())) {
            String key=m.name().equals("modifier_"+EDICT)?EDICT:m.name().equals(DECREPIFY+"_aura")?NIHIL:null;
            if (key==null || !rules.enabled(key) || !key.equals(input.spell(input.entity(m.ability())))) continue;
            int start=statusTime(tick,leshrac,leshrac,m.name(),true,input.now);
            int radius=leshracRadius(source,key.equals(EDICT)?450:550);
            Cast c=castIndex.byAbility.get(m.ability());
            int vis=input.mask(hero)&(c!=null && c.tick()==tick ? c.mask() : 0);
            // A live pre-horn Edict keeps its remaining lifetime but does
            // not add a new cast or a new eight-second timer at the horn.
            int normal=m.duration();
            if (tick==game.startTick() && key.equals(EDICT)) {
                Float born=earlyEdicts.get(m.serial());
                normal=born==null?0:Math.max(0,normal+millis(born-game.startTime()));
            }
            leshracAuras.put(m.serial(),new LeshracAura(m,key,start,radius,vis,normal));
        }
    }

    private void updateObjects(int tick) throws IOException {
        updateBane(tick);
        updateConnections(tick);
        updateIoTethers();
        updateRelocates(tick);
        monkeyStates(tick);
        for (int serial:tablesIn.endedMods) {
            napalmTimes.remove(serial);
            maledicts.remove(serial);
            Object[] link=heroEffects.remove(serial);
            Modifier exact=timedMods.remove(serial);
            if (link!=null) {
                if (exact!=null && WOLF_PREP.equals(exact.name()))
                    link[9]=statusTime(tick,(int)link[1],(int)link[3],WOLF_FORM,true,input.now);
                else link[9]=exact==null?input.now:statusTime(tick,(int)link[1],(int)link[3],exact.name(),false,input.now);
            }
            Area mark=xMarks.remove(serial);
            if (mark!=null) closeMark(mark,link==null?input.now:(int)link[9],tick);
        }
        for (Modifier m:tablesIn.pendingMods) if (m.name().equals("modifier_stunned") && PUNCH.equals(input.spell(input.entity(m.ability())))) {
            int model=input.slot(m.parent())>=0?m.parent():integer(n(input.entity(m.parent()),"m_hReplicatingOtherHeroModel"),0);
            if (input.slot(model)>=0) punchTriggers.add(new PunchTrigger(input.now,m,model));
        }
        if (dkSlot>=0) dragonFireballs(tick);
        for (Modifier m:tablesIn.pendingMods) if (!tablesIn.endedMods.contains(m.serial())) modifierStart(m,tick);
        updatePhoenix(tick);
        if (!arcs.isEmpty() || !arcOrigins.isEmpty() || unleash!=null) updateArcs();
        int previousHeld=heldLuna;
        heldLuna=-1;
        if (!lunaAreas.isEmpty() || !journal.hits.isEmpty() && (int)journal.hits.get(journal.hits.size()-1)[7]==tick) lunaPacket(tick);
        if (previousHeld!=heldLuna) {
            if (previousHeld>=0) actors.instantCuts.add(previousHeld);
            if (heldLuna>=0) actors.instantCuts.add(heldLuna);
        }
        for (Linear l:launchData.starts) {
            ships.remove(l.id());
            if (rules.enabled("kunkka_ghostship")) shipLaunch(l,tick);
        }
        if (!shieldsUp.isEmpty() || !motionTimes.isEmpty() || !journal.hits.isEmpty() && (int)journal.hits.get(journal.hits.size()-1)[7]==tick)
            marsPacket(tick);
        if (!displacements.isEmpty()) finishDisplacements();
        seerPacket(tick);
        largoPacket();
        // A talent remnant can be created in the packet ending its flight.
        shakerPacket(tick);
        finishStormPacket();
        clearStormPacket();
        updateWindTargets();
        if (!charges.isEmpty() || !lightWaves.isEmpty() || rules.enabled(ILLUMINATE) &&
                !castIndex.recent.isEmpty() && castIndex.recent.peekLast().tick()==tick) updateLight(tick);
        if (!splitBodies.isEmpty()||!firePulls.isEmpty()) updateSpirits(tick);
        updateNapalm();
        if (!sniperTargets.isEmpty()) updateSniper(tick);
        updateNightModifiers();
        if (!snapPassengers.isEmpty()) updateSnap();
        updateCentaur();
        if (!snowballs.isEmpty() || !tuskMotions.isEmpty()) updateTusk();
        updateTidehunter(tick);
        updateTroll(tick);
        updateDeathWards(tick);
        updateMedusaGaze();
        updateTrackedDebuffs(tick);
        updateVenomancer();
        if (!barrels.isEmpty()) barrels.values().removeIf(b->input.now-b.shot.from>3000);
        shamanJars.values().removeIf(j->input.now>j.expected+135);
        rubickPacket(tick);
        for (var e:particles.entrySet()) if (!e.getValue().used && SS_JAR.equals(e.getValue().name))
            shamanJar(e.getKey(),e.getValue());
        for (int id:tablesIn.newUnits) unitStart(id,tick);
        updateInvisibility();
        updateEarthSpirit(tick);
        for (Modifier m:tablesIn.pendingMods) if (bunkerModifier(m.name())) bunker(m);
        ringmasterPops();
        ringmasterSpotlight();
        ringmasterParticles();
        observeBears(tick);
        for (Area z:active.values()) if (!tablesIn.deleted.contains(z.parent)) z.sample();
        voodooAreas(tick);
        fingerBeams(tick);
        lagunaBeams(tick);
        updateHooks(tick);
        if (!launchData.launches.isEmpty() && rules.enabled(CHAKRAM))
            for (var pair:particles.entrySet()) if (CHAKRAM_RETURN.equals(pair.getValue().name) && !pair.getValue().used)
                chakramReturn(pair.getKey(),pair.getValue(),tick);
        if (clockRoster) clockObjects();
        arrivals.clear();
        for (int id:endedParticles) {
            graspLand(id);
            Particle p=particles.get(id);
            if (p!=null) {
                // At point-blank range creation and destruction can be
                // in one packet. Keep the launch but draw no travel time.
                if (BARREL.equals(p.name)) brewParticle(id,p);
                if (p.shot==null && p.name.equals("hoodwink_bushwhack_projectile")) particleStart(id,p);
                if (p.shot!=null) finishShot(p.shot,id,input.now,false);
            }
            Area z=particleAreas.remove(id);
            if (z!=null) {
                int end=input.now;
                if ("jakiro_ice_path".equals(z.cast.key())||"jakiro_dual_breath".equals(z.cast.key())) {
                    // Two game ticks per particle packet. Preserve early
                    // destruction, align quantised normal expiry to CP2/4.
                    int elapsed=input.now-z.packetStart;
                    end=z.from+(elapsed+70<z.normal?elapsed:z.normal);
                }
                z.finish(end);
            }
        }
        graspRings.values().removeIf(ring->input.now>ring.expected+120);
        // Some CPs arrive in a subsequent packet. Retain only the
        // creation window. A consumed instance cannot prove another cast.
        for (var it=particles.entrySet().iterator();it.hasNext();) {
            var pair=it.next();
            Particle p=pair.getValue();
            if (p.age==0 && p.name.startsWith("marci_")) marciImpact(pair.getKey(),p,tick);
            if (POLARITY.equals(p.name) && rules.enabled(POLARITY)) {
                if (endedParticles.contains(pair.getKey()) || input.now-p.created>1200) it.remove();
                else p.age++;
                continue;
            }
            if (MARS_IMPACT.equals(p.name) && rules.enabled(MARS_SPEAR) && input.slot(p.caster)>=0 &&
                    "mars".equals(game.heroName(input.slot(p.caster)))) {
                marsImpacts.add(p);
                it.remove();
                continue;
            }
            if (PLASMA_FX.equals(p.name) && rules.enabled(PLASMA)) {
                boolean ended=endedParticles.contains(pair.getKey());
                plasmaField(p,ended);
                if (ended || input.now-p.created>4500) it.remove();
                else p.age++;
                continue;
            }
            if (STATIC_LINK.equals(p.name) && rules.enabled(STATIC_LINK)) staticLink(pair.getKey(),p,tick);
            if (kezSlot>=0 && KEZ_HOOK.equals(p.name) && rules.enabled(KEZ_CLAW)) {
                kezHook(pair.getKey(),p);
                if (endedParticles.contains(pair.getKey()) || input.now-p.created>4000) {
                    kezHooks.remove(pair.getKey());
                    it.remove();
                } else {p.age++;p.dirty=false;}
                continue;
            }
            if (kezSlot>=0 && p.age==0 && p.name.startsWith("kez_")) kezParticle(p);
            if (FADE_BOLT.equals(p.name) || (FADE_BOLT+"_head").equals(p.name)) fadeBolt(p,tick);
            if (FROST.equals(p.name)||HEAT.equals(p.name)||"jakiro_ice_path".equals(p.name)||
                    "jakiro_macropyre".equals(p.name)||ICE_EDGE.equals(p.name)) {
                jakiroAxis(pair.getKey(),p,tick);
                it.remove();
                continue;
            }
            if (CHAIN_PARTICLE.equals(p.name) && rules.enabled(TIMBER)) {
                timberChain(pair.getKey(),p,tick);
                if (p.used || input.now-p.created>1200 || endedParticles.contains(pair.getKey())) it.remove();
                continue;
            }
            if (p.name.equals("terrorblade_scepter")) terrorWave(p);
            if (p.age==0&&p.name.equals("terrorblade_reflection_cast")&&good(p.owner))
                reflectionStart.put(p.owner,tick);
            nightParticle(p);
            if ("monkey_king_strike".equals(p.name)) {
                boundlessStrike(p,tick);
                it.remove();
                continue;
            }
            if (endedParticles.contains(pair.getKey())) {
                if (p.curve!=null) {
                    if (p.dirty) p.curve.trail.at(input.now,p.origin,0,false);
                    p.curve.finish(pair.getKey(),input.now,false);
                }
                it.remove();continue;
            }
            if (p.dirty || !p.used && GORGON_TELL.equals(p.name)) particleStart(pair.getKey(),p);
            p.dirty=false;
            if (p.shot!=null) {
                if (input.now-p.shot.from>(CG_FLARE.equals(p.name)?15000:5000)) {journal.note("shotNoEnd");it.remove();}
            } else if (p.curve!=null) {
                if (input.now-p.curve.from>15000) {journal.note("trailNoEnd");it.remove();}
            } else if (p.used || ++p.age>3) it.remove();
        }
        if (!staticLinks.isEmpty()) sampleStaticLinks();
        updateNightVoid();
        resolveCallDown(tick);
        // The last wave can be launched in the packet closing its thinker.
        // Keep its full identity through dispatch of all projectile starts.
        updateFlights();
        motionTimes.clear();
        for (Iterator<Area> it=cloneBuffs.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (tablesIn.endedMods.contains(z.serial) || tablesIn.deleted.contains(z.parent) ||
                    integer(n(input.entity(z.parent),"m_iHealth"),1)==0) {
                z.finish(input.now);it.remove();
            } else z.sample();
        }
        for (Iterator<Area> it=beamAreas.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (tablesIn.endedMods.contains(z.serial) || tablesIn.deleted.contains(z.parent)) {
                int end="lina_laguna_blade".equals(z.cast.key())?statusTime(tick,input.slot(z.parent),
                    input.slot(z.bindingName>=0?z.cast.target():z.cast.source()),LAGUNA_MOD,false,input.now):input.now;
                z.finish(end);it.remove();
            }
        }
        // The strike particle often arrives in the very packet deleting
        // the warning thinker. Associate it before closing that interval.
        for (Iterator<Area> it=active.values().iterator();it.hasNext();) {
            Area z=it.next();
            if (DK_FIREBALL.equals(z.cast.key()) && (z.evidence&BattleRules.SPECIAL)!=0 && input.now>=z.from+z.normal ||
                    (z.serial!=0 && tablesIn.endedMods.contains(z.serial)) || tablesIn.deleted.contains(z.parent)
                    || (z.threadParticle>=0 && endedParticles.contains(z.threadParticle))
                    || ((z.serial==0 || ((z.evidence&BattleRules.SUMMON)!=0 &&
                            (SKELETON_WALK.equals(z.cast.key()) || BURNING_ARMY.equals(z.cast.key()))))
                        && integer(n(input.entity(z.parent),"m_iHealth"),1)==0)
                    || (z.serial==0 && ES_STONE.equals(z.cast.key()) && integer(n(input.entity(z.parent),"m_lifeState"),0)!=0)) {
                wheelDurations.remove(z.parent);
                z.finish(chakramTurns.getOrDefault(z.cast.id(),DK_FIREBALL.equals(z.cast.key())?Math.min(input.now,z.from+z.normal):input.now));it.remove();
            }
        }
        if (!snapArcs.isEmpty()) snapArcs.values().removeIf(a->tablesIn.endedMods.contains(a.serial)||tablesIn.deleted.contains(a.handle)||input.now-a.cast.time()>6000);
        chakramTurns.clear();
        endMotions(tick);
        expireSpringReleases();
        // A final trail patch can arrive in the packet removing Surge.
        if (!surging.isEmpty()) surging.keySet().removeAll(tablesIn.endedMods);
        snareVectors.clear();tablesIn.pendingMods.clear();tablesIn.endedMods.clear();tablesIn.newUnits.clear();endedParticles.clear();
    }
    void tick(int t,int pickedUp,boolean synthetic) throws IOException {
        input.advance(millis(game.estimatedClock()),t);
        Arrays.fill(monkeyCuts,false);
        if (t==game.startTick()) {kezSlot=input.slot("kez");phoenixSlot=input.slot("phoenix");}
        if (t==game.startTick()) tablesIn.pendingMods.addAll(tablesIn.modifiers.values());
        innates.tick(game,entities,input.slots,tablesIn.deleted,input.now);
        while (!commands.orders.isEmpty() && t-commands.orders.peekFirst().tick()>200) commands.orders.removeFirst();
        while (!castIndex.recent.isEmpty() && input.now-castIndex.recent.peekFirst().time()>10000) {
            int old=castIndex.recent.removeFirst().id();
            hammerWarnings.remove(old);flashes.remove(old);whipTimes.remove(old);
            tideRavageDone.remove(old);tideAnchorDone.remove(old);
        }
        for (int id:groundShields) {
            Entity e=input.entity(id);
            Point p=position(e);
            if (e!=null && name(e).equals("CDOTA_Item_Physical") && p!=null)
                journal.add(journal.shields,input.now,0,-1,id,x(p),y(p),input.mask(e),t);
        }
        groundShields.clear();
        if (pickedUp>=0) {
            Point p=position(game.hero(pickedUp));
            journal.add(journal.globals,input.now,5,pickedUp,x(p),y(p),t);
        }
        lightningHands(t);
        if (t==game.startTick() || !dazzleRoster) dazzleRoster=game.heroNames().contains("dazzle");
        if (dazzleRoster) updateDazzle(t);
        if (!clockRoster && t==game.startTick()) clockRoster=game.heroNames().contains("rattletrap");
        if (t==game.startTick()) {
            lancer=input.slot(PL);knight=input.slot(CK);ember=input.slot(EMBER);terrorRoster=input.slot("terrorblade")>=0;
            leshrac=input.slot("leshrac");sbSlot=input.slot("spirit_breaker");dkSlot=input.slot("dragon_knight");vsSlot=input.slot(VS);
        }
        recordLogs();
        if (!livePhases.isEmpty()) finishPhases(input.now,false);
        if (terrorRoster) terrorPacket(t);
        if (lancer>=0||knight>=0||terrorRoster||vsSlot>=0) replicaTick(t);
        if (!synthetic && vsSlot>=0) updateVengeSwaps(t);
        if (ember>=0) {
            emberTick(t);
            if (dash!=null) actors.paths[ember].at(input.now,position(game.hero(ember)),input.mask(game.hero(ember)),false);
        }
        if (leshrac>=0) leshracTick(t);
        if (sbSlot>=0 && !synthetic) breakerPacket(t);
        stateTimes.clear();
        actions(t);
        updateChannels(t);
        maledictSounds.clear();
        shadowBurstSounds.clear();
        updateObjects(t);
        if (kezSlot>=0) {
            // An interpolated tick repeats the preceding snapshot. Including
            // it would double the measured speed on the next real packet.
            if (!synthetic) kezMotion();
            kezTrees.clear();
            kezEchoTime=kezDanceTime=kezPullStart=kezPullEnd=-1;
        }
        tideKrakenPurgeLogs.clear();
        sampleIoSpirits();
        for (int j=0;j<10;j++) {
            Entity e=game.hero(j);
            Point p=position(e);
            List<Integer> log=actors.life.get(j);
            if (!game.active()) trimAfter(log,2,input.now);
            int alive=integer(n(e,"m_iHealth"),0)>0?1:0;
            boolean change=log.isEmpty()||log.get(log.size()-1)!=alive;
            if (change) {log.add(input.now);log.add(alive);}
            if ((alive==1 && ((t&1)==0 || monkeyCuts[j] || actors.instantCuts.contains(j) || actors.paths[j].oldMask!=game.mask(j))) || change || !game.active())
                actors.paths[j].at(input.now,j==heldLuna?heldLunaPoint:p,game.mask(j),change || monkeyCuts[j] || actors.instantCuts.contains(j) || alive==0);
            actors.previous[j]=p;
            actors.previousHeroHandle[j]=handle(e);
            actors.previousHeroAlive[j]=alive==1;
            actors.previousHeroMask[j]=game.mask(j);
            if ((t&1)==0 || pickedUp==j || triggered.contains(j)) {
                int held=0;
                for (int s=0;s<9;s++) {
                    Entity item=game.reference(e,"m_hItems."+SHORT[s]);
                    if ("aegis".equals(game.entityKey(item,"item"))) {held=handle(item);break;}
                }
                if (good(held) && held!=aegis[j])
                    journal.add(journal.shields,input.now,1,j,held,x(p),y(p),game.mask(j),t);
                if (good(aegis[j]) && aegis[j]!=held && !triggered.contains(j))
                    journal.add(journal.shields,input.now,4,j,aegis[j],0,0,game.mask(j),t);
                aegis[j]=held;
            }
        }
        triggered.clear();
        actors.instantCuts.clear();
        for (int h:tablesIn.deleted) {objectives.remove(h);objectiveHealth.remove(h);bears.remove(h);wardFlightOrigins.remove(h);}
        for (Entity e:objectives.values()) objectiveHealth.put(e.getHandle(),integer(n(e,"m_iHealth"),0));
        tablesIn.deleted.clear();
        tablesIn.removedThinkers.clear();removedWisps.clear();
    }

    private record SelfCast(int slot,String skill,int tick) {}
    private record SelfStart(int cast,int from,int normal) {}
    private void statusChannels(List<Object> events) throws IOException {
        Set<Integer> measured=new HashSet<>();
        for (Object[] h:journal.channels) measured.add((int)h[2]);
        Map<SelfCast,Integer> candidates=new HashMap<>();
        Map<Integer,String> keys=new HashMap<>();
        for (var pair:journal.names.entrySet()) if (rules.statusChannel(pair.getKey()))
            keys.put(pair.getValue(),pair.getKey());
        if (keys.isEmpty()) return;
        for (int i=0;i<journal.casts.size();i++) {
            Object[] c=journal.casts.get(i);
            String skill=keys.get((int)c[1]);
            if (skill==null || (int)c[2]<0 || !good((int)c[6])) continue;
            SelfCast ref=new SelfCast((int)c[2],skill,(int)c[8]);
            candidates.merge(ref,i,(a,b)->-1);
        }
        // Use the exact tick of the caster's own activation and its own
        // matching removal. Never infer a duration from the last arrow.
        Map<String,SelfStart> live=new HashMap<>();
        for (Object value:events) {
            Object[] e=(Object[])value;
            if (!(e[9] instanceof String k) || !rules.statusChannel(k) ||
                    !("modifier_"+k).equals(e[5]) || e[3]==null || !e[3].equals(e[4])) continue;
            int slot=input.slot((String)e[4]);
            if (slot<0) continue;
            int time=millis(((Number)e[1]).doubleValue());
            String id=k+"/"+slot;
            if ("modifier_add".equals(e[2])) {
                live.remove(id);
                int i=candidates.getOrDefault(new SelfCast(slot,k,(int)e[0]),-1);
                if (i<0 || measured.contains(i)) continue;
                Object[] c=journal.casts.get(i);
                if (Math.abs(time-(int)c[0])>70) continue;
                int normal=e[7] instanceof Number n && n.doubleValue()>0 ?
                    millis(n.doubleValue()):BattleCatalog.channel(k,(int)c[9]);
                live.put(id,new SelfStart(i,time,normal));
            } else if ("modifier_remove".equals(e[2])) {
                SelfStart start=live.remove(id);
                if (start==null || time<start.from || !measured.add(start.cast)) continue;
                Object[] c=journal.casts.get(start.cast);
                journal.add(journal.channels,start.from,time,start.cast,start.normal,c[6],0,0,-1);
            }
        }
    }
    // The Ancient can fall while a scroll is still channeling. A live
    // self modifier and its scroll must agree with the open channel.
    // Clip it to the last packet without inferring a landing or a cancel.
    private void terminalTeleports() throws IOException {
        Integer status=journal.names.get("modifier_teleporting");
        if (status==null) return;
        for (Channel ch:openChannels.values()) {
            Cast c=ch.cast();
            if (ch.tp()==null || ch.tp().destination()==null || ch.normal()<=0 ||
                    !c.key().equals("item_tpscroll") || c.slot()<0 || c.tick()!=ch.packetStart().tick() ||
                    !good(c.ability()) || !good(c.source())) continue;
            Object[] link=heroEffects.get(ch.tp().serial());
            if (link==null || !status.equals(link[2]) || (int)link[1]!=c.slot() ||
                    (int)link[6]!=c.source() || (int)link[7]!=c.source() || (int)link[11]!=c.ability() ||
                    (int)link[9]>=0 || (int)link[10]!=ch.normal()) continue;
            int start=Math.max(ch.start(),(int)link[0]);
            if (start>input.now || input.now-(int)link[0]>=ch.normal()) continue;
            journal.add(journal.channels,start,input.now+1,c.id(),ch.normal(),c.ability(),x(ch.tp().destination()),y(ch.tp().destination()),
                -3,c.tick(),ch.tp().serial());
        }
    }
    Map<String,Object> finish(List<Object> events) throws IOException {
        for (RaisedShield shield:shieldsUp) shield.close(input.now+1);
        if (input.slot("luna")>=0 && rules.enabled(LUCENT)) journal.diagnostics.put("lunaEvidence",1);
        for (Area z:lunaAreas.values()) {
            z.evidence|=BattleRules.CLIPPED;
            z.finish(input.now+1);
        }
        statusChannels(events);
        for (PhoenixCue z:phoenixDives.values()) z.close(input.now+1,3);
        for (PhoenixCue z:phoenixEggs.values()) z.close(input.now+1,0);
        for (PhoenixRay r:phoenixRays.values()) if (r.cue!=null) r.cue.close(input.now+1,0);
        for (Tongue tongue:tongues) tongue.finish(input.now+1);
        terminalTeleports();
        for (Channel ch:openChannels.values()) if (TRICKS.equals(ch.cast().key()) && riki(ch.cast()) && input.now>=ch.start()) {
            Area z=tricksAreas.get(ch.cast().ability());
            if (z!=null) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
            journal.add(journal.channels,ch.start(),input.now+1,ch.cast().id(),ch.normal(),ch.cast().ability(),0,0,-3);
        }
        for (Channel ch:openChannels.values()) if (DEATH_WARD.equals(ch.cast().key()) && isWitchDoctorHandle(ch.cast().source()) && input.now>=ch.start())
            journal.add(journal.channels,ch.start(),input.now+1,ch.cast().id(),ch.normal(),ch.cast().ability(),0,0,-3);
        for (Channel ch:openChannels.values()) if (BARRAGE.equals(ch.cast().key()) && rules.enabled(BARRAGE) && input.now>=ch.start())
            journal.add(journal.channels,ch.start(),input.now+1,ch.cast().id(),ch.normal(),ch.cast().ability(),0,0,-3,x(ch.cast().click()),y(ch.cast().click()));
        for (Channel ch:openChannels.values()) if (monkeySpring(ch.cast()) && input.now>=ch.packetStart().time())
            journal.add(journal.channels,ch.packetStart().time(),input.now+1,ch.cast().id(),ch.normal(),ch.cast().ability(),0,0,-3,ch.packetStart().tick(),0,0);
        for (int j=0;j<10;j++) for (int kind=0;kind<2;kind++) stopMonkeyMark(j,kind,input.now+1,false);
        for (Area z:active.values()) {
            z.evidence|=BattleRules.CLIPPED;
            z.finish(input.now+1);
        }
        for (Area z:cloneBuffs.values()) {
            z.evidence|=BattleRules.CLIPPED;
            z.finish(input.now+1);
        }
        for (Area z:beamAreas.values()) {
            z.evidence|=BattleRules.CLIPPED;
            z.finish(input.now+1);
        }
        for (Area z:particleAreas.values()) {
            // Only a measured wall still inside its 7.42 duration can
            // reach the end of the replay without a destruction packet.
            // A particle with unknown lifetime is not an open-ended area.
            if ((z.axisEnd!=null || snapSkill(z.cast.key())) && z.normal>input.now-z.from) {
                z.evidence|=BattleRules.CLIPPED;
                z.finish(input.now+1);
            } else journal.note("particleNoEnd");
        }
        // Projectiles already in flight stay visible through the last
        // observed tick. A clipped segment supplies no evidence of a hit.
        for (var pair:particles.entrySet()) {
            Particle p=pair.getValue();
            if (p.curve!=null) p.curve.finish(pair.getKey(),input.now+1,true);
            if (p.shot!=null) finishShot(p.shot,pair.getKey(),input.now+1,true);
        }
        for (Tracking f:tracking.values()) f.finish(input.now+1,5);
        for (Object[] f:linear.values()) {
            Object[] row=Arrays.copyOf(f,21);
            row[1]=input.now+1;row[20]=BattleRules.CLIPPED;
            journal.add(journal.flights,row);
        }
        for (Hook h:hooks.values()) {
            if (h.cast==null || h.origin==null || h.maxEnd==null) continue;
            if (!h.outEmitted) {
                int w=h.width>0?Math.round(h.width):100;
                emitHookLeg(h,h.startTime,input.now+1,h.origin,h.maxEnd,-1,0,w,true);
            } else if (!h.ended) {
                Point retTo=h.returnAnchor!=null?h.returnAnchor
                    :(h.caught?h.origin:(position(input.entity(h.caster))!=null?position(input.entity(h.caster)):h.origin));
                int tSlot=h.caught?input.slot(h.victim):-1,tHandle=h.caught?h.victim:0;
                emitHookLeg(h,h.turnTime,input.now+1,h.catchPoint!=null?h.catchPoint:h.maxEnd,retTo,tSlot,tHandle,0,true);
            }
        }
        List<Object> tracks=new ArrayList<>();
        for (Path p:actors.paths) tracks.add(p.data);
        Map<String,Object> out=new LinkedHashMap<>();
        if (fist!=null) fist.close(input.now+1,null);
        for (Remnant r:burning.values()) r.close(input.now+1,null,false);
        if (!remnants.isEmpty()) out.put("remnants",remnants);
        closeLeshracAuras(input.packetTick,true);
        for (StaticLink s:staticLinks.values()) s.close(input.now+1);
        finishPhases(input.now+1,true);
        for (Replica r:copies.values()) r.close(input.now+1);
        if (!sunders.isEmpty()) out.put("sunders",sunders);
        if (!replicas.isEmpty()) out.put("replicas",replicas);
        if (!phases.isEmpty()) out.put("phases",phases);
        // Append innate names after the existing dictionaries are complete.
        List<Object[]> passives=new ArrayList<>();
        for (BattleInnates.Span s:innates.finish(input.now+1)) {
            int ability=journal.key(s.key()),state=journal.key(s.modifier());
            if (ability<0 || state<0) {journal.note("unknownInnate");continue;}
            journal.add(passives,s.start(),Math.min(input.now+1,s.end()),s.slot(),s.hero(),s.handle(),
                ability,state,s.serial(),s.count());
        }
        for (BaneState s:baneLive.values()) s.close(input.now+1);
        if (!baneStates.isEmpty()) out.put("baneStates",baneStates);
        for (MedusaGaze mark:medusaGazes.values()) mark.finish(input.now+1);
        for (TrackedDebuff state:trackedDebuffs.values()) state.close(input.now+1);
        if (!venomancerStates.isEmpty() || game.heroNames().contains("venomancer") && rules.enabled(PLAGUE))
            out.put("venomancerStates",venomancerStates);
        if (!plagueWards.isEmpty()) out.put("plagueWards",plagueWards);
        for (EsState state:esStatesActive.values()) state.close(input.now+1,false);
        for (EsFlow flow:esFlowsActive.values()) flow.close(input.now+1,4);
        for (DazzleProjection z:dazzleLive.values()) z.finish(input.now+1);
        if (!dazzleProjection.isEmpty()) out.put("dazzleProjection",dazzleProjection);
        for (DeathWardCue ward:deathWardCues.values()) ward.finish(input.now+1);
        for (TideAnchor anchor:liveTideAnchors.values()) anchor.finish(input.now+1);
        out.put("version",1);out.put("names",new ArrayList<>(journal.names.keySet()));
        if (!medusaGazeRows.isEmpty()) out.put("medusaGaze",medusaGazeRows);
        if (game.heroNames().contains("silencer")&&
                (rules.enabled(SIL_LAST)||rules.enabled(SIL_GLOBAL)||rules.enabled(SIL_CURSE)))
            out.put("silencerStates",silencerStates);
        if (!brewStates.isEmpty()) out.put("brewStates",brewStates);
        if (game.heroNames().contains("earth_spirit")&&
                (rules.enabled(ES_STONE)||rules.enabled(ES_SMASH)||rules.enabled(ES_ROLL)
                    ||rules.enabled(ES_GRIP)||rules.enabled(ES_MAG)||rules.enabled(ES_PETRIFY))) {
            out.put("earthSpiritStates",earthSpiritStates);
            out.put("earthSpiritFlows",earthSpiritFlows);
        }
        for (int j=0;j<10;j++) endIoOrbit(j,input.now+1);
        if (!ioSpiritRows.isEmpty()) out.put("ioSpirits",ioSpiritRows);
        for (Relocation leg:relocating.values()) leg.stop(input.now+1);
        if (!relocateRows.isEmpty()) out.put("relocates",relocateRows);
        if (!deathWardRows.isEmpty()) out.put("deathWards",deathWardRows);
        if (!spiritBears.isEmpty()) out.put("spiritBears",spiritBears);
        if (phoenixSlot>=0) out.put("phoenixCues",phoenixCues);
        for (FirePull pull:firePulls.values()) pull.finish(input.now+1,null,0);
        if (!brewSpirits.isEmpty()) out.put("brewSpirits",brewSpirits);
        if (!brewPulls.isEmpty()) out.put("brewPulls",brewPulls);
        if (!deathTombs.isEmpty()) out.put("deathTombs",deathTombs);
        if (!tideAnchors.isEmpty()) out.put("tideAnchors",tideAnchors);
        if (!passives.isEmpty()) out.put("innates",passives);
        for (Spotlight spot:spotlights.values()) {spot.area.evidence|=BattleRules.CLIPPED;spot.area.finish(input.now+1);}
        for (Area z:nightFearAreas.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        Integer shukuchiId=journal.names.get(WEAVER_SHUKUCHI_MOD),swarmId=journal.names.get(WEAVER_SWARM_MOD);
        for (Stealth s:stealth.values()) if (s.walk!=null) {
            Object[] link=heroEffects.get(s.modifier.serial());
            if (link!=null) link[9]=input.now+1;
        }
        if (shukuchiId!=null || swarmId!=null) for (Object[] row:heroEffects.values()) {
            if (row[2].equals(shukuchiId)||row[2].equals(swarmId)) row[9]=input.now+1;
        }
        for (int serial:nightEndsOnDeath.keySet()) {
            Object[] row=heroEffects.get(serial);
            if (row!=null) row[9]=input.now+1;
        }
        for (SeerUnit u:seerLive.values()) u.finish(input.now+1);
        if (!seerUnits.isEmpty()) out.put("seerUnits",seerUnits);
        for (Area z:xMarks.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        if (!fadeBolts.isEmpty()) out.put("fadeBolts",fadeBolts);
        if (!spellSteals.isEmpty()) out.put("spellSteals",spellSteals);
        for (Area z:lifts.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        for (Area z:ridges.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        for (Area z:stompWarnings.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        for (Connection passenger:centaurPassengers.values()) passenger.close(input.now+1,true);
        for (CentaurMark mark:centaurMarks.values()) mark.row[9]=input.now+1;
        for (TideMark mark:tideMarks.values()) mark.row[9]=input.now+1;
        for (Area z:trollAxes.values()) {z.evidence|=BattleRules.CLIPPED;z.finish(input.now+1);}
        for (Connection s:trollTrances.values()) s.close(input.now+1,true);
        for (Connection s:connecting.values()) s.close(input.now+1,true);
        for (DrainLeg leg:draining.values()) closeDrain(leg,input.now+1,true);
        if (!connections.isEmpty()) out.put("connections",connections);
        for (WindTarget w:windLive) w.close(input.now+1);
        if (game.heroNames().contains("windrunner") && rules.enabled(WR_SHACKLE) && rules.enabled(WR_FOCUS))
            out.put("windTargets",windTargets);
        if (!ioTethers.isEmpty()) out.put("ioTethers",ioTethers);
        out.put("casts",journal.casts);out.put("regions",journal.regions);out.put("flights",journal.flights);
        if (!journal.actions.isEmpty()) out.put("actions",journal.actions);
        out.put("moves",journal.moves);out.put("channels",journal.channels);out.put("links",journal.links);
        if ((rules.enabled("monkey_king_tree_dance") || rules.enabled("monkey_king_primal_spring") ||
                rules.enabled("monkey_king_transfiguration")) && game.heroNames().contains("monkey_king"))
            out.put("heroMarks",heroMarks);
        if (!swaps.isEmpty()) out.put("swaps",swaps);
        out.put("hits",journal.hits);out.put("globals",journal.globals);out.put("life",actors.life);
        Map<String,Object> audit=new TreeMap<>(journal.diagnostics);
        if (game.heroNames().contains("mars") && rules.enabled(MARS_SPEAR)) audit.put("marsEvidence",1);
        if (game.heroNames().contains("lina") && rules.enabled(DRAGON_SLAVE) &&
                rules.enabled("lina_laguna_blade")) audit.put("linaEvidence",1);
        if (rules.enabled(NIGHT_VOID) && rules.enabled(NIGHT_FEAR) && rules.enabled(NIGHT_DARKNESS) &&
                game.heroNames().contains("night_stalker")) audit.put("nightStalkerEvidence",1);
        audit.put("unassigned",new ArrayList<>(journal.unknown.values()));
        if (game.heroNames().contains("centaur") &&
                (rules.enabled(CENTAUR_STOMP)||rules.enabled(CENTAUR_STAMPEDE)||rules.enabled(CENTAUR_HORSE)))
            audit.put("centaurEvidence",1);
        if (game.heroNames().contains("tidehunter") &&
                (rules.enabled(TIDE_GUSH)||rules.enabled(TIDE_KRAKEN)||rules.enabled(TIDE_ANCHOR)
                    ||rules.enabled(TIDE_RAVAGE)||rules.enabled(TIDE_DEAD)))
            audit.put("tidehunterEvidence",1);
        out.put("paths",tracks);out.put("shields",journal.shields);out.put("diagnostics",audit);
        return out;
    }
}
