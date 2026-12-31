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
    interface Attach { void subscribe(BattleAuditRun session, String name) throws Exception; }
    interface Finish { void verify() throws Exception; }
    record Source(String name, boolean optional, Attach attach) {}

    private final Path directory;
    private final String input;
    private final Map<String,PrintStream> streams = new LinkedHashMap<>();
    private final List<Object> readers = new ArrayList<>();
    private final List<Finish> validations = new ArrayList<>();
    private ReplayExport state;

    private BattleAuditRun(String input, Path directory) throws IOException {
        this.input = input;
        this.directory = Files.createDirectory(directory);
    }

    PrintStream open(String key) throws IOException {
        if (!key.matches("[a-z][a-z0-9-]*") || streams.containsKey(key)) {
            throw new IllegalArgumentException("Duplicate or invalid audit stream " + key);
        }
        var file = Files.newOutputStream(directory.resolve(key + ".gz"), StandardOpenOption.CREATE_NEW);
        var stream = new PrintStream(new BufferedOutputStream(new GZIPOutputStream(file), 65536), false, StandardCharsets.UTF_8);
        streams.put(key,stream);
        return stream;
    }

    void add(Object reader) {
        readers.add(reader);
    }

    void add(Object reader, Finish after) {
        add(reader);
        validations.add(after);
    }

    // An observer may need decoded hero slots. Read the bounded match header
    // once and register the state in the same stream as the packet readers.
    ReplayExport state() throws Exception {
        if (state != null) return state;
        try (var source = new MappedFileSource(input)) {
            var d = Clarity.infoForSource(source).getGameInfo().getDota();
            state = new ReplayExport(Long.toUnsignedString(d.getMatchId()), d.getGameWinner(),
                d.getGameMode(), Writer.nullWriter(), (a,b,c) -> {}, 0);
            add(state);
            return state;
        }
    }

    private void run(Set<String> extra) throws Exception {
        for (var source : BattleAuditRegistry.sources()) {
            if (!source.optional() || extra.remove(source.name())) {
                source.attach().subscribe(this, source.name());
            }
        }
        if (!extra.isEmpty()) throw new IllegalArgumentException("Unknown audit " + extra);
        try (var source = new MappedFileSource(input)) {
            new SimpleRunner(source).runWith(readers.toArray());
        }
        for (Finish check : validations) check.verify();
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
        if (args.length < 2) throw new IllegalArgumentException("input.dem new-output-dir [optional observers...]");
        try (var audit = new BattleAuditRun(args[0], Path.of(args[1]))) {
            audit.run(new TreeSet<>(Arrays.asList(args).subList(2,args.length)));
        }
    }
}
