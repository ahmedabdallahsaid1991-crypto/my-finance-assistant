package com.ahmedabdallah.myfinance;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Queue of parsed SMS suggestions that the user has not handled yet. Stored on the phone only. */
public class PendingStore {
    private static final String PREF = "sms_pending_v1";
    private static final String KEY = "items";
    private static final int MAX = 20;

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    public static List<Suggestion> list(Context c) {
        List<Suggestion> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString(KEY, "[]"));
            for (int i = 0; i < a.length(); i++) out.add(Suggestion.fromJson(a.getJSONObject(i)));
        } catch (Exception ignored) {
        }
        return out;
    }

    public static void add(Context c, Suggestion s) {
        List<Suggestion> items = list(c);
        // drop an identical suggestion (same raw text) so a re-delivered SMS does not stack up
        for (int i = items.size() - 1; i >= 0; i--) {
            if (items.get(i).raw != null && items.get(i).raw.equals(s.raw)) items.remove(i);
        }
        items.add(0, s);
        while (items.size() > MAX) items.remove(items.size() - 1);
        save(c, items);
    }

    public static void remove(Context c, String id) {
        List<Suggestion> items = list(c);
        for (int i = items.size() - 1; i >= 0; i--) {
            if (items.get(i).id.equals(id)) items.remove(i);
        }
        save(c, items);
    }

    public static Suggestion get(Context c, String id) {
        for (Suggestion s : list(c)) if (s.id.equals(id)) return s;
        return null;
    }

    private static void save(Context c, List<Suggestion> items) {
        JSONArray a = new JSONArray();
        for (Suggestion s : items) {
            try {
                a.put(s.toJson());
            } catch (Exception ignored) {
            }
        }
        prefs(c).edit().putString(KEY, a.toString()).apply();
    }
}
