#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android-src"
BUILD_DIR="$ANDROID_DIR/build"
OUT_DIR="$ROOT_DIR/app/build/outputs/apk/debug"
APK_OUT="$OUT_DIR/app-debug.apk"

ANDROID_JAR=""
for candidate in \
  /usr/lib/android-sdk/platforms/android-23/android.jar \
  /usr/share/java/android-23.jar \
  /usr/share/android-framework-res/framework-res.apk; do
  if [ -f "$candidate" ]; then
    ANDROID_JAR="$candidate"
    break
  fi
done

if [ -z "$ANDROID_JAR" ]; then
  echo "ERROR: android-23.jar not found" >&2
  exit 1
fi

rm -rf "$BUILD_DIR" "$ANDROID_DIR/obj" "$ANDROID_DIR/gen"
mkdir -p "$BUILD_DIR" "$ANDROID_DIR/obj" "$ANDROID_DIR/gen" "$OUT_DIR" \
  "$ANDROID_DIR/res/mipmap-xhdpi" "$ANDROID_DIR/res/mipmap-xxxhdpi"

if [ -f "$ROOT_DIR/public/pwa-192x192.png" ]; then
  cp "$ROOT_DIR/public/pwa-192x192.png" "$ANDROID_DIR/res/mipmap-xhdpi/ic_launcher.png"
fi
if [ -f "$ROOT_DIR/public/pwa-512x512.png" ]; then
  cp "$ROOT_DIR/public/pwa-512x512.png" "$ANDROID_DIR/res/mipmap-xxxhdpi/ic_launcher.png"
elif [ -f "$ROOT_DIR/public/pwa-192x192.png" ]; then
  cp "$ROOT_DIR/public/pwa-192x192.png" "$ANDROID_DIR/res/mipmap-xxxhdpi/ic_launcher.png"
fi

export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
export PATH="$JAVA_HOME/bin:$PATH"

DEX_BIN=""
if command -v dalvik-exchange >/dev/null 2>&1; then
  DEX_BIN="dalvik-exchange"
elif [ -x /usr/lib/android-sdk/build-tools/debian/dx ]; then
  DEX_BIN="/usr/lib/android-sdk/build-tools/debian/dx"
elif command -v dx >/dev/null 2>&1; then
  DEX_BIN="dx"
else
  echo "ERROR: dalvik-exchange/dx not found" >&2
  exit 1
fi

KEYSTORE="$ANDROID_DIR/jarvis-debug.jks"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass jarvis2026 \
    -keypass jarvis2026 \
    -alias jarvis \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=JARVIS Assistant, OU=Mobile, O=JARVIS Systems, L=San Francisco, ST=CA, C=US"
fi

aapt package -f -m \
  -J "$ANDROID_DIR/gen" \
  -M "$ANDROID_DIR/AndroidManifest.xml" \
  -S "$ANDROID_DIR/res" \
  -I "$ANDROID_JAR"

javac --release 8 -cp "$ANDROID_JAR" -d "$ANDROID_DIR/obj" \
  "$ANDROID_DIR/src/com/jarvis/assistant/mobile/MainActivity.java"

"$DEX_BIN" --dex --output="$BUILD_DIR/classes.dex" "$ANDROID_DIR/obj"

aapt package -f \
  -M "$ANDROID_DIR/AndroidManifest.xml" \
  -S "$ANDROID_DIR/res" \
  -I "$ANDROID_JAR" \
  -F "$BUILD_DIR/app-unsigned.apk"

(cd "$BUILD_DIR" && aapt add app-unsigned.apk classes.dex >/dev/null)

zipalign -f -p 4 "$BUILD_DIR/app-unsigned.apk" "$BUILD_DIR/app-aligned.apk"

apksigner sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:jarvis2026 \
  --key-pass pass:jarvis2026 \
  --ks-key-alias jarvis \
  --out "$APK_OUT" \
  "$BUILD_DIR/app-aligned.apk"

apksigner verify --print-certs "$APK_OUT"
cp "$APK_OUT" "$ROOT_DIR/public/JARVIS-Assistant.apk"
ls -lh "$APK_OUT" "$ROOT_DIR/public/JARVIS-Assistant.apk"
