package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

/** Observed heroes are keyed by player resource slot. Trailer names only enrich final output. */
final class ReplayRoster {
  final String[] heroNames = new String[10];
  final String[] playerNames = new String[10], steamIds = new String[10];
  final Object[] teams = new Object[10];
  final Entity[] heroes = new Entity[10];
  static final Pattern NAME_CONTROLS =
      Pattern.compile(
          "[\\p{Cc}\\p{Zl}\\p{Zp}\\u061c\\u200b\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u206f\\ufeff]");

  private final HeroPanel[] panels = new HeroPanel[10];
  private java.util.function.Consumer<String> onSelected;

  void onSelected(java.util.function.Consumer<String> observer) {
    onSelected = Objects.requireNonNull(observer);
  }

  HeroPanel panel(int slot) {
    return panels[slot];
  }

  Entity select(int slot, ReplayEntities raw, ReplayProfile profile) {
    Entity hero =
        raw.reference(raw.resource, "m_vecPlayerTeamData." + SHORT[slot] + ".m_hSelectedHero");
    heroes[slot] = hero;
    if (hero != null && heroNames[slot] == null) {
      String name = raw.entityKey(hero, "hero");
      if (name != null) {
        heroNames[slot] = name;
        panels[slot] = BattleProviders.panel(name);
        profile.activate(name);
        if (onSelected != null) onSelected.accept(name);
      }
    }
    return hero;
  }

  int team(int slot, Entity hero) {
    int team = integer(n(hero, "m_iTeamNum"), 0);
    if (team < 2 || team > 3) return 0;
    teams[slot] = team;
    return team;
  }

  static String playerName(String raw) {
    String s = NAME_CONTROLS.matcher(raw).replaceAll("").trim();
    if (s.isEmpty()) return null;
    if (s.length() <= 128) return s;
    return s.substring(0, Character.isHighSurrogate(s.charAt(127)) ? 127 : 128);
  }

  // The file trailer and player-resource entities have independent ordering.
  // Require a unique team+hero match on both sides. Never export bot IDs.
  void matchPlayers(CDotaGameInfo info) {
    int[] matches = new int[heroNames.length];
    Set<Long> seen = new HashSet<>(), duplicate = new HashSet<>();
    for (var player : info.getPlayerInfoList()) {
      long account = player.getSteamid();
      if (!seen.add(account)) duplicate.add(account);
      int side = player.getGameTeam();
      String hero = keyCombat(player.getHeroName());
      if (hero == null || (side != 2 && side != 3)) continue;
      int slot = -1;
      for (int i = 0; i < heroNames.length; i++) {
        if (side != integer(teams[i], 0) || !hero.equals(heroNames[i])) continue;
        if (slot >= 0) {
          slot = -1;
          break;
        }
        slot = i;
      }
      if (slot < 0) continue;
      matches[slot]++;
      playerNames[slot] = matches[slot] == 1 ? playerName(player.getPlayerName()) : null;
      // Public, individual desktop SteamID64, excluding zero and anonymous account IDs.
      long id32 = account - 76561197960265728L;
      if (!player.getIsFakeClient() && id32 > 0 && id32 < 0xffffffffL)
        steamIds[slot] = Long.toString(account);
    }
    for (int i = 0; i < steamIds.length; i++)
      if (matches[i] != 1 || steamIds[i] != null && duplicate.contains(Long.parseLong(steamIds[i])))
        steamIds[i] = null;
  }

  Integer uniqueSlot(Object hero) {
    if (hero == null) return null;
    Integer slot = null;
    for (int i = 0; i < heroNames.length; i++)
      if (hero.equals(heroNames[i])) {
        if (slot != null) return null;
        slot = i;
      }
    return slot;
  }
}
