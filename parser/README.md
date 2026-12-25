# Replay export (build-time desktop helper)

The Android bundled example is generated from Match 9165034472 with the open-source [Clarity](https://github.com/skadistats/clarity) JVM parser. The app's ability to play the bundled export does not imply direct raw DEM support on Android. To create another export on a computer, use JDK 21+, curl, shasum, zstd or bzip2 as needed:

```sh
bash export-replay.sh /path/to/replay.dem.bz2 /path/to/replay.json
```

A file's magic determines compression. The bundled sample has a `.bz2` suffix but stores Zstandard. If the pinned dependencies are already downloaded, use `CLARITY_DEPS_DIR` to point at their directory. Java libraries are retrieved from Maven Central and checked against pinned SHA-256 values.

## Schema 1

- Top-level `id` is a string; `duration` seconds; `winner` team 2/3. `scores` are the summed end-of-match kills by team. `heroNames` is the ten normalized Valve hero keys in player slot order, and `teams` identifies each slot. The exporter excludes Steam account identifiers and chat. `scoreEvents` records `[demoTick,elapsedSeconds,radiantKills,direKills]` at every observed aggregate player kill-counter change, including the opening score.
- `frames`: each row is `[demoTick, elapsedSeconds, heroRows, towerRows]`. Base sampling is 15 ticks (about 0.5 s), plus visibility transitions and the end of game. Positions are Source 2 world coordinates. Frame time uses the game's start and end fields with replay tick intervals and subtracts intervals marked paused. Event time uses the combat log clock anchored to the replay's game start; millisecond precision is storage precision, not accuracy. The bundled recording had no pauses; minute- and second-level behavior in other replay builds should be checked against the game client before relying on it.
- `heroRows[slot]`: `[x,y,hp,maxHp,mana,maxMana,level,visionMask,items,abilities,netWorth,totalExperience,kills,deaths,assists,lastHits,denies,lastSeenTicks,lastSeenDetails]`. Items are nine main-inventory/backpack slot keys (empty slots are null). Ability rows are `[key,level,cooldown]`. The four visibility bits are Radiant visible (1), Dire visible (2), Radiant known (4), Dire known (8). Last-seen ticks are indexed Radiant then Dire; optional `lastSeenDetails` uses the same order, each `[tick,level,items]` while that team's vision is lost. Use only those frozen details when the enemy is hidden. Unknown visibility is not equivalent to visible.
- `towerRows`: `[entityIndex,x,y,team,hp,maxHp,visionMask]`. Global `towers` and `fountains`: `[entityIndex,x,y,team,npcKey]`. NPC keys may be null. Fountains can include neutral XP fountains; regular team fountains use team 2 or 3.
- `summary[slot]`: `[level,kills,deaths,assists,netWorth,lastHits,denies,earnedGold,earnedXp,heroDamage,towerDamage,healing,items]`. Summary comes from final player resource, hero and team entity states. The earned-gold and earned-XP fields divided by match minutes give derived estimates only, and may differ from the client's GPM/XPM.
- `events`: `[demoTick,elapsedSeconds,type,actualSource,target,rawKey,value,duration,isBuff,sourceSkillIfKnown,visionMask,stolenFlag]`. The modifier list contains apply, remove, and stack events; known effects have conservative explicit classifications/skill keys. General effects can have no source skill or duration. Do not treat recorded application duration as an exact expiration through refresh, dispel or simultaneous instances. Negative pregame times are possible for modifiers only. Entity events record the actual combat source independently of the icon; e.g. a stolen spell's source is still Rubick.
- `itemKeys` and `skillKeys` collect the entity names found in the sample; some names may not have published artwork. Do not substitute another skill's icon for an unknown effect.

