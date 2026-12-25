# Android offline shell

The first release contains a trusted local WebView frontend, a pre-parsed match, and the complete compressed original replay. Both the recap and replay pages use portrait mode. The recap, replay, file import and file export work offline. Only the user-triggered native replay downloader needs the Internet permission. The app requests no broad storage permissions.

## Build

Use Python 3, JDK 21 or newer and Android SDK platform 35 plus build-tools 35.0.0. Put the app frontend in a directory containing `library.html`, `index.html` and `replay.html` (with its local assets) and the parser's normalized output in a directory containing `replay.json`. Keep the original file intact even if the downloaded suffix does not match its compression format. A rebuild can use the original demo exported from an already installed APK via its file picker, an unchanged copy provided by the owner, or the separately published sample if present.

```sh
export ANDROID_HOME=/path/to/Android/sdk
./android/build-apk.sh web data /path/to/9165034472_787299860.dem.bz2 dist/Dota2-Replay.apk
```

This produces an aligned unsigned APK unless `REPLAY_KEYSTORE` and `REPLAY_STORE_PASSWORD_FILE` point to private files; optional `REPLAY_KEY_ALIAS` defaults to `dota-replay`. Do not commit keys or their passwords. Signed release APKs must keep the same signing certificate for upgrade-in-place. The build script verifies signatures after signing; it does not create a signing key.

## Local pages and import/export

The application intercepts `https://dota-replay.local/` request paths and opens packaged files directly, without making a real network connection. The library opens first. The bundled card at `/data/sample-card.json` is generated at build time so the library can open without reading `/data/replay.json`. Bundled JSON omits Steam IDs. The original compressed DEM is preserved unchanged. WebView stores account settings, viewing preferences and manual bookmarks locally. The app keeps imported files and progress by match ID. The app can use the Android document picker to import the project's **already parsed JSON** (up to 48 MiB) and serve its validated copy at `/import/{id}/replay.json`. The import opens `/index.html?source=import&matchId={id}`. On Android 14 or newer, **打开本地录像** opens original Dota 2 Source 2 replay files using the system picker, with compression recognized from file bytes (raw DEM, bzip2, Zstandard). Local parsing requires no app network access. This release supports the tested Source 2 replay map builds `dota_v7053` and `dota_v7054`; on Android 8–13, use raw download/export plus JSON import. The previous imported replay stays available if parsing fails or is canceled. Only a validated result replaces it. `DotaAndroid.exportOriginalReplay()` saves the unchanged bundled DEM through Android's document picker.

The 7.42 map is selected from the DEM header build, not the match ID or filename.
Already imported JSON from an older version remains readable with a schematic if it
does not record a map build. Reimport the original DEM to restore its map.

For release checks, install the signed APK on Android 8.0 or newer, open it without a network, and enter the built-in summary, scoreboard, graphs, and replay. Switch teams while scrubbing and confirm that hidden enemy heroes keep only their last-seen public state. Use the raw export button and compare the exported file hash against the original. Verify INTERNET is the only Android permission and that the signing certificate has the advertised fingerprint via the SDK `apksigner`.


## Download by match ID

Tap **下载比赛录像** on the home page. Enter a match ID to look up the replay location via OpenDota, or paste an official replay URL. The native downloader tries Valve first and uses an official China replay URL only when OpenDota returns one with the same match, cluster and replay salt. There are separate states for no replay URL, lookup trouble and download failures. Replay servers may stop retaining older matches.

The app streams the file into private temporary storage, displays progress, verifies the replay header and checks the response length when the server provides it. It accepts files up to 512 MiB and uses the actual raw DEM / bzip2 / Zstandard header to name the saved file even if the source URL uses a different suffix. On Android 14 or later, the app automatically starts parsing once the download finishes, with a separate progress bar for each phase. Select **只下载并保存原始文件** to skip parsing and open the system save picker. The last downloaded original stays available via **保存上次录像** until replaced, discarded, or the app closes. Older supported Android versions always use save-only mode. Downloads can be canceled or retried. If the document provider fails while writing, the original download remains available for retry and the previous destination may contain an incomplete file. The original unparsed DEM is distinct from the parsed JSON that the replay viewer imports.

The native downloader contacts OpenDota over HTTPS and accepts only official numbered Valve and China replay hosts with the Dota playback path. It never follows redirects. The Android network configuration permits legacy HTTP under those official replay service domains; HTTP authenticates neither the server nor the response body. The URL and file format checks do not authenticate a replay from legacy HTTP. The WebView continues to intercept and serve only packaged data or the validated local import, and never sends requests to the replay services.

Run the offline URL and file format tests with `bash android/test/run.sh`. For an emulator smoke test, download match `9165034472`, save the resulting `.dem.zst` and compare its SHA-256 against the bundled demo; the suffix changes to reflect the actual format, but the bytes must match.
