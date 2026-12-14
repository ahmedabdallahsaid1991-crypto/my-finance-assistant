package com.ahmedabdallah.myfinance;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.util.Log;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Locale;

/**
 * Thin Android shell around the My Finance Assistant web app.
 * It opens the live site, keeps it on the newest build, and adds pull-to-refresh.
 * It asks for no permission at all: the only one declared is INTERNET.
 */
public class MainActivity extends Activity {

    static final String APP_URL = "https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/index.html";
    static final int REQ_FILE = 103;

    WebView web;
    TextView pullHint;
    ValueCallback<Uri[]> fileCallback;
    boolean pageReady = false;
    float downY = 0, downX = 0;
    boolean pulling = false;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " MyFinanceAndroid/1.3");
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new PageBridge(), "AndroidApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return handleUrl(r.getUrl());
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                pageReady = true;
                if (pullHint != null) pullHint.setVisibility(View.GONE);
                v.evaluateJavascript("document.title", new ValueCallback<String>() {
                    public void onReceiveValue(String t) {
                        Log.i("MFA", "loaded page title: " + t);
                    }
                });
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    startActivityForResult(Intent.createChooser(i, "اختر ملف"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
            }
        });

        web.setDownloadListener(new DownloadListener() {
            @Override public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
                handleDownload(url, cd, mime);
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        pullHint = new TextView(this);
        pullHint.setText("اسحب لأسفل للتحديث");
        pullHint.setTextSize(12f);
        pullHint.setGravity(Gravity.CENTER);
        pullHint.setPadding(dp(18), dp(9), dp(18), dp(9));
        pullHint.setBackgroundColor(0xE6121D30);
        pullHint.setTextColor(0xFFEDF4FF);
        pullHint.setVisibility(View.GONE);
        FrameLayout.LayoutParams hintLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        hintLp.topMargin = dp(10);
        root.addView(pullHint, hintLp);

        setContentView(root);

        web.setOnTouchListener(new View.OnTouchListener() {
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downY = e.getY();
                        downX = e.getX();
                        pulling = !web.canScrollVertically(-1);
                        break;
                    case MotionEvent.ACTION_MOVE:
                        if (pulling) {
                            float dy = e.getY() - downY;
                            float dx = Math.abs(e.getX() - downX);
                            if (dy > dp(90) && dy > dx * 1.5f) {
                                pullHint.setText("أفلت للتحديث");
                                pullHint.setVisibility(View.VISIBLE);
                            } else if (dy < dp(60)) {
                                pullHint.setVisibility(View.GONE);
                            }
                        }
                        break;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (pulling && pullHint.getVisibility() == View.VISIBLE
                                && (e.getY() - downY) > dp(90)) {
                            reloadLatest();
                        } else {
                            pullHint.setVisibility(View.GONE);
                        }
                        pulling = false;
                        break;
                }
                return false;
            }
        });

        web.loadUrl(startUrl());
    }

    // ---------- newest web build ----------

    static String dayKey() {
        return new java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US).format(new java.util.Date());
    }

    /** A URL the WebView has never cached, so the first launch of each day hits the network. */
    String startUrl() {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("mfa_web_cache", MODE_PRIVATE);
            String today = dayKey();
            if (!today.equals(sp.getString("day", ""))) {
                // drop the WebView's own copy of the web app once a day; page data
                // (localStorage) and the Firebase session are untouched
                web.clearCache(true);
                sp.edit().putString("day", today).apply();
            }
        } catch (Throwable ignored) {
        }
        return APP_URL + "?app=android&d=" + dayKey();
    }

    /** Pull-to-refresh: a unique URL every time, so nothing cached can answer with an older build. */
    void reloadLatest() {
        if (pullHint != null) {
            pullHint.setText("جارٍ التحديث…");
            pullHint.setVisibility(View.VISIBLE);
        }
        pageReady = false;
        web.loadUrl(APP_URL + "?app=android&t=" + System.currentTimeMillis());
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private boolean handleUrl(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.US);
        String host = uri.getHost() == null ? "" : uri.getHost();
        String path = uri.getPath() == null ? "" : uri.getPath();
        if ("https".equals(scheme) && "ahmedabdallahsaid1991-crypto.github.io".equals(host.toLowerCase(Locale.US))
                && path.startsWith("/my-finance-assistant/")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
        }
        return true;
    }

    // ---------- file export from the page (CSV etc.) ----------

    class PageBridge {
        @JavascriptInterface
        public void saveBase64(final String name, final String b64) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        saveBytes(name, Base64.decode(b64, Base64.DEFAULT));
                    } catch (Exception e) {
                        toast("مش قادر أحفظ الملف");
                    }
                }
            });
        }
    }

    void handleDownload(String url, String contentDisposition, String mime) {
        if (url == null) return;
        if (url.startsWith("data:")) {
            try {
                int comma = url.indexOf(',');
                String meta = url.substring(5, comma);
                String data = url.substring(comma + 1);
                byte[] bytes = meta.contains("base64") ? Base64.decode(data, Base64.DEFAULT)
                        : java.net.URLDecoder.decode(data, "UTF-8").getBytes("UTF-8");
                saveBytes("export.csv", bytes);
            } catch (Exception e) {
                toast("مش قادر أحفظ الملف");
            }
            return;
        }
        if (url.startsWith("blob:")) {
            web.evaluateJavascript("(function(){try{var x=new XMLHttpRequest();x.open('GET','" + url
                    + "',true);x.responseType='blob';x.onload=function(){var r=new FileReader();r.onloadend=function(){"
                    + "var d=String(r.result||'');var i=d.indexOf(',');window.AndroidApp.saveBase64('export.csv',"
                    + "i>=0?d.substring(i+1):'');};r.readAsDataURL(x.response);};x.send();return 'ok';}"
                    + "catch(e){return 'err';}})()", null);
            return;
        }
        try {
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,
                    "my-finance-" + System.currentTimeMillis());
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm != null) dm.enqueue(req);
        } catch (Exception e) {
            toast("مش قادر أنزّل الملف");
        }
    }

    void saveBytes(String name, byte[] bytes) {
        try {
            File dir = new File(getExternalFilesDir(null), "exports");
            if (!dir.exists()) dir.mkdirs();
            String safe = (name == null) ? "" : new File(name).getName().replaceAll("[^A-Za-z0-9._\\-\\u0600-\\u06FF ]", "_");
            File f = new File(dir, safe.length() == 0 ? "export.csv" : safe);
            FileOutputStream out = new FileOutputStream(f);
            out.write(bytes);
            out.close();
            toast("اتحفظ الملف: " + f.getAbsolutePath());
        } catch (Exception e) {
            toast("مش قادر أحفظ الملف");
        }
    }

    void toast(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE) {
            if (fileCallback != null) {
                Uri[] out = null;
                if (res == RESULT_OK && data != null && data.getData() != null) out = new Uri[]{data.getData()};
                fileCallback.onReceiveValue(out);
                fileCallback = null;
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
