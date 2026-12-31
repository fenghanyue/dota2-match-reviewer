# Android offline shell

The APK contains a local WebView frontend and offline artwork. The app opens a portrait replay library with no bundled matches. Reports, playback and file imports work offline. Only the user-triggered replay downloader needs the Internet permission. The app requests no broad storage permissions.

## Build

Use Python 3, Node.js 22 or later, JDK 21 or newer and Android SDK platform 35 plus build-tools 35.0.0. Run these commands from the repository root. They prepare the local artwork, build the APK and check the packaged assets. The build takes the web directory and output path as its two arguments. The checked-in [battle sources](../battle) feed both the WebView bundles and the Java registry. From a clean checkout, build the player before serving web pages or running direct browser tests.

```sh
export ANDROID_HOME=/path/to/Android/sdk
node scripts/build-player.cjs --check
python3 scripts/fetch-assets.py --seed-apk scripts/vendor/dota7.42-verified-icons-seed.zip
bash android/build-apk.sh web dist/Dota2-Replay.apk
python3 scripts/verify-assets.py --apk dist/Dota2-Replay.apk
```

This produces an aligned unsigned APK unless `REPLAY_KEYSTORE` and `REPLAY_STORE_PASSWORD_FILE` point to private files; optional `REPLAY_KEY_ALIAS` defaults to `dota-replay`. Do not commit keys or their passwords. Signed release APKs must keep the same signing certificate for upgrade-in-place. The build script verifies signatures after signing; it does not create a signing key.

## First launch and local imports

On first launch or after deleting the last match, the library displays **添加你的第一场录像**. Android 14 and later prioritize **通过比赛 ID 下载** and also offer **导入原始录像** for a local DEM, bzip2 or Zstandard file. The phone detects compression from the file header. Both the source file and the expanded DEM must fit within 512 MiB. The tested Source 2 map builds are `dota_v7053` through `dota_v7057`.

All supported devices can select **导入复盘数据** to import the project's parsed JSON. This is the primary option on Android 8–13, where raw recordings can be downloaded and saved for [desktop parsing](../parser/README.md). The size limit for both imported JSON and the output of the on-device parser is 64 MiB.

The WebView serves `https://dota-replay.local/` directly from packaged files and validated local imports. A successful import opens the match report at `/index.html?source=import&matchId={id}` with its data at `/import/{id}/replay.json`. Imported matches and progress are keyed by match ID. Account settings, viewing preferences and bookmarks remain local. Canceling or failing a new import leaves existing matches intact.

The 7.42 map is selected from the DEM header build, not the match ID or filename.
Already imported JSON from an older version remains readable with a schematic if it
does not record a map build. Reimport the original DEM to restore its map.

For release checks, open a fresh installation offline and verify that the empty library offers the correct options for the device. Import a compatible JSON file and confirm the report opens. Switch teams while scrubbing and confirm that hidden enemy heroes keep only their last-seen public state. Reopen the app to check saved progress, then delete the last match to check that the guide returns. Verify INTERNET is the only Android permission and check the signing certificate fingerprint via the SDK `apksigner`.

## Download by match ID

Use the download option on the guide or under **添加录像** in the library. Find a match ID in Dota 2 under the player's profile and recent match details. Enter the ID for an OpenDota lookup, or paste an official replay URL. The native downloader tries Valve first and uses an official China replay URL only when OpenDota returns one with the same match, cluster and replay salt. There are separate states for no replay URL, lookup trouble and download failures. Replay servers may stop retaining older matches.

The app streams the file into private temporary storage, displays progress, verifies the replay header and checks the response length when the server provides it. It accepts files up to 512 MiB and uses the actual raw DEM / bzip2 / Zstandard header to name the saved file even if the source URL uses a different suffix. On Android 14 or later, the app automatically starts parsing once the download finishes, with a separate progress bar for each phase. Select **只下载并保存原始文件** to skip parsing and open the system save picker. The last downloaded original stays available via **保存上次录像** until replaced, discarded, or the app closes. Older supported Android versions always use save-only mode. Downloads can be canceled or retried. If the document provider fails while writing, the original download remains available for retry and the previous destination may contain an incomplete file. The original unparsed DEM is distinct from the parsed JSON that the replay viewer imports.

The native downloader contacts OpenDota over HTTPS and accepts only official numbered Valve and China replay hosts with the Dota playback path. It never follows redirects. The Android network configuration permits legacy HTTP under those official replay service domains; HTTP authenticates neither the server nor the response body. The URL and file format checks do not authenticate a replay from legacy HTTP. The WebView continues to intercept and serve only packaged data or the validated local import, and never sends requests to the replay services.

Run the offline URL and file format tests with `bash android/test/run.sh`. For an emulator smoke test, download an available match and save the recording through the document picker. Check that the saved suffix matches the actual file format. On Android 14 or later, reimport the saved recording and confirm its match ID.
