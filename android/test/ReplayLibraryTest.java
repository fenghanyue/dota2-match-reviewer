package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.util.*;

/** Select one or more owners, optionally followed by real JSON exports. */
public final class ReplayLibraryTest {
  public static void main(String[] args) throws Exception {
    Set<String> owners = new LinkedHashSet<>();
    List<String> files = new ArrayList<>();
    for (int i = 0; i < args.length; i++) {
      if ("--owner".equals(args[i])) {
        if (++i >= args.length || !args[i].matches("[a-z][a-z0-9_]*"))
          throw new IllegalArgumentException("Missing library owner");
        owners.add(args[i]);
      } else files.add(args[i]);
    }
    if (owners.isEmpty()) {
      ReplayStorageTest.directoryRetry();
      ReplayFrameImportTest.replayEncoding();
      ReplayExtras.testAll();
      ReplayMetadataImportTest.playerMetadata();
      ReplayStorageTest.migration();
    } else {
      int ran = 0;
      for (String owner : owners)
        if (ReplayExtras.test(owner)) {
          System.out.println("PASS library " + owner);
          ran++;
        }
      if (ran == 0 && files.isEmpty())
        throw new IllegalArgumentException("No library checks for " + owners);
    }
    if (!files.isEmpty()) ReplayImportedFilesTest.realFixtures(files.toArray(new String[0]));
  }
}
