package com.ahmedabdallah.myfinance;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns an incoming SMS into a suggested expense, or null when the message is not a debit.
 * Everything happens on the phone; nothing is sent anywhere.
 */
public class SmsParser {

    // strong debit words: a message containing one of these is a deduction even if a
    // credit-ish word also appears ("Purchase ... available balance")
    private static final String[] STRONG_DEBIT = {
            "debit", "debited", "purchase", "withdrawn", "withdrawal", "deducted", "charged",
            "cash advance", "atm", "pos ", "خصم", "سحب", "مشتريات", "مدين", "اقتطع", "مسحوب"
    };
    private static final String[] WEAK_DEBIT = {
            "payment", "paid", "spent", "دفع", "سدد", "سداد", "شراء", "دفعت", "فاتورة"
    };
    private static final String[] CREDIT = {
            "credit", "credited", "deposit", "deposited", "refund", "reversal", "received",
            "incoming", "salary", "ايداع", "إيداع", "استرداد", "وارد", "قبض", "راتب", "دخل"
    };

    private static final String NUM = "\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?";

    private static final Pattern P_CUR_FIRST = Pattern.compile(
            "(?i)(EGP|LE|E£|ج\\.م|جنيه|جم|USD|EUR|GBP|SAR|AED)\\s*:?\\s*(" + NUM + ")");
    private static final Pattern P_CUR_LAST = Pattern.compile(
            "(?i)(" + NUM + ")\\s*(EGP|LE|E£|ج\\.م|جنيه|جم|USD|EUR|GBP|SAR|AED)");

    private static final Pattern P_AT = Pattern.compile(
            "(?i)\\bat\\s+([A-Za-z0-9][A-Za-z0-9 &'\\-\\.\\*\\/]{1,40}?)"
                    + "(?=\\s+(?:on|with|using|card|from|date|ref|trx|txn)\\b|\\s+(?:بتاريخ|في|يوم|على|الساعة)"
                    + "|\\s*[,\\.\\n;،]|$)");
    private static final Pattern P_LADY = Pattern.compile(
            "لدى\\s+([^,،\\.\\n;]{2,40})");
    private static final Pattern P_FROM = Pattern.compile(
            "(?i)\\bfrom\\s+([A-Za-z0-9][A-Za-z0-9 &'\\-\\.]{1,40}?)"
                    + "(?=\\s+(?:on|with|card|at|date|ref)\\b|\\s*[,\\.\\n;]|$)");
    private static final Pattern P_MERCHANT = Pattern.compile(
            "(?i)(?:merchant|store|التاجر)\\s*[:\\-]?\\s*([^,\\.\\n;]{2,40})");

    private static final Pattern P_CARD = Pattern.compile(
            "(?i)(?:card|بطاق(?:ة|تك))[^0-9]{0,20}?[*xX]*\\s*(\\d{4})\\b");
    private static final Pattern P_CARD_STARS = Pattern.compile("\\*{2,}\\s*(\\d{4})\\b");
    private static final Pattern P_CARD_NUM = Pattern.compile(
            "(?i)(?:card|بطاق(?:ة|تك))[^0-9]{0,14}(\\d{4,6})\\s*$");

    private static final Pattern P_DATE_SLASH = Pattern.compile("\\b(\\d{1,2})[/\\-](\\d{1,2})[/\\-](\\d{2,4})\\b");
    private static final Pattern P_BALANCE = Pattern.compile(
            "(?i)(?:available\\s+balance|balance|الرصيد|المتاح)[^0-9]{0,16}(" + NUM + ")");

    public static Suggestion parse(String body, String sender, long ts) {
        if (body == null) return null;
        String text = normalize(body);
        if (text.length() < 6) return null;
        String low = text.toLowerCase(Locale.US);

        boolean strong = containsAny(low, STRONG_DEBIT);
        boolean weak = containsAny(low, WEAK_DEBIT);
        boolean credit = containsAny(low, CREDIT);
        if (!strong && !weak) return null;          // not about money moving out
        if (credit && !strong) return null;         // "salary credited", "refund received"

        Double amount = pickAmount(text);
        if (amount == null || amount <= 0) return null;
        if (amount > 5000000) return null;

        Suggestion s = new Suggestion();
        s.id = UUID.randomUUID().toString();
        s.amount = round2(amount);
        s.currency = pickCurrency(text, s.amount);
        s.sender = sender == null ? "" : sender.trim();
        s.ts = ts;
        s.raw = text;
        s.merchant = pickMerchant(text);
        if (s.merchant.length() == 0) s.merchant = "مصروف من رسالة البنك";
        s.card = pickCard(text);
        s.date = pickDate(text, ts);
        s.note = buildNote(text, s);
        return s;
    }

    private static String normalize(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch >= '\u0660' && ch <= '\u0669') sb.append((char) ('0' + (ch - '\u0660')));       // Arabic-Indic digits
            else if (ch >= '\u06F0' && ch <= '\u06F9') sb.append((char) ('0' + (ch - '\u06F0')));  // Persian digits
            else if (ch == '\u066B') sb.append('.');
            else if (ch == '\u066C' || ch == '\u060C') sb.append(',');
            else if (ch == '\u00A0' || ch == '\n' || ch == '\r' || ch == '\t') sb.append(' ');
            else sb.append(ch);
        }
        return sb.toString().replaceAll("\\s{2,}", " ").trim();
    }

    private static boolean containsAny(String low, String[] words) {
        for (String w : words) if (low.contains(w)) return true;
        return false;
    }

    /** Amount nearest the debit wording, skipping the "available balance" figure. */
    private static Double pickAmount(String text) {
        List<double[]> cands = new ArrayList<>(); // {index, value}
        List<Double> vals = new ArrayList<>();
        collect(P_CUR_FIRST, text, 2, cands, vals);
        collect(P_CUR_LAST, text, 1, cands, vals);
        if (cands.isEmpty()) return null;
        // prefer a figure that is not introduced by balance wording
        for (int i = 0; i < cands.size(); i++) {
            int idx = (int) cands.get(i)[0];
            int from = Math.max(0, idx - 30);
            String before = text.substring(from, idx).toLowerCase(Locale.US);
            boolean looksBalance = before.contains("balance") || before.contains("رصيد") || before.contains("متاح");
            if (!looksBalance) return cands.get(i)[1];
        }
        return cands.get(0)[1];
    }

    private static void collect(Pattern p, String text, int group, List<double[]> cands, List<Double> vals) {
        Matcher m = p.matcher(text);
        while (m.find()) {
            try {
                double v = Double.parseDouble(m.group(group).replace(",", ""));
                cands.add(new double[]{m.start(group), v});
            } catch (Exception ignored) {
            }
        }
    }

    private static String pickCurrency(String text, double amount) {
        String low = text.toLowerCase(Locale.US);
        if (low.contains("usd") || text.contains("$")) return "USD";
        if (low.contains("eur") || text.contains("€")) return "EUR";
        if (low.contains("gbp") || text.contains("£")) return "GBP";
        if (low.contains("sar")) return "SAR";
        if (low.contains("aed")) return "AED";
        return "EGP";
    }

    private static String pickMerchant(String text) {
        String m = first(P_MERCHANT, text, 1);
        if (m == null) m = first(P_AT, text, 1);
        if (m == null) m = first(P_LADY, text, 1);
        if (m == null) m = first(P_FROM, text, 1);
        if (m == null) return "";
        m = m.replaceAll("\\s+", " ").trim();
        m = m.replaceAll("(?i)\\s+(on|with|card|using)$", "").trim();
        m = m.replaceAll("\\s+(بتاريخ|في|يوم|الساعة)\\s*\\d.*$", "").trim();
        m = m.replaceAll("[,;:]+$", "").trim();
        if (m.length() > 40) m = m.substring(0, 40).trim();
        if (m.length() < 2) return "";
        return m.toUpperCase(Locale.US).equals(m) ? m : m;
    }

    private static String first(Pattern p, String text, int group) {
        Matcher m = p.matcher(text);
        if (m.find()) return m.group(group);
        return null;
    }

    private static String pickCard(String text) {
        String c = first(P_CARD, text, 1);
        if (c == null) c = first(P_CARD_STARS, text, 1);
        if (c == null) c = first(P_CARD_NUM, text, 1);
        if (c == null) return "";
        if (c.length() > 4) c = c.substring(c.length() - 4);
        return c;
    }

    private static String pickDate(String text, long ts) {
        Matcher m = P_DATE_SLASH.matcher(text);
        while (m.find()) {
            int d = Integer.parseInt(m.group(1));
            int mo = Integer.parseInt(m.group(2));
            int y = Integer.parseInt(m.group(3));
            if (y < 100) y += 2000;
            if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && y >= 2000 && y <= 2100) {
                return String.format(Locale.US, "%04d-%02d-%02d", y, mo, d);
            }
        }
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(ts));
    }

    private static String buildNote(String text, Suggestion s) {
        StringBuilder sb = new StringBuilder();
        sb.append("من رسالة ").append(s.sender.length() > 0 ? s.sender : "البنك");
        Matcher b = P_BALANCE.matcher(text);
        if (b.find()) sb.append(" · الرصيد ").append(b.group(1));
        String raw = text.length() > 160 ? text.substring(0, 160) + "…" : text;
        sb.append("\n").append(raw);
        return sb.toString();
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
