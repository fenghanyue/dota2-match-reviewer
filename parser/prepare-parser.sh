#!/usr/bin/env bash
set -eu
cache=${1:?dependency cache}
stage=${2:?build staging directory}
here=$(cd -- "$(dirname -- "$0")" && pwd)
mkdir -p "$cache" "$stage/parser-deps" "$stage/parser-resources" "$stage/parser-jni/lib"
while read -r origin rel checksum; do
  name=${rel##*/}
  if [[ ! -f "$cache/$name" ]]; then
    tmp=$(mktemp "$cache/download.XXXXXXXX")
    curl --fail --location --silent --show-error --retry 2 "$origin/$rel" -o "$tmp" || { rm -f "$tmp"; exit 1; }
    printf '%s  %s\n' "$checksum" "$tmp" | shasum -a 256 -c - >/dev/null || { rm -f "$tmp"; exit 1; }
    mv "$tmp" "$cache/$name"
  fi
  printf '%s  %s\n' "$checksum" "$cache/$name" | shasum -a 256 -c - >/dev/null
  case "$name" in
   r8-*) cp "$cache/$name" "$stage/parser-d8.jar";;
   *.aar) unzip -p "$cache/$name" classes.jar >"$stage/parser-deps/zstd-jni.jar"
          for abi in arm64-v8a armeabi-v7a x86 x86_64; do
            lib=libzstd-jni-1.5.7-3.so
            mkdir -p "$stage/parser-jni/lib/$abi"
            unzip -p "$cache/$name" "jni/$abi/$lib" > "$stage/parser-jni/lib/$abi/$lib"
          done;;
   *.jar) cp "$cache/$name" "$stage/parser-deps/$name";;
  esac
done <<'DEPS'
https://dl.google.com/dl/android/maven2 com/android/tools/r8/9.6.3/r8-9.6.3.jar 1b6a1ae2e088c7821256c71e1e5df7b0d0b1e4ed397bede779bfe116754895ac
https://repo.maven.apache.org/maven2 com/skadistats/clarity/5.1.0/clarity-5.1.0.jar afcc882236e7b7edb0311c1ce7cf30b522f464aed37399b3905fbf93ca427b81
https://repo.maven.apache.org/maven2 com/skadistats/clarity-protobuf/7.2/clarity-protobuf-7.2.jar 1ca2191a9df2e4dc68135eb01e6fd915de770b110479d8e015b6a808a9d42c1a
https://repo.maven.apache.org/maven2 it/unimi/dsi/fastutil-core/8.5.12/fastutil-core-8.5.12.jar f31c20f5b06312f3d5e06e6160a32e274d819aa6cebf27528b26b6b5c0c1df19
https://repo.maven.apache.org/maven2 org/slf4j/slf4j-api/2.0.17/slf4j-api-2.0.17.jar 7b751d952061954d5abfed7181c1f645d336091b679891591d63329c622eb832
https://repo.maven.apache.org/maven2 org/apache/commons/commons-compress/1.28.0/commons-compress-1.28.0.jar e1522945218456f3649a39bc4afd70ce4bd466221519dba7d378f2141a4642ca
https://repo.maven.apache.org/maven2 commons-io/commons-io/2.20.0/commons-io-2.20.0.jar df90bba0fe3cb586b7f164e78fe8f8f4da3f2dd5c27fa645f888100ccc25dd72
https://repo.maven.apache.org/maven2 com/github/luben/zstd-jni/1.5.7-3/zstd-jni-1.5.7-3.aar 85c13f90649746aaa622ee2bd67ec142bfbb61cae296c584a98c787834eb26cf
DEPS
clarity="$stage/parser-deps/clarity-5.1.0.jar"
zip -qd "$clarity" \
  skadistats/clarity/event/AbstractInvocationPoint.class \
  skadistats/clarity/event/InitializerMethod.class \
  skadistats/clarity/platform/buffer/VarHandleBuffer.class \
  skadistats/clarity/processor/packet/PacketReader.class
unzip -q "$clarity" META-INF/clarity/providers.txt -d "$stage/parser-resources"
if [[ -d "$here/android-licenses" ]]; then
 mkdir -p "$stage/parser-resources/META-INF/licenses"
 cp "$here"/android-licenses/*.txt "$stage/parser-resources/META-INF/licenses/"
fi
