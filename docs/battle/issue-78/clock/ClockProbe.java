package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import java.io.IOException;
import java.io.Writer;
import java.lang.reflect.Field;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Order;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.processor.runner.SimpleRunner;
import skadistats.clarity.source.MappedFileSource;

// Compile only beside the frozen historical ReplayExport and InnateAudit sources.
// Read their private rows after the original observer, leaving each input file intact.
public final class ClockProbe {
    private final ReplayExport game;
    private final Map<?, ?> rows;
    private final Set<String> remaining = new HashSet<>(List.of(System.getProperty("skills").split(",")));
    private Boolean previousPause;
    private Field firstChange;

    ClockProbe(ReplayExport game, InnateAudit audit) throws ReflectiveOperationException {
        this.game = game;
        Field field = InnateAudit.class.getDeclaredField("rows");
        field.setAccessible(true);
        rows = (Map<?, ?>) field.get(audit);
    }

    @Order(3) @OnTickEnd
    public void tick(Context ctx, boolean synthetic) throws ReflectiveOperationException {
        if (!game.active || synthetic) return;
        int tick = ctx.getTick();
        boolean paused = game.pauseStart >= 0;
        if (previousPause == null || previousPause != paused) {
            report(tick, paused ? "pause" : "resume", -1);
            previousPause = paused;
        }
        for (var keys = remaining.iterator(); keys.hasNext();) {
            String key = keys.next();
            Object row = rows.get(key);
            if (row == null) continue;
            if (firstChange == null) {
                firstChange = row.getClass().getDeclaredField("changed");
                firstChange.setAccessible(true);
            }
            int change = firstChange.getInt(row);
            if (change < 0) continue;
            report(tick, key, change);
            keys.remove();
        }
    }

    private void report(int tick, String event, int change) {
        int total = integer(n(game.rules, "m_pGameRules.m_nTotalPausedTicks"), -1);
        System.err.printf(Locale.ROOT, "EVIDENCE\t%s\t%d\t%d\t%d\t%d\t%d\t%d\t%.12f%n",
            event, tick, game.startTick, game.pausedTicks, total,
            Math.round(game.estimatedClock * 1000), change, game.tickMs);
    }

    public static void main(String[] args) throws Exception {
        Map<String, String> wanted = new HashMap<>();
        for (int i = 1; i < args.length; i++) {
            String[] pair = args[i].split("=");
            wanted.put(pair[0], pair[1]);
        }
        ReplayExport game;
        try (var source = new MappedFileSource(args[0])) {
            var info = Clarity.infoForSource(source).getGameInfo().getDota();
            game = new ReplayExport(Long.toUnsignedString(info.getMatchId()), info.getGameWinner(),
                info.getGameMode(), Writer.nullWriter(), (a, b, c) -> {}, 0);
        }
        var audit = new InnateAudit(game, wanted);
        var observer = new ClockProbe(game, audit);
        try (var source = new MappedFileSource(args[0])) {
            new SimpleRunner(source).runWith(game, audit, observer);
        }
        if (game.endTick < 0) throw new IOException("Incomplete replay");
        var report = InnateAudit.class.getDeclaredMethod("report");
        report.setAccessible(true);
        report.invoke(audit);
    }
}
