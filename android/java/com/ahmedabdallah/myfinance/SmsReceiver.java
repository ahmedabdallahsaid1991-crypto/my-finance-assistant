package com.ahmedabdallah.myfinance;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import java.util.ArrayList;
import java.util.List;

/** Listens for incoming SMS, keeps the ones that look like a deduction, and shows a suggestion. */
public class SmsReceiver extends BroadcastReceiver {

    public static final String ACTION_NEW = "com.ahmedabdallah.myfinance.NEW_SUGGESTION";
    public static final String CHANNEL = "sms_suggestions";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null) return;
        List<String[]> msgs = new ArrayList<>();
        try {
            Object[] parts = (Object[]) intent.getExtras().get("pdus");
            if (parts == null) return;
            for (Object p : parts) {
                String fmt = intent.getStringExtra("format");
                android.telephony.SmsMessage m = fmt == null
                        ? android.telephony.SmsMessage.createFromPdu((byte[]) p)
                        : android.telephony.SmsMessage.createFromPdu((byte[]) p, fmt);
                if (m == null) continue;
                String addr = m.getOriginatingAddress() == null ? "" : m.getOriginatingAddress();
                String body = m.getMessageBody() == null ? "" : m.getMessageBody();
                boolean merged = false;
                for (String[] row : msgs) {
                    if (row[0].equals(addr)) {
                        row[1] = row[1] + body;
                        merged = true;
                        break;
                    }
                }
                if (!merged) msgs.add(new String[]{addr, body});
            }
        } catch (Throwable t) {
            return;
        }

        boolean added = false;
        for (String[] row : msgs) {
            Suggestion s = SmsParser.parse(row[1], row[0], System.currentTimeMillis());
            if (s == null) continue;
            PendingStore.add(ctx, s);
            notifySuggestion(ctx, s);
            added = true;
        }
        if (added) {
            Intent update = new Intent(ACTION_NEW);
            update.setPackage(ctx.getPackageName());
            ctx.sendBroadcast(update);
        }
    }

    private void notifySuggestion(Context ctx, Suggestion s) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "اقتراحات المصاريف من رسائل البنك",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("لما رسالة بنك فيها خصم توصل، التطبيق يقترح تسجيلها كمصروف");
                nm.createNotificationChannel(ch);
            }
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, flags);

            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(ctx, CHANNEL);
            else b = new Notification.Builder(ctx);
            b.setSmallIcon(android.R.drawable.stat_notify_chat)
                    .setContentTitle("مصروف مقترح: " + s.amountText())
                    .setContentText(s.merchant)
                    .setStyle(new Notification.BigTextStyle().bigText(s.merchant + "\n" + s.subtitle()))
                    .setAutoCancel(true)
                    .setContentIntent(pi);
            b.setColor(0xFF4D8DFF);
            nm.notify((int) (System.currentTimeMillis() % 100000), b.build());
        } catch (Throwable ignored) {
        }
    }
}
