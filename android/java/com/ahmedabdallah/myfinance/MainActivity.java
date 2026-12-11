package com.ahmedabdallah.myfinance;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.util.Log;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {

    static final String APP_URL = "https://ahmedabdallahsaid1991-crypto.github.io/my-finance-assistant/index.html";
    static final int REQ_SMS = 101;
    static final int REQ_NOTIF = 102;
    static final int REQ_FILE = 103;

    WebView web;
    ValueCallback<Uri[]> fileCallback;
    boolean pageReady = false;
    TextView pullHint;
    float downY = 0, downX = 0;
    boolean pulling = false;

    private final BroadcastReceiver newSuggestion = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            runOnUiThread(new Runnable() { public void run() { injectBanner(); } });
        }
    };

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " MyFinanceAndroid/1.0");
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        if (Build.VERSION.SDK_INT >= 21) s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= 21) CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new Bridge(), "AndroidSms");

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
                injectBanner();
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
        askSmsPermission();
    }

    /** Day bucket for the cache-busting parameter: fresh at least once a day without
     *  piling up one cached copy of the page per launch. */
    static String dayKey() {
        return new java.text.SimpleDateFormat("yyyyMMdd", java.util.Locale.US).format(new java.util.Date());
    }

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

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    /** Pull-to-refresh: a unique URL every time, so neither the WebView cache nor the
     *  service worker can answer with an older copy of the web app. */
    void reloadLatest() {
        if (pullHint != null) {
            pullHint.setText("جارٍ التحديث…");
            pullHint.setVisibility(View.VISIBLE);
        }
        pageReady = false;
        web.loadUrl(APP_URL + "?app=android&t=" + System.currentTimeMillis());
    }

    private boolean handleUrl(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.US);
        String host = uri.getHost() == null ? "" : uri.getHost();
        if (("http".equals(scheme) || "https".equals(scheme)) && host.contains("github.io")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
        }
        return true;
    }

    // ---------- permissions ----------

    private void askSmsPermission() {
        if (Build.VERSION.SDK_INT >= 23
                && checkSelfPermission(Manifest.permission.RECEIVE_SMS) != PackageManager.PERMISSION_GRANTED) {
            AlertDialog d = new AlertDialog.Builder(this)
                    .setTitle("قراءة رسائل البنك")
                    .setMessage("التطبيق بيقرأ رسائل البنك الواردة على تليفونك عشان يقترح لك المصروف، وإنت اللي تأكده.\n\n"
                            + "• مفيش أي ربط بحساب بنك أو كارت\n"
                            + "• مفيش أي بيانات بتطلع من التليفون غير المصروف اللي إنت تأكده\n"
                            + "• الرسائل نفسها بتفضل على التليفون")
                    .setPositiveButton("متابعة", new android.content.DialogInterface.OnClickListener() {
                        public void onClick(android.content.DialogInterface x, int w) {
                            requestPermissions(new String[]{Manifest.permission.RECEIVE_SMS}, REQ_SMS);
                        }
                    })
                    .setNegativeButton("مش دلوقتي", new android.content.DialogInterface.OnClickListener() {
                        public void onClick(android.content.DialogInterface x, int w) {
                            askNotificationPermission();
                        }
                    })
                    .setCancelable(false)
                    .create();
            d.show();
        } else {
            askNotificationPermission();
        }
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_SMS) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (!ok) {
                Toast.makeText(this, "من غير إذن الرسائل التطبيق مش هيقدر يقرأ رسائل البنك. تقدر تفعّله من إعدادات التطبيق.",
                        Toast.LENGTH_LONG).show();
            }
            askNotificationPermission();
        }
    }

    // ---------- banner inside the web app ----------

    void injectBanner() {
        if (web == null || !pageReady) return;
        web.evaluateJavascript(INJECT_JS, null);
    }

    void toast(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    String prefillJs(Suggestion s) {
        String title = JSONObject.quote(s.merchant);
        String amount = JSONObject.quote(String.format(Locale.US, "%.2f", s.amount));
        String date = JSONObject.quote(s.date);
        String note = JSONObject.quote(s.note);
        String cat = JSONObject.quote(guessCategory(s.merchant));
        return "(function(){try{"
                + "if(typeof newTx!=='function'){return 'noscreen';}"
                + "newTx();"
                + "function setv(id,v){var e=document.getElementById(id);if(!e)return;e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}"
                + "setv('txType','expense');"
                + "var sel=document.getElementById('txWallet');"
                + "if(sel&&sel.options.length){var pick=null;for(var i=0;i<sel.options.length;i++){var t=sel.options[i].textContent||'';"
                + "if(/EGP|جنيه/.test(t)){pick=sel.options[i].value;break;}}if(!pick){pick=sel.options[0].value;}"
                + "sel.value=pick;sel.dispatchEvent(new Event('change',{bubbles:true}));}"
                + "setv('txTitle'," + title + ");"
                + "setv('txAmount'," + amount + ");"
                + "setv('txDate'," + date + ");"
                + "setv('txNote'," + note + ");"
                + "var c=document.getElementById('txCategory');if(c){for(var j=0;j<c.options.length;j++){if(c.options[j].value===" + cat + "){c.value=" + cat + ";break;}}}"
                + "var a=document.getElementById('txAmount');if(a){try{a.focus();}catch(e){}}"
                + "return 'ok';}catch(e){return 'err:'+e.message;}})()";
    }

    static String guessCategory(String merchant) {
        String m = merchant == null ? "" : merchant.toUpperCase(Locale.US);
        if (m.matches(".*(MOBIL|TOTAL|CHILLOUT|WATANIYA|PETRO|TAAMEN|TAMEEN|GAS|FUEL|بنزين).*")) return "بنزين";
        if (m.matches(".*(PHARM|SEIF|ROSHDY|19011|صيدلية|دواء).*")) return "صحة";
        if (m.matches(".*(VODAFONE|ETISALAT|ORANGE|WE |TELECOM|انترنت|نت).*")) return "فواتير";
        if (m.matches(".*(CARREFOUR|SPINNEYS|METRO|KAZYON|GOURMET|SECO|MARKET|سوبر|ماركت).*")) return "تسوق";
        if (m.matches(".*(CAFE|COFFEE|STARBUCKS|KFC|MCDONALD|PIZZA|RESTAURANT|BAKERY|مطعم|كافيه).*")) return "طعام";
        if (m.matches(".*(UBER|CAREEM|TAXI|METRO|TRAIN|بترو|مواصلات).*")) return "مواصلات";
        return "أخرى";
    }

    // ---------- bridge from the page ----------

    class Bridge {
        @JavascriptInterface
        public String pending() {
            List<Suggestion> items = PendingStore.list(MainActivity.this);
            JSONArray a = new JSONArray();
            for (Suggestion s : items) {
                try {
                    a.put(s.toJson());
                } catch (Exception ignored) {
                }
            }
            return a.toString();
        }

        @JavascriptInterface
        public void confirm(String id) {
            confirmSuggestion(id);
        }

        @JavascriptInterface
        public void dismiss(String id) {
            PendingStore.remove(MainActivity.this, id);
            runOnUiThread(new Runnable() { public void run() { injectBanner(); } });
        }

        @JavascriptInterface
        public void toast(String msg) {
            MainActivity.this.toast(msg);
        }

        @JavascriptInterface
        public void saveBase64(final String name, final String b64) {
            runOnUiThread(new Runnable() {
                public void run() { saveFile(name, b64); }
            });
        }
    }

    void confirmSuggestion(String id) {
        final String theId = id;
        runOnUiThread(new Runnable() {
            public void run() {
                final Suggestion s = PendingStore.get(MainActivity.this, theId);
                if (s == null) {
                    injectBanner();
                    return;
                }
                web.evaluateJavascript(prefillJs(s), new ValueCallback<String>() {
                    public void onReceiveValue(String result) {
                        String r = result == null ? "" : result;
                        if (r.contains("ok")) {
                            PendingStore.remove(MainActivity.this, theId);
                            toast("اتفتحت الحركة في التطبيق - راجع المبلغ واضغط حفظ الحركة");
                        } else if (r.contains("noscreen")) {
                            toast("سجّل الدخول في التطبيق الأول، وبعدها اضغط تسجيل في التطبيق");
                        } else {
                            toast("مش قادر أفتح شاشة الحركة دلوقتي: " + r);
                        }
                        injectBanner();
                    }
                });
            }
        });
    }

    // ---------- downloads / file picker ----------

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
            String name = "export.csv";
            web.evaluateJavascript("(function(){try{var x=new XMLHttpRequest();x.open('GET','" + url
                    + "',true);x.responseType='blob';x.onload=function(){var r=new FileReader();r.onloadend=function(){"
                    + "var d=String(r.result||'');var i=d.indexOf(',');window.AndroidSms.saveBase64('" + name
                    + "',i>=0?d.substring(i+1):'');};r.readAsDataURL(x.response);};x.send();return 'ok';}catch(e){return 'err';}})()", null);
            return;
        }
        try {
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "my-finance-" + System.currentTimeMillis());
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm != null) dm.enqueue(req);
        } catch (Exception e) {
            toast("مش قادر أنزّل الملف");
        }
    }

    void saveFile(String name, String b64) {
        try {
            saveBytes(name, Base64.decode(b64, Base64.DEFAULT));
        } catch (Exception e) {
            toast("مش قادر أحفظ الملف");
        }
    }

    void saveBytes(String name, byte[] bytes) {
        try {
            File dir = new File(getExternalFilesDir(null), "exports");
            if (!dir.exists()) dir.mkdirs();
            File f = new File(dir, name == null || name.length() == 0 ? "export.csv" : name);
            FileOutputStream out = new FileOutputStream(f);
            out.write(bytes);
            out.close();
            toast("اتحفظ الملف: " + f.getAbsolutePath());
        } catch (Exception e) {
            toast("مش قادر أحفظ الملف");
        }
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

    // ---------- lifecycle ----------

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        injectBanner();
    }

    @Override
    protected void onResume() {
        super.onResume();
        try {
            registerReceiver(newSuggestion, new IntentFilter(SmsReceiver.ACTION_NEW));
        } catch (Exception ignored) {
        }
        injectBanner();
    }

    @Override
    protected void onPause() {
        try {
            unregisterReceiver(newSuggestion);
        } catch (Exception ignored) {
        }
        super.onPause();
    }

    static final String INJECT_JS =
            "(function(){"
            + "if(window.__mfaSmsReady){try{window.__mfaSmsRender();}catch(e){}return 'ok';}"
            + "window.__mfaSmsReady=1;"
            + "function esc(t){return String(t==null?'':t).replace(/[&<>\"']/g,function(c){"
            + "return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c];});}"
            + "window.__mfaSmsRender=function(){"
            + "var host=document.getElementById('__mfaSmsHost');"
            + "if(!host){host=document.createElement('div');host.id='__mfaSmsHost';"
            + "host.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:2147483000;pointer-events:none';"
            + "document.body.appendChild(host);}"
            + "var list=[];try{list=JSON.parse((window.AndroidSms&&window.AndroidSms.pending())||'[]');}catch(e){list=[];}"
            + "if(!list.length){host.innerHTML='';return;}"
            + "var s=list[0];var more=list.length>1?(' +'+(list.length-1)+' كمان'):'';"
            + "host.innerHTML='<div style=\"pointer-events:auto;margin:0 10px calc(var(--barh,70px) + 150px);background:var(--panel,#fff);color:var(--text,#172235);"
            + "border:1px solid var(--line,#dce4ef);border-radius:16px;padding:12px 14px;box-shadow:0 12px 30px rgba(0,0,0,.35);"
            + "font-family:Tahoma,Arial,sans-serif;direction:rtl\">'"
            + "+'<div style=\"font-size:12px;color:var(--muted,#66758b)\">🔔 مصروف مقترح من رسالة البنك'+esc(more)+'</div>'"
            + "+'<div style=\"display:flex;align-items:baseline;gap:10px;margin-top:6px\"><b style=\"font-size:16px\">'+esc(s.title)+'</b>"
            + "<span style=\"font-weight:800;font-size:17px\">'+esc(s.amountText)+'</span></div>'"
            + "+'<div style=\"font-size:11px;color:var(--muted,#66758b);margin-top:4px\">'+esc(s.sub||'')+'</div>'"
            + "+'<div style=\"display:flex;gap:8px;margin-top:11px\">'"
            + "+'<button id=\"__mfaSmsGo\" style=\"flex:1;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:14px;"
            + "color:#061426;background:linear-gradient(135deg,#4d8dff,#42d3c5)\">تسجيل في التطبيق</button>'"
            + "+'<button id=\"__mfaSmsNo\" style=\"border:1px solid var(--line,#dce4ef);background:transparent;color:var(--muted,#66758b);"
            + "border-radius:12px;padding:12px 14px;font-size:13px\">تجاهل</button>'"
            + "+'</div></div>';"
            + "var g=document.getElementById('__mfaSmsGo');if(g){g.onclick=function(){window.AndroidSms.confirm(s.id);};}"
            + "var n=document.getElementById('__mfaSmsNo');if(n){n.onclick=function(){window.AndroidSms.dismiss(s.id);};}"
            + "};"
            + "window.__mfaSmsRender();"
            + "setInterval(function(){if(!document.getElementById('__mfaSmsHost')&&document.body){window.__mfaSmsRender();}},3000);"
            + "return 'ok';})()";
}
