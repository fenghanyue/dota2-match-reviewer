package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.zip.GZIPOutputStream;
import skadistats.clarity.Clarity;
import skadistats.clarity.processor.runner.SimpleRunner;
import skadistats.clarity.source.MappedFileSource;

/**
 * Independent evidence for the battle tests. Every observer receives the
 * original packets in one Clarity run. No replay JSON or scene is an input.
 * This class is not compiled into the app or either production exporter.
 */
public final class BattleAuditRun implements AutoCloseable {
    private final Path directory;
    private final Map<String,PrintStream> streams = new LinkedHashMap<>();

    private BattleAuditRun(Path directory) throws IOException {
        this.directory = Files.createDirectory(directory);
    }

    private PrintStream open(String key) throws IOException {
        var file = Files.newOutputStream(directory.resolve(key + ".gz"), StandardOpenOption.CREATE_NEW);
        var stream = new PrintStream(new BufferedOutputStream(new GZIPOutputStream(file), 65536), false, StandardCharsets.UTF_8);
        streams.put(key,stream);
        return stream;
    }

    private void run(String input, Set<String> extra) throws Exception {
        var orders = new AimAudit(-1,0,0,0);
        var auras = new AuraAudit();
        var units = new CreepAudit();
        var treads = new PrintWriter(open("treads"));
        var projectiles = new ProjectileAudit();
        var shields = new SphereAudit();
        var strikes = new StrikeAudit();
        var echoes = new FalconAudit();
        var connections = new ConnectionAudit();
        var objects = new BattleObjectAudit();
        orders.output = open("orders");
        auras.output = open("auras");
        auras.includeControls(open("item-controls"));
        units.output = open("units");
        projectiles.output = open("projectiles");
        shields.output = open("shields");
        strikes.output = open("strikes");
        echoes.output = open("falcon");
        connections.output = open("connections");
        objects.output = open("objects");
        var readers = new ArrayList<Object>(List.of(orders, auras, units, new TreadsAudit(treads),
            projectiles, shields, strikes, echoes, connections, objects));
        LionAudit lion = null;
        EddaAudit edda = null;
        if (extra.remove("lion")) {
            lion = new LionAudit();
            lion.output = open("lion");
            readers.add(lion);
        }
        if (extra.remove("pudge")) {
            var pudge = new PudgeAudit();
            pudge.output = open("pudge");
            readers.add(pudge);
        }
        if (extra.remove("invoker")) {
            var invoker = new InvokerAudit();
            invoker.output = open("invoker");
            readers.add(invoker);
        }
        if (extra.remove("edda")) {
            try (var src = new MappedFileSource(input)) {
                var d = Clarity.infoForSource(src).getGameInfo().getDota();
                var game = new ReplayExport(Long.toUnsignedString(d.getMatchId()), d.getGameWinner(),
                    d.getGameMode(), Writer.nullWriter(), (a,b,c) -> {}, 0);
                edda = new EddaAudit(game);
                edda.output = open("edda");
                readers.add(game);
                readers.add(edda);
            }
        }
        if (!extra.isEmpty()) throw new IllegalArgumentException("Unknown audit " + extra);
        try (var src = new MappedFileSource(input)) {
            new SimpleRunner(src).runWith(readers.toArray());
        }
        if (treads.checkError()) throw new IOException("Writing treads observations failed");
        units.verifyComplete();
        auras.verifyComplete();
        projectiles.verifyComplete();
        shields.verifyComplete();
        echoes.verifyComplete();
        connections.verifyComplete();
        objects.verifyComplete();
        if (lion != null) lion.verifyComplete();
        if (edda != null) edda.verifyComplete();
    }

    @Override public void close() throws IOException {
        var failures = new ArrayList<String>();
        for (var pair : streams.entrySet()) {
            var out = pair.getValue();
            out.close();
            if (out.checkError()) failures.add(pair.getKey());
        }
        if (!failures.isEmpty()) throw new IOException("Failed writing " + failures);
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 2) throw new IllegalArgumentException("input.dem new-output-dir [lion pudge invoker edda]");
        try (var audit = new BattleAuditRun(Path.of(args[1]))) {
            audit.run(args[0], new TreeSet<>(Arrays.asList(args).subList(2,args.length)));
        }
    }
}
