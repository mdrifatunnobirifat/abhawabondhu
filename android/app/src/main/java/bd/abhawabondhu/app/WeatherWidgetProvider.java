package bd.abhawabondhu.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class WeatherWidgetProvider extends AppWidgetProvider {

    public static final String PREFS_NAME = "abhawa_bondhu_widget";
    public static final String KEY_LAT = "lat";
    public static final String KEY_LON = "lon";
    public static final String KEY_LABEL = "label";
    public static final String KEY_IS_BN = "is_bn";
    public static final String ACTION_REFRESH = "bd.abhawabondhu.app.ACTION_WIDGET_REFRESH";

    private static final String[] BN_DIGITS = {"০","১","২","৩","৪","৫","৬","৭","৮","৯"};
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        for (int widgetId : appWidgetIds) {
            renderAndFetch(context, manager, widgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            refreshAllWidgets(context);
        }
    }

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, WeatherWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        for (int id : ids) {
            renderAndFetch(context, manager, id);
        }
    }

    private static String toBnDigits(String input) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < input.length(); i++) {
            char ch = input.charAt(i);
            if (ch >= '0' && ch <= '9') {
                sb.append(BN_DIGITS[ch - '0']);
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }

    private static String formatNum(long val, boolean isBn) {
        String s = String.valueOf(val);
        return isBn ? toBnDigits(s) : s;
    }

    private static String wmoLabel(int code, boolean isBn) {
        if (code >= 95) return isBn ? "বজ্রসহ বৃষ্টি" : "Thunderstorm";
        if (code >= 80) return isBn ? "দমকা বৃষ্টি" : "Showers";
        if (code >= 61) return isBn ? "বৃষ্টি" : "Rain";
        if (code >= 51) return isBn ? "গুঁড়ি গুঁড়ি বৃষ্টি" : "Drizzle";
        if (code == 45 || code == 48) return isBn ? "কুয়াশা" : "Fog";
        if (code == 3) return isBn ? "ঘন মেঘলা" : "Overcast";
        if (code == 1 || code == 2) return isBn ? "আংশিক মেঘলা" : "Partly cloudy";
        return isBn ? "পরিষ্কার আকাশ" : "Clear sky";
    }

    private static void attachClicks(Context context, RemoteViews views) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
                context, 0, openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPending);

        Intent refreshIntent = new Intent(context, WeatherWidgetProvider.class);
        refreshIntent.setAction(ACTION_REFRESH);
        PendingIntent refreshPending = PendingIntent.getBroadcast(
                context, 1, refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);
    }

    private static void renderAndFetch(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        double lat = Double.longBitsToDouble(
                prefs.getLong(KEY_LAT, Double.doubleToRawLongBits(23.8103))
        );
        double lon = Double.longBitsToDouble(
                prefs.getLong(KEY_LON, Double.doubleToRawLongBits(90.4125))
        );
        String label = prefs.getString(KEY_LABEL, "ঢাকা");
        boolean isBn = prefs.getBoolean(KEY_IS_BN, true);

        RemoteViews initialViews = new RemoteViews(context.getPackageName(), R.layout.weather_widget);
        initialViews.setTextViewText(R.id.widget_location, label);
        attachClicks(context, initialViews);
        manager.updateAppWidget(widgetId, initialViews);

        final Context appCtx = context.getApplicationContext();
        EXECUTOR.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String urlStr = String.format(
                        Locale.US,
                        "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,apparent_temperature,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%%2FDhaka&forecast_days=2",
                        lat, lon
                );
                URL url = new URL(urlStr);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(10000);
                conn.setRequestMethod("GET");

                BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();

                JSONObject json = new JSONObject(sb.toString());
                JSONObject current = json.getJSONObject("current");
                JSONObject daily = json.getJSONObject("daily");

                long temp = Math.round(current.getDouble("temperature_2m"));
                long feels = Math.round(current.getDouble("apparent_temperature"));
                int code = current.getInt("weather_code");

                JSONArray maxArr = daily.getJSONArray("temperature_2m_max");
                JSONArray minArr = daily.getJSONArray("temperature_2m_min");
                JSONArray rainArr = daily.getJSONArray("precipitation_sum");

                long maxT = Math.round(maxArr.getDouble(0));
                long minT = Math.round(minArr.getDouble(0));
                double rainSum = rainArr.isNull(0) ? 0.0 : rainArr.getDouble(0);
                boolean willRain = rainSum >= 0.4 || code >= 51;

                SimpleDateFormat sdf = new SimpleDateFormat("h:mm", Locale.US);
                sdf.setTimeZone(TimeZone.getTimeZone("Asia/Dhaka"));
                String timeStr = sdf.format(new Date());
                if (isBn) timeStr = toBnDigits(timeStr);

                RemoteViews views = new RemoteViews(appCtx.getPackageName(), R.layout.weather_widget);
                views.setTextViewText(R.id.widget_location, label);
                views.setTextViewText(R.id.widget_temp, formatNum(temp, isBn) + "°C");

                String verdict = willRain
                        ? (isBn ? "🌧️ বৃষ্টি হতে পারে" : "🌧️ Rain likely")
                        : (isBn ? "☀️ বৃষ্টি হবে না" : "☀️ No rain");
                views.setTextViewText(R.id.widget_verdict, verdict);
                views.setInt(
                        R.id.widget_verdict,
                        "setBackgroundResource",
                        willRain ? R.drawable.widget_verdict_rain : R.drawable.widget_verdict_dry
                );
                views.setTextColor(
                        R.id.widget_verdict,
                        Color.parseColor(willRain ? "#BAE6FD" : "#A7F3D0")
                );

                String hiLo = isBn
                        ? "সর্বোচ্চ " + formatNum(maxT, true) + "° / সর্বনিম্ন " + formatNum(minT, true) + "°"
                        : "H " + maxT + "° / L " + minT + "°";
                views.setTextViewText(R.id.widget_hilo, hiLo);

                String cond = isBn
                        ? wmoLabel(code, true) + " · অনুভূত " + formatNum(feels, true) + "°"
                        : wmoLabel(code, false) + " · Feels " + feels + "°";
                views.setTextViewText(R.id.widget_condition, cond);
                views.setTextViewText(R.id.widget_updated, isBn ? "আপডেট " + timeStr : "Updated " + timeStr);

                attachClicks(appCtx, views);
                manager.updateAppWidget(widgetId, views);
            } catch (Exception ignored) {
                RemoteViews errViews = new RemoteViews(appCtx.getPackageName(), R.layout.weather_widget);
                errViews.setTextViewText(R.id.widget_location, label);
                errViews.setTextViewText(
                        R.id.widget_updated,
                        isBn ? "অফলাইন" : "Offline"
                );
                attachClicks(appCtx, errViews);
                manager.updateAppWidget(widgetId, errViews);
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }
}
