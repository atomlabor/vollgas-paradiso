package de.atomlabor.vollgas;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.view.Display;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/** Hülle um das Spiel: lädt die Web-Dateien aus den Assets und kümmert sich um alles, was Android Auto verlangt. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";

    private WebView web;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean ready, resumed, musicOn = true, playing;
    private int padButtons;
    private float stickX, stickY;
    private float dpadX, dpadY, gas, bremse;
    private PowerManager power;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private int heat;
    private long heatSince;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                .setOnAudioFocusChangeListener(c -> { if (c == AudioManager.AUDIOFOCUS_LOSS || c == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) js("VOLLGAS.pause()"); })
                .build();
        power = (PowerManager) getSystemService(Context.POWER_SERVICE);
        saveHeat();
        // Am Handy quer, im Auto entscheidet das Display. Das Spiel kann auch hochkant.
        if (onPhone()) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);

        createWebView();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void createWebView() {
        ready = false;
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18, 8, 31));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setFocusableInTouchMode(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Host(), "AndroidHost");
        web.setWebViewClient(new AssetClient());
        web.setOnApplyWindowInsetsListener((v, in) -> { sendInsets(in); return in; });
        setContentView(web);
        hideBars();
        web.requestFocus();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /* ---------- Wärme: Im Auto rechnet das Handy, codiert das Bild als Video und lädt oft gleichzeitig ---------- */
    private void saveHeat() {
        // Dauerleistung statt kurzer Spitzen, und 60 Hz reichen auch auf schnellen Handydisplays
        if (power.isSustainedPerformanceModeSupported()) getWindow().setSustainedPerformanceMode(true);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredRefreshRate = 60f;
        getWindow().setAttributes(p);
    }

    /** Fragt alle zehn Sekunden, wie viel Luft bis zur Drosselung bleibt, und gibt dem Spiel eine Stufe von 0 bis 3. */
    private final Runnable thermometer = new Runnable() {
        @Override
        public void run() {
            if (!resumed || Build.VERSION.SDK_INT < 29) return;
            int status = power.getCurrentThermalStatus();
            float room = Build.VERSION.SDK_INT >= 30 ? power.getThermalHeadroom(10) : Float.NaN; // 1,0 = starke Drosselung
            int now = 0;
            if (room >= .85f || status >= PowerManager.THERMAL_STATUS_LIGHT) now = 1;
            if (room >= .95f || status >= PowerManager.THERMAL_STATUS_MODERATE) now = 2;
            if (room > 1.05f || status >= PowerManager.THERMAL_STATUS_SEVERE) now = 3;
            long t = SystemClock.elapsedRealtime();
            // Hoch sofort, runter erst nach 45 Sekunden und nur eine Stufe, damit es nicht pendelt
            if (now > heat || (now < heat && t - heatSince > 45_000)) {
                heat = now > heat ? now : heat - 1;
                heatSince = t;
            } else if (now == heat) heatSince = t;
            js("VOLLGAS.heat(" + heat + ")");
            clock.postDelayed(this, 10_000);
        }
    };

    private boolean onPhone() {
        Display d = Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
        return d == null || d.getDisplayId() == Display.DEFAULT_DISPLAY;
    }

    private void js(String code) {
        if (web != null && ready) web.evaluateJavascript("window.VOLLGAS&&" + code, null);
    }

    /* ---------- Lebenszyklus: Fährt das Auto los, stoppt Android Auto die Activity. Dann ist sofort Ruhe. ---------- */
    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        web.onResume();
        js("VOLLGAS.hide(false)");
        updateFocus();
        clock.removeCallbacks(thermometer);
        clock.postDelayed(thermometer, 1_000);
    }

    @Override
    protected void onPause() {
        resumed = false;
        clock.removeCallbacks(thermometer);
        js("VOLLGAS.hide(true)");
        audio.abandonAudioFocusRequest(focus);
        super.onPause();
    }

    @Override
    protected void onStop() {
        web.onPause();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private void updateFocus() {
        // Nur die eigene Musik unterbricht Radio oder Podcast. Musik aus = beides läuft weiter.
        if (resumed && playing && musicOn) audio.requestAudioFocus(focus);
        else if (!musicOn) audio.abandonAudioFocusRequest(focus);
    }

    /* ---------- Zurück ---------- */
    private void goBack() {
        if (!ready) { finish(); return; }
        web.evaluateJavascript("window.VOLLGAS?VOLLGAS.back():false", r -> { if (!"true".equals(r)) finish(); });
    }

    // Nur noch für Android 8 bis 12. Ab Android 13 läuft "Zurück" über den Callback aus onCreate.
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() { goBack(); }

    /* ---------- Gamepad und Drehregler ---------- */
    private static boolean fromPad(int source) {
        return (source & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (source & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private void sendPad() {
        float x = Math.max(-1, Math.min(1, stickX + dpadX)), y = Math.max(-1, Math.min(1, stickY + dpadY));
        js(String.format(Locale.US, "VOLLGAS.pad(%.3f,%.3f,%d,%.2f,%.2f)", x, y, padButtons, gas, bremse));
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        if (fromPad(e.getSource())) {
            int bit = 0;
            switch (k) {
                case KeyEvent.KEYCODE_BUTTON_A: bit = 1; break;
                case KeyEvent.KEYCODE_BUTTON_X: case KeyEvent.KEYCODE_BUTTON_Y: case KeyEvent.KEYCODE_BUTTON_R1: bit = 8; break;
                case KeyEvent.KEYCODE_BUTTON_B: case KeyEvent.KEYCODE_BUTTON_L1: bit = 2; break;
                case KeyEvent.KEYCODE_BUTTON_R2: gas = down ? Math.max(gas, 1) : 0; sendPad(); return true;
                case KeyEvent.KEYCODE_BUTTON_L2: bremse = down ? Math.max(bremse, 1) : 0; sendPad(); return true;
                case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MENU: bit = 4; break;
                case KeyEvent.KEYCODE_DPAD_LEFT: dpadX = down ? -1 : 0; sendPad(); return true;
                case KeyEvent.KEYCODE_DPAD_RIGHT: dpadX = down ? 1 : 0; sendPad(); return true;
                case KeyEvent.KEYCODE_DPAD_UP: dpadY = down ? -1 : 0; sendPad(); return true;
                case KeyEvent.KEYCODE_DPAD_DOWN: dpadY = down ? 1 : 0; sendPad(); return true;
                default: break;
            }
            if (bit != 0) {
                padButtons = down ? padButtons | bit : padButtons & ~bit;
                sendPad();
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK && e.getAction() == MotionEvent.ACTION_MOVE) {
            stickX = e.getAxisValue(MotionEvent.AXIS_X);
            stickY = e.getAxisValue(MotionEvent.AXIS_Y);
            dpadX = e.getAxisValue(MotionEvent.AXIS_HAT_X);
            dpadY = e.getAxisValue(MotionEvent.AXIS_HAT_Y);
            gas = Math.max(e.getAxisValue(MotionEvent.AXIS_GAS), e.getAxisValue(MotionEvent.AXIS_RTRIGGER));
            bremse = Math.max(e.getAxisValue(MotionEvent.AXIS_BRAKE), e.getAxisValue(MotionEvent.AXIS_LTRIGGER));
            sendPad();
            return true;
        }
        return super.dispatchGenericMotionEvent(e);
    }

    /* ---------- Vollbild ---------- */
    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) hideBars();
    }

    private void sendInsets(WindowInsets in) {
        float d = getResources().getDisplayMetrics().density;
        int l, t, r, b;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            l = i.left; t = i.top; r = i.right; b = i.bottom;
        } else {
            l = in.getSystemWindowInsetLeft(); t = in.getSystemWindowInsetTop(); r = in.getSystemWindowInsetRight(); b = in.getSystemWindowInsetBottom();
        }
        js(String.format(Locale.US, "VOLLGAS.insets(%.1f,%.1f,%.1f,%.1f)", t / d, r / d, b / d, l / d));
    }

    /* ---------- Rückkanal aus dem Spiel ---------- */
    private final class Host {
        @JavascriptInterface public void ready(boolean music) {
            runOnUiThread(() -> {
                ready = true;
                musicOn = music;
                js("VOLLGAS.car(" + !onPhone() + ")");
                js("VOLLGAS.heat(" + heat + ")");
                if (web.getRootWindowInsets() != null) sendInsets(web.getRootWindowInsets());
                if (!resumed) js("VOLLGAS.hide(true)");
            });
        }
        @JavascriptInterface public void playing(boolean on) { runOnUiThread(() -> { playing = on; updateFocus(); }); }
        @JavascriptInterface public void quit(String ignored) { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
        @JavascriptInterface public void music(boolean on) { runOnUiThread(() -> { musicOn = on; updateFocus(); }); }
    }

    /** Liefert die Spieldateien aus den Assets unter einer https-Adresse aus. Alles andere wird mit 404 beantwortet, die App geht nie ins Netz. */
    private final class AssetClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!HOST.equals(u.getHost())) return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.emptyMap(), null);
            String p = u.getPath() == null || "/".equals(u.getPath()) ? "index.html" : u.getPath().substring(1);
            try {
                return new WebResourceResponse(mime(p), p.endsWith(".html") || p.endsWith(".js") ? "utf-8" : null, getAssets().open(p));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.emptyMap(), null);
            }
        }

        private String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".png")) return "image/png";
            if (p.endsWith(".webp")) return "image/webp";
            if (p.endsWith(".bin")) return "application/octet-stream";
            if (p.endsWith(".woff2")) return "font/woff2";
            if (p.endsWith(".mp3")) return "audio/mpeg";
            return "text/plain";
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            if (HOST.equals(q.getUrl().getHost())) return false;
            // Links nur am Handy öffnen, nie auf dem Autodisplay
            if (onPhone()) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (RuntimeException ignored) { /* kein Browser da */ }
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Grafikprozess weg (z. B. Speicher knapp): neu starten, der Spielstand ist gesichert
            if (v == web) { v.destroy(); createWebView(); }
            return true;
        }
    }
}
