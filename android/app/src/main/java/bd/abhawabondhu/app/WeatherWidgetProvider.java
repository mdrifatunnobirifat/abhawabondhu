package bd.abhawabondhu.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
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
    public static final String KEY_CACHED_JSON = "cached_snapshot_v2";
    public static final String ACTION_REFRESH = "bd.abhawabondhu.app.ACTION_WIDGET_REFRESH";

    private static final String[] BN_DIGITS = {"০","১","২","৩","৪","৫","৬","৭","৮","৯"};
    private static final String[] MODELS = {"ecmwf_ifs025", "icon_seamless", "gfs_seamless"};
    private static final double[] WEIGHTS = {0.45, 0.30, 0.25};
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    private enum WidgetMode { HERO, COMPACT, BANNER }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        final PendingResult pending = goAsync();
        final Context appCtx = context.getApplicationContext();
        EXECUTOR.execute(() -> {
            try {
                for (int id : appWidgetIds) {
                    fetchAndRender(appCtx, manager, id);
                }
            } finally {
                pending.finish();
            }
        });
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context,
            AppWidgetManager manager,
            int appWidgetId,
            Bundle newOptions
    ) {
        super.onAppWidgetOptionsChanged(context, manager, appWidgetId, newOptions);
        final Context appCtx = context.getApplicationContext();
        // Immediately re-render cached data in the newly resized layout (4x1 / 2x2 / 4x2)!
        renderCached(appCtx, manager, appWidgetId, newOptions);
        final PendingResult pending = goAsync();
        EXECUTOR.execute(() -> {
            try {
                fetchAndRender(appCtx, manager, appWidgetId);
            } finally {
                pending.finish();
            }
        });
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            final Context appCtx = context.getApplicationContext();
            final AppWidgetManager manager = AppWidgetManager.getInstance(appCtx);
            final int singleId = intent.getIntExtra(
                    AppWidgetManager.EXTRA_APPWIDGET_ID,
                    AppWidgetManager.INVALID_APPWIDGET_ID
            );
            final int[] targetIds = singleId != AppWidgetManager.INVALID_APPWIDGET_ID
                    ? new int[]{singleId}
                    : manager.getAppWidgetIds(new ComponentName(appCtx, WeatherWidgetProvider.class));

            SharedPreferences prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean isBn = prefs.getBoolean(KEY_IS_BN, true);
            for (int id : targetIds) {
                Bundle opts = manager.getAppWidgetOptions(id);
                WidgetMode mode = detectMode(opts);
                int layoutId = mode == WidgetMode.BANNER
                        ? R.layout.weather_widget_banner
                        : mode == WidgetMode.COMPACT
                        ? R.layout.weather_widget_compact
                        : R.layout.weather_widget;
                RemoteViews busy = new RemoteViews(appCtx.getPackageName(), layoutId);
                busy.setTextViewText(R.id.widget_updated, isBn ? "↻ আপডেট হচ্ছে..." : "↻ Updating...");
                if (mode != WidgetMode.BANNER) {
                    busy.setTextViewText(R.id.widget_refresh, "…");
                }
                attachClicks(appCtx, busy, id);
                manager.partiallyUpdateAppWidget(id, busy);
            }

            final PendingResult pending = goAsync();
            EXECUTOR.execute(() -> {
                try {
                    for (int id : targetIds) {
                        fetchAndRender(appCtx, manager, id);
                    }
                } finally {
                    pending.finish();
                }
            });
        }
    }

    public static void refreshAllWidgets(Context context) {
        final Context appCtx = context.getApplicationContext();
        final AppWidgetManager manager = AppWidgetManager.getInstance(appCtx);
        final int[] ids = manager.getAppWidgetIds(
                new ComponentName(appCtx, WeatherWidgetProvider.class)
        );
        if (ids.length == 0) return;
        EXECUTOR.execute(() -> {
            for (int id : ids) {
                fetchAndRender(appCtx, manager, id);
            }
        });
    }

    private static WidgetMode detectMode(Bundle options) {
        if (options == null) return WidgetMode.HERO;
        int minW = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 300);
        int minH = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 160);
        if (minH < 105 && minW >= 200) return WidgetMode.BANNER; // 4x1 minimal banner
        if (minW < 210) return WidgetMode.COMPACT;               // 2x2 compact square
        return WidgetMode.HERO;                                  // 4x2 / 4x3+ hero standard
    }

    private static String toBnDigits(String input) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < input.length(); i++) {
            char ch = input.charAt(i);
            sb.append(ch >= '0' && ch <= '9' ? BN_DIGITS[ch - '0'] : ch);
        }
        return sb.toString();
    }

    private static String num(long val, boolean isBn) {
        return isBn ? toBnDigits(String.valueOf(val)) : String.valueOf(val);
    }

    private static int iconFor(int code, boolean isDay) {
        if (code >= 95) return R.drawable.ic_wx_thunder;
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return R.drawable.ic_wx_rain;
        if (code == 45 || code == 48) return R.drawable.ic_wx_fog;
        if (code == 3) return isDay ? R.drawable.ic_wx_cloud_sun : R.drawable.ic_wx_overcast;
        if (code == 1 || code == 2) return isDay ? R.drawable.ic_wx_cloud_sun : R.drawable.ic_wx_night;
        return isDay ? R.drawable.ic_wx_sun : R.drawable.ic_wx_night;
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

    private static void attachClicks(Context context, RemoteViews views, int widgetId) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
                context,
                100 + widgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPending);

        Intent refreshIntent = new Intent(context, WeatherWidgetProvider.class);
        refreshIntent.setAction(ACTION_REFRESH);
        refreshIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        PendingIntent refreshPending = PendingIntent.getBroadcast(
                context,
                200 + widgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);
    }

    private static String httpGet(String urlStr) throws Exception {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(10000);
            conn.setRequestMethod("GET");
            BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
            reader.close();
            return sb.toString();
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static Double weightedMeanAt(JSONObject container, String baseKey, int idx) {
        double sum = 0, totalW = 0;
        for (int i = 0; i < MODELS.length; i++) {
            String key = baseKey + "_" + MODELS[i];
            if (!container.has(key)) continue;
            JSONArray arr = container.optJSONArray(key);
            if (arr != null && idx < arr.length() && !arr.isNull(idx)) {
                sum += arr.optDouble(idx) * WEIGHTS[i];
                totalW += WEIGHTS[i];
            }
        }
        return totalW > 0 ? sum / totalW : null;
    }

    private static double[] spreadAndVotesAt(JSONObject container, String baseKey, int idx) {
        List<Double> vals = new ArrayList<>();
        int votes = 0;
        for (String m : MODELS) {
            String key = baseKey + "_" + m;
            if (!container.has(key)) continue;
            JSONArray arr = container.optJSONArray(key);
            if (arr != null && idx < arr.length() && !arr.isNull(idx)) {
                double v = arr.optDouble(idx);
                vals.add(v);
                if (v >= 0.2) votes++;
            }
        }
        if (vals.isEmpty()) return new double[]{0, 0, 0};
        double spread = Collections.max(vals) - Collections.min(vals);
        return new double[]{spread, votes, vals.size()};
    }

    private static Double medianAt(JSONObject container, String baseKey, int idx) {
        List<Double> vals = new ArrayList<>();
        for (String m : MODELS) {
            String key = baseKey + "_" + m;
            if (!container.has(key)) continue;
            JSONArray arr = container.optJSONArray(key);
            if (arr != null && idx < arr.length() && !arr.isNull(idx)) {
                vals.add(arr.optDouble(idx));
            }
        }
        if (vals.isEmpty()) return null;
        Collections.sort(vals);
        int mid = vals.size() / 2;
        return vals.size() % 2 == 1 ? vals.get(mid) : (vals.get(mid - 1) + vals.get(mid)) / 2.0;
    }

    private static int findCurrentHourIndex(JSONArray times) {
        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd'T'HH", Locale.US);
        fmt.setTimeZone(TimeZone.getTimeZone("Asia/Dhaka"));
        String prefix = fmt.format(new Date());
        for (int i = 0; i < times.length(); i++) {
            if (times.optString(i).startsWith(prefix)) return i;
        }
        return 0;
    }

    private static int computeAgreement(JSONObject hourly, int idx) {
        double[] tStats = spreadAndVotesAt(hourly, "temperature_2m", idx);
        double[] pStats = spreadAndVotesAt(hourly, "precipitation", idx);
        int nRain = (int) pStats[2];
        int votes = (int) pStats[1];
        double tempPenalty = Math.min(40.0, tStats[0] * 12.0);
        boolean split = nRain >= 2 && votes > 0 && votes < nRain;
        double rainPenalty = (split ? 30.0 : 0.0) + Math.min(20.0, pStats[0] * 5.0);
        return (int) Math.round(Math.max(0.0, Math.min(100.0, 100.0 - tempPenalty - rainPenalty)));
    }

    private static void renderCached(
            Context appCtx,
            AppWidgetManager manager,
            int widgetId,
            Bundle opts
    ) {
        SharedPreferences prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_CACHED_JSON, null);
        if (raw == null) return;
        try {
            JSONObject snap = new JSONObject(raw);
            renderSnapshot(appCtx, manager, widgetId, opts, snap);
        } catch (Exception ignored) { }
    }

    private static void renderSnapshot(
            Context appCtx,
            AppWidgetManager manager,
            int widgetId,
            Bundle opts,
            JSONObject snap
    ) {
        WidgetMode mode = detectMode(opts);
        boolean isBn = snap.optBoolean("isBn", true);
        String label = snap.optString("label", "ঢাকা");
        long temp = snap.optLong("temp", 0);
        long feels = snap.optLong("feels", temp);
        long hum = snap.optLong("hum", 0);
        long wind = snap.optLong("wind", 0);
        long aqi = snap.optLong("aqi", -1);
        int code = snap.optInt("code", 0);
        boolean isDay = snap.optBoolean("isDay", true);
        boolean willRain = snap.optBoolean("willRain", false);
        int agreement = snap.optInt("agreement", 80);
        String clock = snap.optString("clock", "");
        long todayMax = snap.optLong("d0max", temp);
        long todayMin = snap.optLong("d0min", temp);

        int bgRes = willRain ? R.drawable.widget_bg_rain : R.drawable.widget_bg_sky;
        int primaryColor = Color.parseColor(willRain ? "#FFFFFF" : "#0F2548");
        int mutedColor = Color.parseColor(willRain ? "#E2E8F0" : "#475569");
        String verdictText = willRain
                ? (isBn ? "🌧 বৃষ্টি হতে পারে" : "🌧 Rain likely")
                : (isBn ? "☀ বৃষ্টি হবে না" : "☀ No rain");
        int verdictBg = willRain ? R.drawable.widget_verdict_rain : R.drawable.widget_verdict_dry;

        RemoteViews views;
        if (mode == WidgetMode.BANNER) {
            views = new RemoteViews(appCtx.getPackageName(), R.layout.weather_widget_banner);
            views.setInt(R.id.widget_root, "setBackgroundResource", bgRes);
            views.setTextViewText(R.id.widget_location, "📍 " + label);
            views.setTextColor(R.id.widget_location, primaryColor);
            views.setImageViewResource(R.id.widget_icon, iconFor(code, isDay));
            views.setTextViewText(R.id.widget_temp, num(temp, isBn) + "°C");
            views.setTextColor(R.id.widget_temp, primaryColor);
            views.setTextViewText(R.id.widget_verdict, verdictText);
            views.setInt(
                    R.id.widget_verdict_box,
                    "setBackgroundResource",
                    willRain ? R.drawable.widget_verdict_banner_rain : R.drawable.widget_verdict_banner_dry
            );
            views.setTextViewText(
                    R.id.widget_condition,
                    willRain
                            ? (isBn ? "ছাতা সাথে রাখুন" : "Carry an umbrella")
                            : (isBn ? "আজ কোনো বৃষ্টির সম্ভাবনা নেই" : "No rain expected today")
            );
            views.setTextViewText(R.id.widget_refresh, isBn ? "আজ ↻" : "Today ↻");
            views.setTextColor(R.id.widget_refresh, primaryColor);
            views.setTextViewText(
                    R.id.widget_updated,
                    num(todayMax, isBn) + "°/" + num(todayMin, isBn) + "° · 💧" + num(hum, isBn) + "%"
            );
            views.setTextColor(R.id.widget_updated, primaryColor);
        } else if (mode == WidgetMode.COMPACT) {
            views = new RemoteViews(appCtx.getPackageName(), R.layout.weather_widget_compact);
            views.setInt(R.id.widget_root, "setBackgroundResource", bgRes);
            views.setTextViewText(R.id.widget_location, "📍 " + label);
            views.setTextColor(R.id.widget_location, primaryColor);
            views.setTextViewText(R.id.widget_refresh, "↻");
            views.setTextColor(R.id.widget_refresh, primaryColor);
            views.setImageViewResource(R.id.widget_icon, iconFor(code, isDay));
            views.setTextViewText(R.id.widget_temp, num(temp, isBn) + "°C");
            views.setTextColor(R.id.widget_temp, primaryColor);
            views.setTextViewText(R.id.widget_condition, wmoLabel(code, isBn));
            views.setTextColor(R.id.widget_condition, mutedColor);
            views.setTextViewText(R.id.widget_verdict, verdictText);
            views.setInt(R.id.widget_verdict, "setBackgroundResource", verdictBg);
            views.setTextViewText(
                    R.id.widget_updated,
                    isBn
                            ? "💧 " + num(hum, true) + "% · অনুভূত " + num(feels, true) + "°C"
                            : "💧 " + hum + "% · Feels " + feels + "°C"
            );
            views.setTextColor(R.id.widget_updated, primaryColor);
        } else {
            views = new RemoteViews(appCtx.getPackageName(), R.layout.weather_widget);
            views.setInt(R.id.widget_root, "setBackgroundResource", bgRes);
            views.setTextViewText(R.id.widget_location, "📍 " + label);
            views.setTextColor(R.id.widget_location, primaryColor);
            views.setTextViewText(
                    R.id.widget_agreement,
                    isBn ? "মিল " + num(agreement, true) + "%" : "Agree " + agreement + "%"
            );
            views.setTextViewText(R.id.widget_refresh, "↻");
            views.setImageViewResource(R.id.widget_icon, iconFor(code, isDay));
            views.setTextViewText(R.id.widget_temp, num(temp, isBn) + "°C");
            views.setTextColor(R.id.widget_temp, primaryColor);
            views.setTextViewText(R.id.widget_condition, wmoLabel(code, isBn));
            views.setTextColor(R.id.widget_condition, mutedColor);

            views.setTextViewText(R.id.widget_verdict, verdictText);
            views.setInt(R.id.widget_verdict, "setBackgroundResource", verdictBg);
            views.setTextViewText(
                    R.id.widget_feels,
                    isBn
                            ? (willRain ? "ছাতা নিন · " : "আবহাওয়া শুষ্ক · ") + "অনুভূত " + num(feels, true) + "°C"
                            : (willRain ? "Take umbrella · " : "Dry · ") + "Feels " + feels + "°C"
            );
            views.setTextColor(R.id.widget_feels, primaryColor);

            views.setTextViewText(
                    R.id.widget_humidity,
                    isBn ? "💧 " + num(hum, true) + "% আর্দ্রতা" : "💧 " + hum + "% Hum"
            );
            views.setTextViewText(
                    R.id.widget_wind,
                    isBn ? "💨 " + num(wind, true) + " কিমি" : "💨 " + wind + " km/h"
            );
            views.setTextViewText(
                    R.id.widget_aqi,
                    aqi >= 0 ? ("🌿 AQI " + num(aqi, isBn)) : "AQI --"
            );

            int minH = opts != null ? opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 160) : 160;
            views.setViewVisibility(R.id.widget_days_row, minH >= 145 ? View.VISIBLE : View.GONE);

            int[] nameIds = {R.id.day0_name, R.id.day1_name, R.id.day2_name};
            int[] iconIds = {R.id.day0_icon, R.id.day1_icon, R.id.day2_icon};
            int[] tempIds = {R.id.day0_temp, R.id.day1_temp, R.id.day2_temp};
            String[] dayLabels = isBn
                    ? new String[]{"আজ", "আগামীকাল", "পরশু"}
                    : new String[]{"Today", "Tomorrow", "Next day"};

            for (int d = 0; d < 3; d++) {
                long dMax = snap.optLong("d" + d + "max", temp);
                long dMin = snap.optLong("d" + d + "min", temp);
                int dCode = snap.optInt("d" + d + "code", 0);
                views.setTextViewText(nameIds[d], dayLabels[d]);
                views.setImageViewResource(iconIds[d], iconFor(dCode, true));
                views.setTextViewText(tempIds[d], num(dMax, isBn) + "° / " + num(dMin, isBn) + "°");
            }

            views.setTextViewText(
                    R.id.widget_updated,
                    isBn ? "৩-মডেল আপডেট: " + clock : "3-model updated: " + clock
            );
            views.setTextColor(R.id.widget_updated, mutedColor);
        }

        attachClicks(appCtx, views, widgetId);
        manager.updateAppWidget(widgetId, views);
    }

    private static void fetchAndRender(Context appCtx, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        double lat = Double.longBitsToDouble(
                prefs.getLong(KEY_LAT, Double.doubleToRawLongBits(23.8103))
        );
        double lon = Double.longBitsToDouble(
                prefs.getLong(KEY_LON, Double.doubleToRawLongBits(90.4125))
        );
        String label = prefs.getString(KEY_LABEL, "ঢাকা");
        boolean isBn = prefs.getBoolean(KEY_IS_BN, true);
        Bundle opts = manager.getAppWidgetOptions(widgetId);

        try {
            String wxUrl = String.format(
                    Locale.US,
                    "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f" +
                    "&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m,is_day" +
                    "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum" +
                    "&models=ecmwf_ifs025,icon_seamless,gfs_seamless&timezone=Asia%%2FDhaka&forecast_days=3",
                    lat, lon
            );
            JSONObject wxJson = new JSONObject(httpGet(wxUrl));
            JSONObject hourly = wxJson.getJSONObject("hourly");
            JSONObject daily = wxJson.getJSONObject("daily");
            JSONArray times = hourly.getJSONArray("time");

            int nowIdx = findCurrentHourIndex(times);
            Double tempD = weightedMeanAt(hourly, "temperature_2m", nowIdx);
            Double feelsD = weightedMeanAt(hourly, "apparent_temperature", nowIdx);
            Double humD = weightedMeanAt(hourly, "relative_humidity_2m", nowIdx);
            Double windD = weightedMeanAt(hourly, "wind_speed_10m", nowIdx);
            Double codeD = weightedMeanAt(hourly, "weather_code", nowIdx);
            Double isDayD = weightedMeanAt(hourly, "is_day", nowIdx);

            int code = codeD != null ? (int) Math.round(codeD) : 0;
            JSONArray ecmwfCodes = hourly.optJSONArray("weather_code_ecmwf_ifs025");
            if (ecmwfCodes != null && nowIdx < ecmwfCodes.length() && !ecmwfCodes.isNull(nowIdx)) {
                code = ecmwfCodes.optInt(nowIdx);
            }
            boolean isDay = isDayD == null || isDayD >= 0.5;

            long temp = tempD != null ? Math.round(tempD) : 0;
            long feels = feelsD != null ? Math.round(feelsD) : temp;
            long hum = humD != null ? Math.round(humD) : 0;
            long wind = windD != null ? Math.round(windD) : 0;
            int agreement = computeAgreement(hourly, nowIdx);

            boolean willRain = false;
            for (int i = nowIdx; i < Math.min(times.length(), nowIdx + 12); i++) {
                Double mm = medianAt(hourly, "precipitation", i);
                double[] pStats = spreadAndVotesAt(hourly, "precipitation", i);
                if ((mm != null && mm >= 0.3) || pStats[1] >= 2) {
                    willRain = true;
                }
            }
            Double todayRainSum = medianAt(daily, "precipitation_sum", 0);
            if (todayRainSum != null && todayRainSum >= 0.5) willRain = true;

            long aqiVal = -1;
            try {
                String aqiUrl = String.format(
                        Locale.US,
                        "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=%.4f&longitude=%.4f&current=us_aqi&timezone=Asia%%2FDhaka",
                        lat, lon
                );
                JSONObject aqiJson = new JSONObject(httpGet(aqiUrl));
                JSONObject currAqi = aqiJson.optJSONObject("current");
                if (currAqi != null && !currAqi.isNull("us_aqi")) {
                    aqiVal = Math.round(currAqi.getDouble("us_aqi"));
                }
            } catch (Exception ignored) { }

            SimpleDateFormat sdf = new SimpleDateFormat("h:mm", Locale.US);
            sdf.setTimeZone(TimeZone.getTimeZone("Asia/Dhaka"));
            String clock = sdf.format(new Date());
            if (isBn) clock = toBnDigits(clock);

            JSONObject snap = new JSONObject();
            snap.put("label", label);
            snap.put("isBn", isBn);
            snap.put("temp", temp);
            snap.put("feels", feels);
            snap.put("hum", hum);
            snap.put("wind", wind);
            snap.put("aqi", aqiVal);
            snap.put("code", code);
            snap.put("isDay", isDay);
            snap.put("willRain", willRain);
            snap.put("agreement", agreement);
            snap.put("clock", clock);

            for (int d = 0; d < 3; d++) {
                Double dMax = weightedMeanAt(daily, "temperature_2m_max", d);
                Double dMin = weightedMeanAt(daily, "temperature_2m_min", d);
                Double dRain = medianAt(daily, "precipitation_sum", d);
                boolean dWet = dRain != null && dRain >= 0.4;
                int noonIdx = Math.min(times.length() - 1, d * 24 + 12);
                int dCode = dWet ? 61 : 0;
                if (!dWet && ecmwfCodes != null && noonIdx < ecmwfCodes.length() && !ecmwfCodes.isNull(noonIdx)) {
                    dCode = ecmwfCodes.optInt(noonIdx);
                }
                snap.put("d" + d + "max", dMax != null ? Math.round(dMax) : temp);
                snap.put("d" + d + "min", dMin != null ? Math.round(dMin) : temp);
                snap.put("d" + d + "code", dCode);
            }

            prefs.edit().putString(KEY_CACHED_JSON, snap.toString()).apply();
            renderSnapshot(appCtx, manager, widgetId, opts, snap);
        } catch (Exception ignored) {
            renderCached(appCtx, manager, widgetId, opts);
        }
    }
}
