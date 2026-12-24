package bd.abhawabondhu.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WeatherWidgetBridge")
public class WeatherWidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void saveLocation(PluginCall call) {
        Double lat = call.getDouble("lat");
        Double lon = call.getDouble("lon");
        String label = call.getString("label", "ঢাকা");
        Boolean isBn = call.getBoolean("isBn", true);

        if (lat == null || lon == null) {
            call.reject("Missing lat/lon");
            return;
        }

        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(
                WeatherWidgetProvider.PREFS_NAME,
                Context.MODE_PRIVATE
        );
        prefs.edit()
                .putLong(WeatherWidgetProvider.KEY_LAT, Double.doubleToRawLongBits(lat))
                .putLong(WeatherWidgetProvider.KEY_LON, Double.doubleToRawLongBits(lon))
                .putString(WeatherWidgetProvider.KEY_LABEL, label)
                .putBoolean(WeatherWidgetProvider.KEY_IS_BN, Boolean.TRUE.equals(isBn))
                .apply();

        WeatherWidgetProvider.refreshAllWidgets(ctx);
        call.resolve();
    }
}
