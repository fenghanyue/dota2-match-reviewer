package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.util.*;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Order;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;

// Use the selected unit at the exact packet of an upgrade discrepancy.
// Route every requested slot through its own diagnostic on the same packet pass.
public final class UpgradeAudit {
    interface Probe {
        List<String> fields(ReplayExport game, int slot, int handle);
    }

    private final ReplayExport game;
    private final Set<Integer> ticks;

    UpgradeAudit(ReplayExport game, Set<Integer> ticks) {
        this.game = game;
        this.ticks = ticks;
    }

    @Order(2) @OnTickEnd public void tick(Context ctx, boolean synthetic) {
        int t = ctx.getTick();
        if (synthetic || !ticks.remove(t)) return;
        for (int i = 0; i < game.roster.heroes.length; i++) {
            var hero = game.roster.heroes[i];
            String id = game.roster.heroNames[i];
            if (hero == null || id == null) continue;
            Probe probe = BattleAuditRegistry.UPGRADES.get(id);
            if (probe == null) continue;
            int handle = hero.getHandle();
            var fields = new ArrayList<>(List.of(game.id, "" + t, "" + i, "" + handle));
            fields.addAll(probe.fields(game, i, handle));
            System.out.println(String.join("\t", fields));
        }
    }

    public static void main(String[] args) throws Exception {
        Set<Integer> ticks = new TreeSet<>();
        for (int j = 1; j < args.length; j++) ticks.add(Integer.parseInt(args[j]));
        ReplayExport game;
        try (var src = new MappedFileSource(args[0])) {
            var d = Clarity.infoForSource(src).getGameInfo().getDota();
            game = new ReplayExport(Long.toUnsignedString(d.getMatchId()), d.getGameWinner(),
                d.getGameMode(), Writer.nullWriter(), (a, b, c) -> {}, 0);
        }
        try (var src = new MappedFileSource(args[0])) {
            new SimpleRunner(src).runWith(game, new UpgradeAudit(game, ticks));
        }
        if (game.clock.endTick < 0 || !ticks.isEmpty()) throw new IOException("Incomplete replay or missing ticks " + ticks);
    }
}
