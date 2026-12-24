# আবহাওয়া বন্ধু (Abhawa Bondhu)

A Bangla-first, mobile-first weather PWA & Android app with a native home-screen widget tailored for Bangladesh.

## Features
- Multi-model ensemble forecast (**ECMWF + GFS + ICON** via Open-Meteo) with model agreement badge
- Simple everyday Bangla verdict (*"আজকে বৃষ্টি হবে না"* / *"সকালে রোদ থাকবে, তবে বিকেলে বৃষ্টি হতে পারে"*)
- Today, Tomorrow, and Day After Tomorrow overview + 24h drill-down charts
- **8 Divisions → 64 Districts → 495 Upazilas → 4,540 Unions** (lazy-loaded Bangla/English) + live village/bazar search + GPS (with Bangladesh VPN/IP guard)
- Seasonal **Crop & Farming Advisor** tailored by month and agro-zone (Barind/Naogaon, Haor/Sylhet, Coastal, Hill Tracts, etc.)
- US AQI & PM2.5 (`আনুমানিক, মডেল-ভিত্তিক`) + BMD official bulletin link-out (`https://bmd.gov.bd/`)
- Offline caching via IndexedDB & Workbox service worker
- Phone screen widget options (web widget view, iOS Scriptable, and native Android `4×2` home-screen widget!)

## Run Locally
```powershell
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

## Run Tests & Build
```powershell
npm.cmd test
npm.cmd run build
```

## Put It on Your Phone Screen as a Widget

### 1. Instant Web Widget Mode (Works Today)
- Open `https://<your-deployed-url>/?view=widget` (or tap **সেটিংস → উইজেট প্রিভিউ দেখুন**).
- **Android (no APK needed):** install a free web-widget app like **Web Widget** or **KWGT** and point it to `https://<your-deployed-url>/?view=widget`.
- **iPhone (iOS):**
  1. Install **Scriptable** (free from the App Store).
  2. Open **আবহাওয়া বন্ধু → সেটিংস → iOS Scriptable কোড কপি**.
  3. Paste into a new Scriptable script.
  4. Long-press your iPhone home screen → **+ → Scriptable → Medium Widget** → pick the script.

### 2. True Native Android Home-Screen Widget (`.apk`)
This repo includes a **Capacitor + native Kotlin `AppWidgetProvider`** (`4×2` resizable matte charcoal widget that auto-updates every 30 min from Open-Meteo and syncs your chosen district/upazila!).

#### Option A — Build the APK for free in the cloud (No Android Studio needed!)
1. Push this folder to a **GitHub** repository.
2. Open the **Actions** tab → **Build Android APK** → **Run workflow**.
3. Download **`abhawa-bondhu-debug-apk`** and install it on your Android phone.
4. Long-press your Android home screen → **Widgets → আবহাওয়া বন্ধু** and drag it onto your screen!

#### Option B — Build locally with Android Studio
1. Install **Android Studio** and set `ANDROID_HOME`.
2. Run:
   ```powershell
   npm.cmd run build
   npx.cmd cap sync android
   npx.cmd cap open android
   ```
3. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Attribution & Disclaimer
- Weather & Air Quality data: [Open-Meteo](https://open-meteo.com/) (non-commercial free API).
- Administrative hierarchy: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode).
- Not an official warning service. For cyclones and storm signals, always follow the [Bangladesh Meteorological Department (BMD)](https://bmd.gov.bd/).
