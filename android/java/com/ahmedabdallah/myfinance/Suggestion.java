package com.ahmedabdallah.myfinance;

import org.json.JSONException;
import org.json.JSONObject;

/** One expense suggested from an incoming bank SMS. */
public class Suggestion {
    public String id = "";
    public double amount = 0;
    public String currency = "EGP";
    public String merchant = "";
    public String date = "";
    public String card = "";
    public String note = "";
    public String sender = "";
    public long ts = 0;
    public String raw = "";

    public String amountText() {
        String sym;
        if ("EGP".equals(currency)) sym = "ج.م";
        else if ("USD".equals(currency)) sym = "$";
        else if ("EUR".equals(currency)) sym = "€";
        else if ("GBP".equals(currency)) sym = "£";
        else if ("SAR".equals(currency)) sym = "ر.س";
        else if ("AED".equals(currency)) sym = "د.إ";
        else sym = currency;
        return String.format(java.util.Locale.US, "%,.2f", amount) + " " + sym;
    }

    public String subtitle() {
        StringBuilder sb = new StringBuilder();
        if (card != null && card.length() > 0) sb.append("بطاقة •").append(card);
        if (date != null && date.length() > 0) {
            if (sb.length() > 0) sb.append(" · ");
            sb.append(date);
        }
        if (sender != null && sender.length() > 0) {
            if (sb.length() > 0) sb.append(" · ");
            sb.append(sender);
        }
        return sb.toString();
    }

    public JSONObject toJson() throws JSONException {
        JSONObject o = new JSONObject();
        o.put("id", id);
        o.put("amount", amount);
        o.put("currency", currency);
        o.put("title", merchant);
        o.put("date", date);
        o.put("card", card);
        o.put("note", note);
        o.put("sender", sender);
        o.put("ts", ts);
        o.put("raw", raw);
        o.put("amountText", amountText());
        o.put("sub", subtitle());
        return o;
    }

    public static Suggestion fromJson(JSONObject o) {
        Suggestion s = new Suggestion();
        s.id = o.optString("id", "");
        s.amount = o.optDouble("amount", 0);
        s.currency = o.optString("currency", "EGP");
        s.merchant = o.optString("title", "");
        s.date = o.optString("date", "");
        s.card = o.optString("card", "");
        s.note = o.optString("note", "");
        s.sender = o.optString("sender", "");
        s.ts = o.optLong("ts", 0);
        s.raw = o.optString("raw", "");
        return s;
    }
}
