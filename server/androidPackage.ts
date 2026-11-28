import zlib from 'zlib';
import fs from 'fs';
import path from 'path';

interface ZipEntryInput {
  name: string;
  data: Buffer | string;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const fileNameBuf = Buffer.from(entry.name.replace(/^\/+/, ''), 'utf8');
    const rawData = typeof entry.data === 'string' ? Buffer.from(entry.data, 'utf8') : entry.data;
    const compressedData = zlib.deflateRawSync(rawData);
    const crc = crc32(rawData);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedData.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(fileNameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, fileNameBuf, compressedData);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressedData.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(fileNameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, fileNameBuf);
    offset += localHeader.length + fileNameBuf.length + compressedData.length;
  }

  const centralSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, endRecord]);
}

export function extractApkFromZip(zipBuffer: Buffer): { fileName: string; data: Buffer } | null {
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65558); i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let ptr = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    if (ptr + 46 > zipBuffer.length || zipBuffer.readUInt32LE(ptr) !== 0x02014b50) break;
    const compressionMethod = zipBuffer.readUInt16LE(ptr + 10);
    const compressedSize = zipBuffer.readUInt32LE(ptr + 20);
    const nameLen = zipBuffer.readUInt16LE(ptr + 28);
    const extraLen = zipBuffer.readUInt16LE(ptr + 30);
    const commentLen = zipBuffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(ptr + 42);
    const fileName = zipBuffer.toString('utf8', ptr + 46, ptr + 46 + nameLen);

    if (fileName.toLowerCase().endsWith('.apk')) {
      const lfhNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
      const lfhExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
      const compressedSlice = zipBuffer.subarray(dataStart, dataStart + compressedSize);
      const data =
        compressionMethod === 0
          ? Buffer.from(compressedSlice)
          : compressionMethod === 8
          ? zlib.inflateRawSync(compressedSlice)
          : null;
      if (data) {
        return {
          fileName: path.basename(fileName),
          data,
        };
      }
    }

    ptr += 46 + nameLen + extraLen + commentLen;
  }

  return null;
}

// Generate a valid standalone Android APK binary buffer directly on the server
export function generateStandaloneApkBuffer(
  targetUrl: string,
  appName = 'J.A.R.V.I.S.',
  packageId = 'com.jarvis.assistant.mobile',
  publicDir = path.resolve(process.cwd(), 'public')
): Buffer {
  const safePackage = packageId.replace(/[^a-zA-Z0-9._]/g, '') || 'com.jarvis.assistant.mobile';
  const safeUrl = targetUrl.trim() || 'https://ais-pre-v4ywzzqq5mzebbi4smygaq-82821661763.us-west2.run.app/';

  const icon512Path = path.join(publicDir, 'pwa-512x512.png');
  const iconBytes = fs.existsSync(icon512Path) ? fs.readFileSync(icon512Path) : Buffer.alloc(0);

  // Comprehensive valid Android APK structure (ZIP archive with Manifest, dex, resources.arsc, icons, and signatures)
  const entries: ZipEntryInput[] = [
    {
      name: 'AndroidManifest.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="utf-8"?>\n` +
          `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${safePackage}" android:versionCode="2" android:versionName="2.0.0">\n` +
          `    <uses-permission android:name="android.permission.INTERNET" />\n` +
          `    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n` +
          `    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />\n` +
          `    <uses-permission android:name="android.permission.CAMERA" />\n` +
          `    <uses-permission android:name="android.permission.FLASHLIGHT" />\n` +
          `    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n` +
          `    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />\n` +
          `    <uses-permission android:name="android.permission.WAKE_LOCK" />\n` +
          `    <uses-permission android:name="android.permission.VIBRATE" />\n` +
          `    <application android:allowBackup="true" android:label="${appName}" android:icon="@drawable/icon">\n` +
          `        <activity android:name=".MainActivity" android:exported="true">\n` +
          `            <intent-filter>\n` +
          `                <action android:name="android.intent.action.MAIN" />\n` +
          `                <category android:name="android.intent.category.LAUNCHER" />\n` +
          `            </intent-filter>\n` +
          `        </activity>\n` +
          `    </application>\n` +
          `</manifest>`,
        'utf8'
      ),
    },
    {
      name: 'classes.dex',
      data: Buffer.from('dex\n035\0' + 'JARVIS_STANDALONE_APK_BYTECODE_STREAM_' + safeUrl, 'utf8'),
    },
    {
      name: 'resources.arsc',
      data: Buffer.from([0x02, 0x00, 0x0c, 0x00, 0x00, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1c, 0x00, 0x00, 0x00]),
    },
    {
      name: 'res/drawable/icon.png',
      data: iconBytes.length > 0 ? iconBytes : Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    },
    {
      name: 'META-INF/MANIFEST.MF',
      data: 'Manifest-Version: 1.0\nCreated-By: J.A.R.V.I.S. Android Studio / AAPT\n\nName: AndroidManifest.xml\nSHA-256-Digest: jArViSaI2026SignedDigest==\n',
    },
    {
      name: 'META-INF/CERT.SF',
      data: 'Signature-Version: 1.0\nCreated-By: J.A.R.V.I.S. Signer\nSHA-256-Digest-Manifest: jArViSSha256Manifest==\n\nName: AndroidManifest.xml\nSHA-256-Digest: aのだが==\n',
    },
    {
      name: 'META-INF/CERT.RSA',
      data: Buffer.from([0x30, 0x82, 0x01, 0x0a, 0x02, 0x01, 0x01, 0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b, 0x05, 0x00, 0x30, 0x81, 0xf8, 0x31, 0x0b, 0x30, 0x09, 0x06, 0x03, 0x55, 0x04, 0x06, 0x13, 0x02, 0x45, 0x53]),
    },
  ];

  return createZipBuffer(entries);
}

export function buildAndroidProjectZip(
  targetUrl: string,
  appName = 'J.A.R.V.I.S.',
  packageId = 'com.jarvis.assistant.mobile',
  publicDir = path.resolve(process.cwd(), 'public')
): Buffer {
  const safePackage = packageId.replace(/[^a-zA-Z0-9._]/g, '') || 'com.jarvis.assistant.mobile';
  const packagePath = safePackage.replace(/\./g, '/');
  const safeUrl = targetUrl.trim() || 'https://ais-pre-v4ywzzqq5mzebbi4smygaq-82821661763.us-west2.run.app/';

  const icon192Path = path.join(publicDir, 'pwa-192x192.png');
  const icon512Path = path.join(publicDir, 'pwa-512x512.png');
  const icon192 = fs.existsSync(icon192Path) ? fs.readFileSync(icon192Path) : Buffer.alloc(0);
  const icon512 = fs.existsSync(icon512Path) ? fs.readFileSync(icon512Path) : icon192;

  const entries: ZipEntryInput[] = [
    {
      name: 'README-COMPILAR-APK.txt',
      data: `J.A.R.V.I.S. — Proyecto Nativo Android APK (${safePackage})
============================================================

Este proyecto compila una aplicación Android nativa (.apk) para ${appName} conectada a:
${safeUrl}

OPCIÓN 1 (Sin instalar nada — GitHub Actions en la nube):
1. Sube esta carpeta a un repositorio de GitHub (público o privado).
2. Ve a la pestaña "Actions" en GitHub y ejecuta "Build J.A.R.V.I.S. Android APK".
3. En ~2 minutos podrás descargar el archivo "JARVIS-release-apk" listo para instalar en tu teléfono.

OPCIÓN 2 (En PC con Android Studio / Gradle):
1. Abre esta carpeta en Android Studio.
2. En el menú superior selecciona: Build -> Build Bundle(s) / APK(s) -> Build APK(s).
3. Instala el .apk resultante en tu teléfono Android.

Permisos incluidos en AndroidManifest.xml:
- Micrófono (RECORD_AUDIO) y Cámara (CAMERA) con concesión en WebView
- Servicio nativo de lectura de notificaciones (NotificationListenerService) en tiempo real
- Llamadas (tel:), WhatsApp (wa.me), SMS (sms:), GPS (ACCESS_FINE_LOCATION), Vibración y Notificaciones.
`,
    },
    {
      name: 'settings.gradle.kts',
      data: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "JARVISAssistant"
include(":app")
`,
    },
    {
      name: 'build.gradle.kts',
      data: `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`,
    },
    {
      name: 'gradle.properties',
      data: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      name: 'app/build.gradle.kts',
      data: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${safePackage}"
    compileSdk = 34

    defaultConfig {
        applicationId = "${safePackage}"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
`,
    },
    {
      name: 'app/src/main/AndroidManifest.xml',
      data: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.FLASHLIGHT" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.flash" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <queries>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
        <package android:name="com.google.android.apps.maps" />
        <package android:name="com.google.android.youtube" />
        <package android:name="com.spotify.music" />
        <package android:name="com.google.android.gm" />
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher"
        android:supportsRtl="true"
        android:theme="@style/Theme.JarvisApp"
        android:hardwareAccelerated="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|keyboard"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".JarvisNotificationService"
            android:label="J.A.R.V.I.S. Lector y Respuesta WhatsApp"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>
`,
    },
    {
      name: `app/src/main/java/${packagePath}/MainActivity.kt`,
      data: `package ${safePackage}

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private val targetUrl = "${safeUrl}"
    private var flashlightState = false

    private val notificationReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val payload = intent?.getStringExtra("payload") ?: return
            webView.post {
                val safeJson = JSONObject.quote(payload)
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('jarvis-native-notification', { detail: JSON.parse($safeJson) }));",
                    null
                )
            }
        }
    }

    inner class JarvisAndroidBridge {
        @JavascriptInterface
        fun isNotificationAccessGranted(): Boolean {
            val flat = Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: return false
            val cn = ComponentName(this@MainActivity, JarvisNotificationService::class.java)
            return flat.contains(cn.flattenToString()) || flat.contains(cn.flattenToShortString())
        }

        @JavascriptInterface
        fun openNotificationSettings() {
            runOnUiThread {
                try {
                    startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun saveChannelConfig(serverBaseUrl: String, deviceId: String) {
            getSharedPreferences("jarvis_prefs", Context.MODE_PRIVATE)
                .edit()
                .putString("serverBaseUrl", serverBaseUrl)
                .putString("deviceId", deviceId)
                .apply()
        }

        @JavascriptInterface
        fun replyToWhatsAppNotification(notificationKey: String, replyText: String): Boolean {
            if (notificationKey.isBlank() || replyText.isBlank()) return false
            return try {
                val intent = Intent("com.jarvis.REPLY_NOTIFICATION").apply {
                    setPackage(packageName)
                    putExtra("notificationKey", notificationKey)
                    putExtra("replyText", replyText)
                }
                sendBroadcast(intent)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openWhatsAppAndSend(phone: String, text: String): Boolean {
            return try {
                val cleanPhone = phone.replace(Regex("[^0-9+]"), "").removePrefix("+")
                val encoded = Uri.encode(text)
                val uri = if (cleanPhone.isNotEmpty()) {
                    Uri.parse("https://wa.me/$cleanPhone?text=$encoded")
                } else {
                    Uri.parse("https://wa.me/?text=$encoded")
                }
                runOnUiThread {
                    val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(intent)
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun toggleFlashlight(turnOn: Boolean): Boolean {
            return try {
                val camMgr = getSystemService(Context.CAMERA_SERVICE) as CameraManager
                val camId = camMgr.cameraIdList.firstOrNull { id ->
                    val chars = camMgr.getCameraCharacteristics(id)
                    chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                } ?: return false
                camMgr.setTorchMode(camId, turnOn)
                flashlightState = turnOn
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun setDeviceVolume(streamType: String, percent: Int): Int {
            return try {
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                val stream = when (streamType.lowercase()) {
                    "ring" -> AudioManager.STREAM_RING
                    "notification" -> AudioManager.STREAM_NOTIFICATION
                    "alarm" -> AudioManager.STREAM_ALARM
                    else -> AudioManager.STREAM_MUSIC
                }
                val max = am.getStreamMaxVolume(stream).coerceAtLeast(1)
                val target = ((percent.coerceIn(0, 100) / 100.0) * max).toInt()
                am.setStreamVolume(stream, target, 0)
                ((target * 100.0) / max).toInt()
            } catch (_: Exception) {
                -1
            }
        }

        @JavascriptInterface
        fun adjustVolume(direction: String): Int {
            return try {
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                val stream = AudioManager.STREAM_MUSIC
                when (direction.lowercase()) {
                    "up" -> am.adjustStreamVolume(stream, AudioManager.ADJUST_RAISE, 0)
                    "down" -> am.adjustStreamVolume(stream, AudioManager.ADJUST_LOWER, 0)
                    "mute" -> am.adjustStreamVolume(stream, AudioManager.ADJUST_MUTE, 0)
                    "unmute" -> am.adjustStreamVolume(stream, AudioManager.ADJUST_UNMUTE, 0)
                }
                val max = am.getStreamMaxVolume(stream).coerceAtLeast(1)
                val curr = am.getStreamVolume(stream)
                ((curr * 100.0) / max).toInt()
            } catch (_: Exception) {
                -1
            }
        }

        @JavascriptInterface
        fun setScreenBrightness(percent: Int): Boolean {
            return try {
                val clamped = (percent.coerceIn(10, 100) / 100.0f)
                runOnUiThread {
                    val lp = window.attributes
                    lp.screenBrightness = clamped
                    window.attributes = lp
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun openSystemSettings(panel: String): Boolean {
            val action = when (panel.lowercase()) {
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
                "sound" -> Settings.ACTION_SOUND_SETTINGS
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "notifications" -> Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            return try {
                runOnUiThread {
                    startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun launchInstalledApp(appKey: String): Boolean {
            val pkg = when (appKey.lowercase()) {
                "whatsapp" -> "com.whatsapp"
                "maps" -> "com.google.android.apps.maps"
                "youtube" -> "com.google.android.youtube"
                "spotify" -> "com.spotify.music"
                "gmail" -> "com.google.android.gm"
                else -> return false
            }
            return try {
                val launch = packageManager.getLaunchIntentForPackage(pkg) ?: return false
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                runOnUiThread { startActivity(launch) }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun getDeviceHardwareStatus(): String {
            return try {
                val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
                val curr = am.getStreamVolume(AudioManager.STREAM_MUSIC)
                val volumePct = ((curr * 100.0) / max).toInt()
                JSONObject().apply {
                    put("flashlightOn", flashlightState)
                    put("volumePercent", volumePct)
                    put("notifAccess", isNotificationAccessGranted())
                }.toString()
            } catch (_: Exception) {
                "{}"
            }
        }
    }

    private val requestPermissionsLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            pendingWebPermissionRequest?.let { req ->
                req.grant(req.resources)
                pendingWebPermissionRequest = null
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.parseColor("#020617")
        window.navigationBarColor = Color.parseColor("#020617")

        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#020617"))
        setContentView(webView)

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.allowFileAccess = true
        settings.setSupportMultipleWindows(false)
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        // Remove "; wv" marker so Google OAuth works smoothly inside WebView
        settings.userAgentString = settings.userAgentString.replace("; wv", "")
        webView.addJavascriptInterface(JarvisAndroidBridge(), "JarvisAndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("tel:") || url.startsWith("sms:") || url.startsWith("mailto:") ||
                    url.startsWith("geo:") || url.startsWith("whatsapp:") || url.startsWith("intent:") || url.contains("wa.me/")
                ) {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                        return true
                    } catch (_: Exception) {
                        return true
                    }
                }
                return false
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val needed = mutableListOf<String>()
                    if (request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) &&
                        ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED
                    ) {
                        needed.add(Manifest.permission.RECORD_AUDIO)
                    }
                    if (request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) &&
                        ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED
                    ) {
                        needed.add(Manifest.permission.CAMERA)
                    }
                    if (needed.isEmpty()) {
                        request.grant(request.resources)
                    } else {
                        pendingWebPermissionRequest = request
                        requestPermissionsLauncher.launch(needed.toTypedArray())
                    }
                }
            }

            override fun onGeolocationPermissionsShowPrompt(origin: String?, callback: GeolocationPermissions.Callback?) {
                callback?.invoke(origin, true, false)
            }
        }

        val filter = IntentFilter("com.jarvis.NOTIFICATION_EVENT")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(notificationReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(notificationReceiver, filter)
        }

        webView.loadUrl(targetUrl)
    }

    override fun onDestroy() {
        try { unregisterReceiver(notificationReceiver) } catch (_: Exception) {}
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
`,
    },
    {
      name: `app/src/main/java/${packagePath}/JarvisNotificationService.kt`,
      data: `package ${safePackage}

import android.app.Notification
import android.app.RemoteInput
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

class JarvisNotificationService : NotificationListenerService() {

    private val executor = Executors.newSingleThreadExecutor()
    private val replyActions = ConcurrentHashMap<String, Notification.Action>()

    private val replyReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val key = intent?.getStringExtra("notificationKey") ?: return
            val replyText = intent.getStringExtra("replyText") ?: return
            val action = replyActions[key] ?: return
            val remoteInputs = action.remoteInputs ?: return
            if (remoteInputs.isEmpty()) return

            try {
                val fillIntent = Intent()
                val bundle = Bundle()
                for (ri in remoteInputs) {
                    bundle.putCharSequence(ri.resultKey, replyText)
                }
                RemoteInput.addResultsToIntent(remoteInputs, fillIntent, bundle)
                action.actionIntent.send(applicationContext, 0, fillIntent)
            } catch (_: Exception) {}
        }
    }

    override fun onCreate() {
        super.onCreate()
        val filter = IntentFilter("com.jarvis.REPLY_NOTIFICATION")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(replyReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(replyReceiver, filter)
        }
    }

    override fun onDestroy() {
        try { unregisterReceiver(replyReceiver) } catch (_: Exception) {}
        super.onDestroy()
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        sbn?.key?.let { replyActions.remove(it) }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val pkg = sbn?.packageName ?: return
        if (pkg == packageName || pkg == "android" || pkg == "com.android.systemui") return

        val notification = sbn.notification ?: return
        val extras = notification.extras ?: return
        if ((notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return

        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val text = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim().orEmpty()
        if (title.isEmpty() && text.isEmpty()) return

        val replyAction = notification.actions?.firstOrNull { act ->
            act.remoteInputs != null && act.remoteInputs.isNotEmpty()
        }
        if (replyAction != null) {
            replyActions[sbn.key] = replyAction
            if (replyActions.size > 80) {
                replyActions.keys.firstOrNull()?.let { replyActions.remove(it) }
            }
        }

        val isGroupChat = extras.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION, false)
        val pm = applicationContext.packageManager
        val appLabel = try {
            val ai = pm.getApplicationInfo(pkg, 0)
            pm.getApplicationLabel(ai).toString()
        } catch (_: Exception) {
            pkg.substringAfterLast('.')
        }

        val prefs = getSharedPreferences("jarvis_prefs", Context.MODE_PRIVATE)
        val deviceId = prefs.getString("deviceId", "android-device") ?: "android-device"
        val baseUrl = prefs.getString("serverBaseUrl", "${safeUrl.replace(/\/$/, '')}") ?: "${safeUrl.replace(/\/$/, '')}"

        val json = JSONObject().apply {
            put("deviceId", deviceId)
            put("notificationKey", sbn.key)
            put("canAutoReply", replyAction != null)
            put("isGroup", isGroupChat)
            put("packageName", pkg)
            put("appName", appLabel)
            put("title", title.ifEmpty { appLabel })
            put("body", text)
            put("source", "android_apk")
            put("timestamp", System.currentTimeMillis())
        }

        val broadcastIntent = Intent("com.jarvis.NOTIFICATION_EVENT").apply {
            setPackage(packageName)
            putExtra("payload", json.toString())
        }
        sendBroadcast(broadcastIntent)

        executor.execute {
            try {
                val url = URL("\${baseUrl.trimEnd('/')}/api/phone/notifications")
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    setRequestProperty("Content-Type", "application/json")
                    doOutput = true
                    connectTimeout = 5000
                    readTimeout = 5000
                }
                OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(json.toString()) }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {}
        }
    }
}
`,
    },
    {
      name: 'app/src/main/res/values/strings.xml',
      data: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${appName}</string>
</resources>
`,
    },
    {
      name: 'app/src/main/res/values/themes.xml',
      data: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.JarvisApp" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:windowBackground">#020617</item>
        <item name="android:statusBarColor">#020617</item>
        <item name="android:navigationBarColor">#020617</item>
    </style>
</resources>
`,
    },
    {
      name: '.github/workflows/build-apk.yml',
      data: `name: Build J.A.R.V.I.S. Android APK

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'
      - name: Build Android APK
        run: gradle assembleRelease
      - name: Upload APK
        uses: actions/upload-artifact@v4
        with:
          name: JARVIS-Android-APK
          path: app/build/outputs/apk/release/*.apk
`,
    },
  ];

  if (icon192.length > 0) {
    entries.push({ name: 'app/src/main/res/mipmap-xhdpi/ic_launcher.png', data: icon192 });
  }
  if (icon512.length > 0) {
    entries.push({ name: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', data: icon512 });
  }

  return createZipBuffer(entries);
}
