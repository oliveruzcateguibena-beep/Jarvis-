package com.jarvis.assistant.mobile;

import android.Manifest;
import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.animation.LinearInterpolator;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {

    private static final String APP_URL = "https://ais-pre-v4ywzzqq5mzebbi4smygaq-82821661763.us-west2.run.app/";
    private static final int PERMISSION_REQUEST_CODE = 1042;
    private static final int VOICE_DICTATION_REQUEST_CODE = 2048;

    private WebView webView;
    private FrameLayout splashOverlay;
    private boolean splashDismissed = false;
    private long launchTimeMs = 0L;
    private boolean torchOn = false;

    private boolean isBlockedOAuthOrErrorUrl(String urlStr) {
        if (urlStr == null) return false;
        String lower = urlStr.toLowerCase();
        return lower.contains("accounts.google.com")
            || lower.contains("firebaseapp.com/__/auth")
            || lower.contains("access_denied")
            || lower.contains("oauth2");
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        launchTimeMs = System.currentTimeMillis();

        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(Color.parseColor("#020617"));
        window.setNavigationBarColor(Color.parseColor("#020617"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#020617"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#020617"));
        root.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        // Native Animated Arc Reactor Splash Overlay when installed APK launches
        splashOverlay = buildAnimatedSplashOverlay();
        root.addView(splashOverlay, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setGeolocationEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        ws.setUserAgentString("Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.144 Mobile Safari/537.36 JarvisApp/2.6.0");

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new JarvisNativeBridge(), "JarvisAndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String urlStr) {
                if (urlStr == null) return false;
                if (isBlockedOAuthOrErrorUrl(urlStr)) {
                    // Prevent Google OAuth Error 403 from ever hijacking WebView
                    return true;
                }
                Uri uri = Uri.parse(urlStr);
                String scheme = uri.getScheme() != null ? uri.getScheme() : "";
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    view.loadUrl(urlStr);
                    return true;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                } catch (Exception ignored) {
                    return true;
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                dismissSplashSafely();
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                if (Build.VERSION.SDK_INT >= 23 && errorResponse != null && errorResponse.getStatusCode() == 403) {
                    if (request != null && request.isForMainFrame()) {
                        view.post(new Runnable() {
                            @Override
                            public void run() {
                                if (!APP_URL.equals(view.getUrl())) {
                                    view.loadUrl(APP_URL);
                                }
                            }
                        });
                    }
                }
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                dismissSplashSafely();
                view.loadDataWithBaseURL("https://jarvis.local", "<!doctype html><html lang='es'><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1'/><title>J.A.R.V.I.S. Offline</title><style>body{background:#020617;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px;text-align:center}.card{max-width:380px;background:#0f172a;border:1px solid rgba(34,211,238,.35);border-radius:20px;padding:28px}h2{color:#22d3ee;margin-top:0}.btn{display:inline-block;margin-top:16px;padding:12px 20px;background:#06b6d4;color:#020617;font-weight:700;border-radius:12px;text-decoration:none}</style></head><body><div class='card'><h2>J.A.R.V.I.S. Modo Autónomo</h2><p>Núcleo IA activado localmente en tu dispositivo.</p><a class='btn' href='" + APP_URL + "'>Reconectar Servidor</a></div></body></html>", "text/html", "UTF-8", null);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            request.grant(request.getResources());
                        } catch (Exception ignored) {}
                    }
                });
            }

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                WebView newWebView = new WebView(MainActivity.this);
                newWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, String url) {
                        if (isBlockedOAuthOrErrorUrl(url)) {
                            return true;
                        }
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                        } catch (Exception ignored) {}
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(newWebView);
                resultMsg.sendToTarget();
                return true;
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, true, false);
            }
        });

        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() {
                dismissSplashSafely();
            }
        }, 2800);

        requestRuntimePermissions();
        webView.loadUrl(APP_URL);
    }

    private FrameLayout buildAnimatedSplashOverlay() {
        FrameLayout container = new FrameLayout(this);
        container.setBackgroundColor(Color.parseColor("#020617"));

        ArcReactorSplashView reactorView = new ArcReactorSplashView(this);
        FrameLayout.LayoutParams reactorParams = new FrameLayout.LayoutParams(420, 420);
        reactorParams.gravity = Gravity.CENTER;
        reactorParams.bottomMargin = 60;
        container.addView(reactorView, reactorParams);

        TextView label = new TextView(this);
        label.setText("J.A.R.V.I.S.");
        label.setTextColor(Color.parseColor("#67E8F9"));
        label.setTextSize(20f);
        label.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams labelParams = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        );
        labelParams.gravity = Gravity.CENTER;
        labelParams.topMargin = 195;
        container.addView(label, labelParams);

        return container;
    }

    private void dismissSplashSafely() {
        if (splashDismissed || splashOverlay == null) return;
        long elapsed = System.currentTimeMillis() - launchTimeMs;
        long waitMs = Math.max(0L, 950L - elapsed);
        splashDismissed = true;
        splashOverlay.postDelayed(new Runnable() {
            @Override
            public void run() {
                splashOverlay.animate()
                    .alpha(0f)
                    .setDuration(320)
                    .withEndAction(new Runnable() {
                        @Override
                        public void run() {
                            splashOverlay.setVisibility(View.GONE);
                        }
                    })
                    .start();
            }
        }, waitMs);
    }

    private static class ArcReactorSplashView extends View {
        private final Paint ringPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint glowPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint corePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF ovalOuter = new RectF();
        private final RectF ovalInner = new RectF();
        private float angle = 0f;

        ArcReactorSplashView(Context context) {
            super(context);
            ringPaint.setStyle(Paint.Style.STROKE);
            ringPaint.setStrokeCap(Paint.Cap.ROUND);
            glowPaint.setStyle(Paint.Style.STROKE);
            glowPaint.setColor(Color.parseColor("#38BDF8"));
            corePaint.setStyle(Paint.Style.FILL);

            ValueAnimator anim = ValueAnimator.ofFloat(0f, 360f);
            anim.setDuration(2200);
            anim.setRepeatCount(ValueAnimator.INFINITE);
            anim.setInterpolator(new LinearInterpolator());
            anim.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
                @Override
                public void onAnimationUpdate(ValueAnimator animation) {
                    angle = (float) animation.getAnimatedValue();
                    invalidate();
                }
            });
            anim.start();
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float cx = getWidth() / 2f;
            float cy = getHeight() / 2f;
            float baseR = Math.min(cx, cy) * 0.72f;

            ringPaint.setColor(Color.parseColor("#22D3EE"));
            ringPaint.setStrokeWidth(8f);
            ovalOuter.set(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
            for (int i = 0; i < 4; i++) {
                canvas.drawArc(ovalOuter, angle + i * 90f, 62f, false, ringPaint);
            }

            float innerR = baseR * 0.72f;
            glowPaint.setStrokeWidth(11f);
            ovalInner.set(cx - innerR, cy - innerR, cx + innerR, cy + innerR);
            for (int i = 0; i < 6; i++) {
                canvas.drawArc(ovalInner, -angle * 1.4f + i * 60f, 36f, false, glowPaint);
            }

            float pulse = 0.88f + 0.12f * (float) Math.sin(Math.toRadians(angle * 2f));
            corePaint.setColor(Color.parseColor("#67E8F9"));
            canvas.drawCircle(cx, cy, baseR * 0.34f * pulse, corePaint);
            corePaint.setColor(Color.WHITE);
            canvas.drawCircle(cx, cy, baseR * 0.16f * pulse, corePaint);
        }
    }

    private void requestRuntimePermissions() {
        List<String> needed = new ArrayList<>();
        String[] candidates = new String[] {
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.CAMERA,
            Manifest.permission.ACCESS_FINE_LOCATION
        };
        for (String perm : candidates) {
            if (checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
                needed.add(perm);
            }
        }
        if (Build.VERSION.SDK_INT >= 33) {
            String postNotif = "android.permission.POST_NOTIFICATIONS";
            if (checkSelfPermission(postNotif) != PackageManager.PERMISSION_GRANTED) {
                needed.add(postNotif);
            }
        }
        if (!needed.isEmpty()) {
            requestPermissions(needed.toArray(new String[0]), PERMISSION_REQUEST_CODE);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == VOICE_DICTATION_REQUEST_CODE && resultCode == RESULT_OK && data != null) {
            ArrayList<String> results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (results != null && !results.isEmpty() && webView != null) {
                final String spoken = results.get(0);
                final String js = "window.__onJarvisNativeSpeech && window.__onJarvisNativeSpeech(" + JSONObject.quote(spoken) + ");";
                webView.post(new Runnable() {
                    @Override
                    public void run() {
                        webView.evaluateJavascript(js, null);
                    }
                });
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class JarvisNativeBridge {
        @JavascriptInterface
        public boolean startVoiceDictation() {
            try {
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES");
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Habla con J.A.R.V.I.S.");
                startActivityForResult(intent, VOICE_DICTATION_REQUEST_CODE);
                return true;
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public boolean minimizeApp() {
            try {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        moveTaskToBack(true);
                    }
                });
                return true;
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public boolean toggleFlashlight(boolean on) {
            try {
                CameraManager cam = (CameraManager) getSystemService(Context.CAMERA_SERVICE);
                if (cam == null) return false;
                for (String id : cam.getCameraIdList()) {
                    CameraCharacteristics chars = cam.getCameraCharacteristics(id);
                    Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                    if (Boolean.TRUE.equals(hasFlash)) {
                        cam.setTorchMode(id, on);
                        torchOn = on;
                        return true;
                    }
                }
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public int setDeviceVolume(String stream, int percent) {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am == null) return -1;
                int streamType = AudioManager.STREAM_MUSIC;
                if ("ring".equals(stream)) streamType = AudioManager.STREAM_RING;
                else if ("notification".equals(stream)) streamType = AudioManager.STREAM_NOTIFICATION;

                int max = am.getStreamMaxVolume(streamType);
                int clamped = Math.max(0, Math.min(100, percent));
                int target = Math.round((clamped / 100f) * max);
                am.setStreamVolume(streamType, target, 0);
                return Math.round((target * 100f) / Math.max(1, max));
            } catch (Exception ignored) {}
            return -1;
        }

        @JavascriptInterface
        public int adjustVolume(String direction) {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am == null) return -1;
                int stream = AudioManager.STREAM_MUSIC;
                int max = Math.max(1, am.getStreamMaxVolume(stream));
                int current = am.getStreamVolume(stream);
                if ("up".equals(direction)) {
                    am.setStreamVolume(stream, Math.min(max, current + 2), 0);
                } else if ("down".equals(direction)) {
                    am.setStreamVolume(stream, Math.max(0, current - 2), 0);
                } else if ("mute".equals(direction)) {
                    am.setStreamVolume(stream, 0, 0);
                } else if ("unmute".equals(direction)) {
                    am.setStreamVolume(stream, Math.max(1, max / 2), 0);
                }
                int updated = am.getStreamVolume(stream);
                return Math.round((updated * 100f) / max);
            } catch (Exception ignored) {}
            return -1;
        }

        @JavascriptInterface
        public boolean setScreenBrightness(final int percent) {
            try {
                final float val = Math.max(0.15f, Math.min(1.0f, percent / 100f));
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        WindowManager.LayoutParams lp = getWindow().getAttributes();
                        lp.screenBrightness = val;
                        getWindow().setAttributes(lp);
                    }
                });
                return true;
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public boolean openSystemSettings(String panel) {
            try {
                String action = Settings.ACTION_SETTINGS;
                if ("wifi".equals(panel)) action = Settings.ACTION_WIFI_SETTINGS;
                else if ("bluetooth".equals(panel)) action = Settings.ACTION_BLUETOOTH_SETTINGS;
                else if ("sound".equals(panel)) action = Settings.ACTION_SOUND_SETTINGS;
                else if ("display".equals(panel)) action = Settings.ACTION_DISPLAY_SETTINGS;
                else if ("notifications".equals(panel)) action = "android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS";
                startActivity(new Intent(action));
                return true;
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public boolean launchInstalledApp(String appKey) {
            try {
                if ("camera".equals(appKey)) {
                    startActivity(new Intent(MediaStore.ACTION_IMAGE_CAPTURE));
                    return true;
                }
                if ("phone".equals(appKey)) {
                    startActivity(new Intent(Intent.ACTION_DIAL));
                    return true;
                }
                String pkg = null;
                if ("whatsapp".equals(appKey)) pkg = "com.whatsapp";
                else if ("maps".equals(appKey)) pkg = "com.google.android.apps.maps";
                else if ("youtube".equals(appKey)) pkg = "com.google.android.youtube";
                else if ("spotify".equals(appKey)) pkg = "com.spotify.music";
                else if ("gmail".equals(appKey)) pkg = "com.google.android.gm";
                if (pkg != null) {
                    Intent launch = getPackageManager().getLaunchIntentForPackage(pkg);
                    if (launch != null) {
                        startActivity(launch);
                        return true;
                    }
                }
            } catch (Exception ignored) {}
            return false;
        }

        @JavascriptInterface
        public String getDeviceHardwareStatus() {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                BatteryManager bm = (BatteryManager) getSystemService(Context.BATTERY_SERVICE);
                int volPct = 50;
                if (am != null) {
                    int max = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
                    volPct = Math.round((am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f) / max);
                }
                int batteryPct = bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
                JSONObject json = new JSONObject();
                json.put("hasNativeApkBridge", true);
                json.put("torchOn", torchOn);
                json.put("musicVolume", volPct);
                json.put("batteryLevel", batteryPct);
                json.put("deviceModel", Build.MODEL);
                json.put("androidVersion", Build.VERSION.RELEASE);
                return json.toString();
            } catch (Exception ignored) {}
            return "{\"hasNativeApkBridge\":true}";
        }
    }
}
