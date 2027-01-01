package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.Entity;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;

/** Observe both raw entity handles from the start tick. The input
 * contains no expected removal time, and no replay JSON is read. */
@UsesEntities
public final class TetherHealthAudit {
    private record Pair(int tick, int caster, int target) {}
    private record Frame(int tick, int ms, int casterHP, int targetHP) {}
    private final Map<Pair, Frame> pending = new LinkedHashMap<>();
    @Insert private Entities entities;
    private Entity rules;
    private int first = -1, pauseBase;
    private boolean done;

    @OnEntityCreated public void onCreate(Entity e) {
        if (name(e).endsWith("GamerulesProxy")) rules = e;
    }

    private int hp(int handle) {
        Entity e = entities.getByHandle(handle);
        return e == null ? -1 : integer(n(e, "m_iHealth"), -1);
    }

    @OnTickEnd public void tick(Context c, boolean synthetic) throws IOException {
        if (done || rules == null || real(n(rules, "m_pGameRules.m_flGameStartTime"), 0) <= 0) return;
        int paused = integer(n(rules, "m_pGameRules.m_nTotalPausedTicks"), 0);
        int now = c.getTick();
        if (first < 0) {
            first = now;
            pauseBase = paused;
        }
        done = real(n(rules, "m_pGameRules.m_flGameEndTime"), 0) > 0;
        int ms = (int) Math.round((now - first - paused + pauseBase) * (double)c.getMillisPerTick());
        for (var it = pending.entrySet().iterator(); it.hasNext();) {
            var entry = it.next();
            Pair p = entry.getKey();
            if (p.tick > now) continue;
            Frame previous = entry.getValue();
            int casterHP = hp(p.caster), targetHP = hp(p.target);
            if (casterHP > 0 && targetHP > 0) {
                entry.setValue(new Frame(now, ms, casterHP, targetHP));
                continue;
            }
            if (previous == null) throw new IOException("Missing live start " + p);
            System.out.println(p.tick + " " + p.caster + " " + p.target + " "
                + previous.tick + " " + previous.ms + " " + previous.casterHP + " " + previous.targetHP
                + " " + now + " " + ms + " " + casterHP + " " + targetHP);
            it.remove();
        }
    }

    public static void main(String[] args) throws Exception {
        var observer = new TetherHealthAudit();
        for (int i = 1; i < args.length; i += 3) {
            observer.pending.put(new Pair(Integer.parseInt(args[i]), Integer.parseInt(args[i + 1]),
                    Integer.parseInt(args[i + 2])), null);
        }
        try (var source = new MappedFileSource(args[0])) {
            new SimpleRunner(source).runWith(observer);
        }
        if (!observer.done || !observer.pending.isEmpty() || System.out.checkError())
            throw new IOException("Incomplete tether observations " + observer.pending);
    }
}
