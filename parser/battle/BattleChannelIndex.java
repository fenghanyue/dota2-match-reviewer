package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

/** Most recent observed channel for each matching handle. */
final class BattleChannelIndex {
  final Map<Integer, Channel> openChannels = new LinkedHashMap<>();
}
