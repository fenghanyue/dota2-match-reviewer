package io.github.fenghanyue.dotareplay;

import java.io.IOException;
import skadistats.clarity.source.Source;

/** Shared I/O contracts for the decoder, bounded output, and import adapters. */
final class ReplayIO {
  private ReplayIO() {}

  interface Progress {
    void update(String stage, long completed, long total) throws IOException;
  }

  static class SizeLimit extends IOException {
    SizeLimit() {
      super("Normalized replay exceeds configured limit");
    }
  }

  interface SourceFactory {
    Source open() throws IOException;
  }
}
