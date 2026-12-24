import { registerPlugin } from '@capacitor/core';

interface WeatherWidgetBridgePlugin {
  saveLocation(options: {
    lat: number;
    lon: number;
    label: string;
    isBn: boolean;
  }): Promise<void>;
}

const WeatherWidgetBridge = registerPlugin<WeatherWidgetBridgePlugin>(
  'WeatherWidgetBridge'
);

/**
 * Syncs the user's selected district / upazila / GPS coordinates to Android SharedPreferences
 * so the native home-screen widget immediately updates with the same location.
 * Safe no-op in regular web browsers / PWA mode.
 */
export async function syncLocationToNativeWidget(
  lat: number,
  lon: number,
  label: string,
  isBn: boolean
): Promise<void> {
  try {
    await WeatherWidgetBridge.saveLocation({ lat, lon, label, isBn });
  } catch {
    // Running on web/PWA (no native plugin registered) — safe to ignore
  }
}
