package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Select independent storage, stream, metadata and source tests in one JVM. */
public final class ReplayLibraryTest {
  private static final Set<String> MODULES = Set.of("storage", "frames", "stream", "metadata");

  public static void main(String[] args) throws Exception {
    Set<String> owners = new LinkedHashSet<>();
    Set<String> modules = new LinkedHashSet<>();
    List<String> files = new ArrayList<>();
    for (int i = 0; i < args.length; i++) {
      if ("--owner".equals(args[i])) {
        if (++i >= args.length || !args[i].matches("[a-z][a-z0-9_]*"))
          throw new IllegalArgumentException("Missing library owner");
        owners.add(args[i]);
      } else if ("--module".equals(args[i])) {
        if (++i >= args.length || !MODULES.contains(args[i]))
          throw new IllegalArgumentException("Choose a library module " + MODULES);
        modules.add(args[i]);
      } else files.add(args[i]);
    }
    boolean all = owners.isEmpty() && modules.isEmpty();
    if (all || modules.contains("storage")) ReplayStorageTest.directoryRetry();
    if (all || modules.contains("frames")) ReplayFrameImportTest.replayEncoding();
    if (all || modules.contains("stream")) ReplayStreamTest.run();
    if (all) ReplayExtras.testAll();
    else if (!owners.isEmpty()) {
      int ran = 0;
      for (String owner : owners)
        if (ReplayExtras.test(owner)) {
          System.out.println("PASS library " + owner);
          ran++;
        }
      if (ran == 0 && files.isEmpty())
        throw new IllegalArgumentException("No library checks for " + owners);
    }
    if (all || modules.contains("metadata")) ReplayMetadataImportTest.playerMetadata();
    if (all || modules.contains("storage")) ReplayStorageTest.migration();
    if (!files.isEmpty()) ReplayImportedFilesTest.realFixtures(files.toArray(new String[0]));
    if (!modules.isEmpty()) System.out.println("PASS library modules " + modules);
  }
}
