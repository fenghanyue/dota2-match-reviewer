package io.github.fenghanyue.dotareplay;

import java.io.IOException;

/** A known upgrade state with owner-specific validation and a persistent precision tag. */
interface ReplayUpgradeDetail {
  String capability(String hero, boolean track) throws IOException;
}
