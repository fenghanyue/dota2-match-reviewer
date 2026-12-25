# Android offline shell

The first release contains a trusted local WebView frontend, a pre-parsed match, and the complete compressed original replay. Both the recap and replay pages use portrait mode. The APK requests no Internet or broad storage permissions.

## Build

Use JDK 17 or newer and Android SDK platform 35 plus build-tools 35.0.0. Put the app frontend in a directory containing `index.html` and `replay.html` (with its local assets) and the parser's normalized output in a directory containing `replay.json`. Keep the original file intact even if the downloaded suffix does not match its compression format. A rebuild can use the original demo exported from an already installed APK via its file picker, an unchanged copy provided by the owner, or the separately published sample if present.

```sh
export ANDROID_HOME=/path/to/Android/sdk
./android/build-apk.sh web data /path/to/9165034472_787299860.dem.bz2 dist/Dota2-Replay.apk
```

This produces an aligned unsigned APK unless `REPLAY_KEYSTORE` and `REPLAY_STORE_PASSWORD_FILE` point to private files; optional `REPLAY_KEY_ALIAS` defaults to `dota-replay`. Do not commit keys or their passwords. Signed release APKs must keep the same signing certificate for upgrade-in-place. The build script verifies signatures after signing; it does not create a signing key.

## Local pages and import/export

The application intercepts `https://dota-replay.local/` request paths and opens packaged files directly, without making a real network connection. The prepared example is `/data/replay.json`. The app can use the Android document picker to import the project's **already parsed JSON** (up to 48 MiB) and serve its validated copy at `/import/replay.json`; the import opens `/index.html?source=import`. Arbitrary raw DEM parsing on the phone is not included in this release. `DotaAndroid.exportOriginalReplay()` saves the unchanged bundled DEM through Android's document picker.

For release checks, install the signed APK on Android 7.0 or newer, open it without a network, and enter the built-in summary, scoreboard, graphs, and replay. Switch teams while scrubbing and confirm that hidden enemy heroes keep only their last-seen public state. Use the raw export button and compare the exported file hash against the original. Verify there is no Internet permission and that the signing certificate has the advertised fingerprint via the SDK `apksigner`.
