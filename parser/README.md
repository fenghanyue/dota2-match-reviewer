# Replay export (build-time desktop helper)

The desktop and Android exporters use the open-source [Clarity](https://github.com/skadistats/clarity) JVM parser. Match 9165034472 is a test fixture, excluded from the APK. To create an export on a computer, use Python 3, JDK 21+, curl, shasum, zstd or bzip2 as needed.

```sh
bash export-replay.sh /path/to/replay.dem.bz2 /path/to/replay.json
```

The desktop and Android builds both use [sources.py](sources.py) to discover the checked-in source manifests, emit an immutable dispatch table and produce compiler inputs. See the [parser module guide](../docs/battle/issue-78/parser.md) for lifecycle, tests, profiling and selective builds.

A file's magic determines compression. The test sample has a `.bz2` suffix but stores Zstandard. If the pinned dependencies are already downloaded, use `CLARITY_DEPS_DIR` to point at their directory. Java libraries are retrieved from Maven Central and checked against pinned SHA-256 values.

Set `REPLAY_VERIFY_REPORT=1` when running the export to test display name matching, permanent modifiers, ultimate indicators and barracks identifiers in Java. For the test match, also run `python3 verify-sample.py /path/to/replay.json` to compare the output with known gameplay events.

## Schema 1

- Top-level `id` is a string; `duration` seconds; `winner` team 2/3. `scores` are the summed end-of-match kills by team. `heroNames` is the ten normalized Valve hero keys in player slot order, and `teams` identifies each slot. The optional `playerNames` array contains the recorded display names matched by team and hero, with nulls for missing or ambiguous names. Names are capped at 128 UTF-16 units. The exporter strips control characters and bidirectional overrides and omits chat text. The optional `steamIds` array holds decimal SteamID64 strings for unambiguous team/hero matches, with nulls for unidentified players. Exported JSON can identify players by both name and account ID. `kda` holds per-slot kill/death/assist triples. `teamTags` lists the Radiant and Dire tags, and `leagueId` identifies an event when recorded. Older exports without these fields remain usable. `scoreEvents` records `[demoTick,elapsedSeconds,radiantKills,direKills]` at every observed aggregate player kill-counter change, including the opening score.
- `frames`: each row is `[demoTick, elapsedSeconds, heroRows, towerRows]`. Base sampling is 15 ticks (about 0.5 s), plus visibility transitions and the end of game. Positions are Source 2 world coordinates. Frame time uses the game's start and end fields with replay tick intervals and subtracts intervals marked paused. Event time uses the combat log clock anchored to the replay's game start; millisecond precision is storage precision, not accuracy. The test recording had no pauses; minute- and second-level behavior in other replay builds should be checked against the game client before relying on it.
- `heroRows[slot]`: `[x,y,hp,maxHp,mana,maxMana,level,visionMask,items,abilities,netWorth,totalExperience,kills,deaths,assists,lastHits,denies,lastSeenTicks,lastSeenDetails,neutral,tp,itemCooldowns]`. Items are nine main-inventory/backpack slot keys (empty slots are null). Ability rows are `[key,level,cooldown]`. The four visibility bits are Radiant visible (1), Dire visible (2), Radiant known (4), Dire known (8). Last-seen ticks are indexed Radiant then Dire; optional `lastSeenDetails` uses the same order, each `[tick,level,items,neutral]` while that team's vision is lost. Use only those frozen details when the enemy is hidden. Unknown visibility is not equivalent to visible. Optional `neutral` is `[artifactKey,enchantmentKey]`, from Source 2 inventory slots 16 and 17. Null slots are unoccupied; a missing array is an older export with no neutral equipment information. In slot index 20, `tp` is `["tpscroll",charges]` from inventory slot 15; an empty array means the slot was explicitly empty and null/missing means unknown. At index 21, `itemCooldowns` is a sparse list of `[inventorySlot,remainingTenthsOfASecond]` pairs sampled from the item entities; only positive values are listed. No badge is shown if ready or unknown, and there is no countdown interpolation between samples. This field is not included in last-seen snapshots or shown in the opposing team view. Reimport the original recording to populate the new fields.
- `aghChanges[slot]` contains `[demoTick,scepter,shard]` at the opening tick and each change on supported builds. The exporter tracks active modifiers by hero handle every tick, with the same values and independent Invoker elements as `aghanimUpgrades` below. For a hidden opponent, look up the last change at or before that team's `lastSeenDetails` tick. Leave unknown if the snapshot is missing. For other heroes use the current frame tick.
- `ultChanges[slot]` contains `[demoTick,state]` at the opening frame and each observed change on supported builds. Use only in full-map view or for allies. The exporter checks the hero's visible ultimate against Valve 7.42 hero data (type 1, pure passive behavior 2, hashes in [skills-coverage-7.42.json](../scripts/skills-coverage-7.42.json)). An unlearned ability gives `unlearned`. Learned pure passives always give `ready`. For other ultimates, observed cooldowns and depleted charges still recharging give `cooldown`, insufficient current mana gives `mana`, and otherwise the indicator reads `ready`. The indicator does not test target validity or disable effects. A missing ability or insufficient evidence gives null. Both change histories are optional. Older imports need a fresh export to populate them.
- `towerRows`: `[entityIndex,x,y,team,hp,maxHp,visionMask]`. Global `towers` and `fountains`: `[entityIndex,x,y,team,npcKey]`. NPC keys may be null. Fountains can include neutral XP fountains; regular team fountains use team 2 or 3.
- `summary[slot]`: `[level,kills,deaths,assists,netWorth,lastHits,denies,earnedGold,earnedXp,heroDamage,towerDamage,healing,items,neutral]`. Summary comes from final player resource, hero and team entity states. For new exports, missing cumulative XP stays null. The report calculates GPM and XPM by flooring each cumulative total divided by match minutes. Both fields agree with the reference for all ten players in the test match. Healing follows the replay's `m_fHealing` field, which can differ from third-party reports.
- `events`: `[demoTick,elapsedSeconds,type,actualSource,target,rawKey,value,duration,isBuff,sourceSkillIfKnown,visionMask,stolenFlag,damageCategory?]`. New damage rows append the raw combat log category at index 12 (1 for attack, 0 for other damage in the sample, null if unknown). An explicit item or ability key takes priority when grouping sources. The modifier list contains apply, remove, and stack events. Known effects have conservative explicit classifications and skill keys. General effects can have no source skill or duration. Do not treat recorded application duration as an exact expiration through refresh, dispel or simultaneous instances. Within `events`, only modifiers can have negative times. Entity events record the actual combat source independently of the icon. A stolen spell's source is still Rubick.
- `itemKeys` and `skillKeys` collect entity names encountered in the sampled inventory and visible skill slots. Additional report keys may lack published artwork. Do not substitute another skill's icon for an unknown effect.

### Optional battle data and frame encoding

On supported maps the exporter adds `battle.version=1`. The [field reference and validation guide](../docs/BATTLE_REPLAY.md) describes the evidence for casts, effects, global events, motion and status links. Time in this object is in game milliseconds. An absent object selects the original replay UI. Modifier log rows may append a flags field (purged, rooted, silenced, aura, motion) at index 12 and the purge source at 13. Damage rows retain their own index 12.

The optional [`creeps.version=1` block](../docs/battle/FORMAT.md#兵线和野怪) stores lane creeps and wild neutrals, including Roshan and the Tormentor. All three views use the same positions and health. Re-export older demos to add these layers. The game clock uses the cumulative server pause counter relative to the opening horn when available.

The mobile parser, desktop demos with more than 54 minutes of recording, and desktop runs with `REPLAY_COMPACT=1` use `frameDeltas=1`. For each hero or tower at a fixed index, a full row establishes the baseline. Zero repeats the preceding row and a negative first element encodes a changed-field bitmask followed by the new values in ascending bit order. Decode through `Replay.expandFrames` before reading frames. Use a viewer with delta support for these exports. The top-level schema remains 1.

For a local differential test, set `REPLAY_DISABLE_RULES=sniper_shrapnel` or a comma-separated list of internal names. Quote `REPLAY_DISABLE_RULES='*'` to disable all special cases. Shared log matching still runs.

### Optional post-match data

These fields are separate from playback events. Keep them out of the live
event feed and fog-of-war views. Slots index `heroNames` starting at zero.
The time series include negative pregame times. Older exports may omit any
of these fields. Reimport a DEM to populate them.

- `aghanimUpgrades[slot]` stores `[scepter,shard]` at match end on supported map builds. Each value is `null` when data is unavailable, `none` for inactive, `active` for a confirmed benefit without a known element, or `quas`, `wex`, `exort` for Invoker. Active modifiers on the selected hero confirm a held, consumed or gifted Scepter and a Shard. Invoker's `m_nScepterUpgradeID` and `m_nShardUpgradeID` independently identify the selected elements. ID 0 is pending and 1/2/3 correspond to Quas/Wex/Exort in the [7.42 ability definitions](https://github.com/SteamTracking/GameTracking-Dota2/blob/e191b762894441f1742a056d0c7ea36ea74cc3f0/game/dota/pak01_dir/scripts/npc/heroes/npc_dota_hero_invoker.txt). A retained selection after selling a Scepter cannot light the icon on its own. Older reports retain the ordinary item and permanent bonus data.
- `objectives` rows are `[demoTick,elapsedSeconds,kind,heroSlot,detail]`. For `roshan` kills, detail is the attacking team (2/3 or 0 if unknown). For `barracks` destruction, detail is the building's internal name, e.g. `npc_dota_goodguys_range_rax_mid`. Both come from combat log death records. The hero slot is −1 if a unique hero cannot be identified. For `aegis`, detail is `pickup` and the slot comes from the system's `CHAT_MESSAGE_AEGIS` announcement. The clock for this record uses the pickup tick adjusted for pauses. Picking up an Aegis is separate from killing Roshan or triggering resurrection.
- `permanentBuffs[slot]` is an array of `[key,value]` pairs read from the final `ActiveModifiers` table via `ModifierNames`, matched to the selected hero entity handle. Null means that the table or hero is unavailable. `aghanims_shard`, `ultimate_scepter_2` and `moon_shard` use 1 for a confirmed permanent benefit. Ordinary items carried in inventory and purchases alone do not count. The numeric keys `duel_damage`, `flesh_heap` and `int_stolen` retain the modifier counters for Duel damage, Flesh Heap stacks and permanent intelligence theft. Flesh Heap's strength per stack depends on game version and talents.
- `purchases` rows are `[demoTick,elapsedSeconds,slot,itemKey]`. The combat log records the buyer in `target_name` and the item name index in `value`. Only unique matches to a hero slot are exported. Item keys omit the `item_` prefix. The log includes recipes and combined items. Keep `ward_dispenser` separate from individual ward purchases to avoid double counting. The combat log time can precede delivery to an inventory slot by over a minute.
- `skillUpgrades` rows are `[demoTick,elapsedSeconds,slot,abilityKey,rank]`. The exporter checks changes to ability entity levels against the selected hero and the change in spent points. Talents have separate selections. Attribute ranks use normal points. Multiple attribute ranks share a tick when the point total confirms the change. Ambiguous increases can be omitted. Pregame ability times are estimated relative to the start tick.
- `extraDamage` rows are `[demoTick,elapsedSeconds,ownerSlot,targetSlot,inflictorKey,amount,unitKey,isIllusion,damageCategory]`. These cover damage to real heroes from units such as creeps, towers, summons and illusions, plus pregame hero hits. Their combat log records are disjoint from `events`. `ownerSlot` is null when the log cannot identify a unique hero owner. Illusions can resemble an enemy hero, so use the owner for credit and `unitKey` for the actual attacker. Count only opposing teams for credited hero damage. Unknown owners can still appear in incoming damage.
- `support[slot]` contains `[observerWardsPlaced,sentryWardsPlaced,wardsDestroyed,goldSpentOnSupport,smokesUsed]` from the final team data after matching player IDs. Missing counters or unverified rows are null. Wards placed and smokes used can differ from quantities bought.
- `killsByOpponent[killerSlot][victimSlot]` contains final credited kills. The exporter checks all ten player IDs, friendly entries, row sums against kills and column sums against deaths. Deaths to neutral units may leave a column below the victim's total deaths. If any check fails, the exporter omits the matrix.


### Android 14+ offline replay parser

The Android importer accepts a Source 2 `.dem`, a Zstandard-compressed DEM, or a
true BZip2-compressed DEM. It picks the decoder from the first bytes, not the
filename. The sample downloaded from Valve has a `.dem.bz2` name but is
Zstandard. Decompression, parsing, and export run entirely on the device.

The importer accepts the tested 7.42 map replay directories
`dota_v7053/dota` through `dota_v7057/dota`. This guard is about coordinate and map
compatibility; it is not a guess based on the protocol field misnamed
`patch_version`. A newer/unknown map or an incomplete replay is reported rather
than displayed on the wrong map. The importer limits source and expanded replay
files to 512 MiB each and normalized JSON to 64 MiB. Very long/large matches may
reach that limit even when their compressed inputs are small.

The exporter shares the desktop schema and field logic. To limit Android heap
use, it writes frame rows incrementally to a private temporary file, then
appends those rows to the final bounded JSON stream. It keeps match-level
statistics, events, bounded combat evidence and report lists in memory. The Android reader uses buffered file
access, reports progress from bytes traversed, and supports cancellation. The
caller publishes the normalized file only after completion and validation.

Build with JDK 21. `prepare-parser.sh` fetches and checks SHA-256 digests for the
pinned D8 compiler, Clarity 5.1.0, Clarity Protobuf, FastUtil, SLF4J, Apache
Commons Compress/IO, and the Zstandard Android AAR. The Clarity shims
keep its event injection and little-endian bit handling while avoiding desktop
reflection/VarHandle ABI issues and cap packet allocations. The small raw Snappy compatibility class only
implements the four operations Clarity needs. Zstandard uses the official JNI
binaries in the published AAR. Library notices ship under `META-INF/licenses/`.

New exports include an optional `mapBuild` value, read from the replay
file header's `gameDirectory` (`dota_v…/dota`). The viewer binds
`dota_v7053` through `dota_v7057` to the 7.42 map and its coordinate
projection. It does not derive this from the match ID, filename, or
declared patch string. Older imported JSON without the field and
unrecognized map builds still show a coordinate schematic. To recover the
map for an older cached import, reimport the original DEM or re-export it
with the newer desktop parser.
