package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.*;
import java.util.*;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Order;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;

// The book has neither a regular cast log nor a persistent self modifier.
// Read the selected hero's inventory, skill levels and point budget directly.
public final class EddaAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new EddaAudit(session.state());
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    private final ReplayExport game;
    private static final String HERO = "winter_wyvern", BOOK = "eldwurms_edda";
    private static final List<String> SKILLS = List.of(HERO + "_" + BOOK, HERO + "_arctic_burn",
        HERO + "_splinter_blast", HERO + "_cold_embrace");
    private int slot = -1;
    private String previous = "";

    EddaAudit(ReplayExport game) { this.game = game; }

    @Order(2) @OnTickEnd public void tick(Context ctx, boolean synthetic) {
        if (synthetic || !game.clock.active) return;
        if (slot < 0) slot = Arrays.asList(game.roster.heroNames).indexOf(HERO);
        if (slot < 0) return;
        var hero = game.roster.heroes[slot];
        if (hero == null) return;
        int pos = -1, book = -1, innate = -1;
        for (int i = 0; i < 18; i++) {
            var item = game.raw.reference(hero, "m_hItems." + SHORT[i]);
            if (BOOK.equals(game.raw.entityKey(item, "item"))) {
                pos = i;
                book = item.getHandle();
                break;
            }
        }
        int[] levels = {-1, -1, -1, -1};
        for (int i = 0; i < 32; i++) {
            var ability = game.raw.reference(hero, "m_vecAbilities." + SHORT[i]);
            String key = game.raw.entityKey(ability, "ability");
            int j = key == null ? -1 : SKILLS.indexOf(key);
            if (j < 0) continue;
            if (j == 0) innate = ability.getHandle();
            levels[j] = integer(n(ability, "m_iLevel"), -1);
        }
        String values = String.join("\t", "" + slot, "" + hero.getHandle(), "" + n(hero, "m_iCurrentLevel"),
            "" + n(hero, "m_iTotalAbilityPoints"), "" + n(hero, "m_iAbilityPoints"), "" + pos, "" + book,
            "" + innate, "" + levels[0], "" + levels[1], "" + levels[2], "" + levels[3],
            "" + n(hero, "m_flIntellect"), "" + n(hero, "m_flIntellectTotal"));
        if (values.equals(previous)) return;
        previous = values;
        output.println(game.id + "\t" + ctx.getTick() + "\t" + Math.round(1000 * game.clock.estimatedClock) + "\t" + values);
    }

    void verifyComplete() throws IOException {
        if (game.clock.endTick < 0 || previous.isEmpty()) throw new IOException("Incomplete replay or missing hero");
    }

    public static void main(String[] args) throws Exception {
        ReplayExport game;
        try (var src = new MappedFileSource(args[0])) {
            var d = Clarity.infoForSource(src).getGameInfo().getDota();
            game = new ReplayExport(Long.toUnsignedString(d.getMatchId()), d.getGameWinner(),
                d.getGameMode(), Writer.nullWriter(), (a, b, c) -> {}, 0);
        }
        var audit = new EddaAudit(game);
        try (var src = new MappedFileSource(args[0])) {
            new SimpleRunner(src).runWith(game, audit);
        }
        audit.verifyComplete();
    }
}
