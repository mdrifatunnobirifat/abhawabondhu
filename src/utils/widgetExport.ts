/**
 * Generates an iOS Scriptable widget script pre-filled with the user's
 * selected Bangladesh location coordinates (free App Store app: Scriptable).
 */
export function buildIosScriptableCode(lat: number, lon: number, label: string): string {
  const safeLabel = label.replace(/"/g, '\\"');
  return `// আবহাওয়া বন্ধু — iOS Home Screen Widget (Scriptable)
// Location: ${safeLabel}
const LAT = ${lat.toFixed(4)};
const LON = ${lon.toFixed(4)};
const NAME = "${safeLabel}";
const BN = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
const toBn = (s) => String(s).replace(/[0-9]/g, (d) => BN[+d]);

const url = \`https://api.open-meteo.com/v1/forecast?latitude=\${LAT}&longitude=\${LON}&current=temperature_2m,apparent_temperature,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=3\`;
const data = await new Request(url).loadJSON();

const temp = Math.round(data.current.temperature_2m);
const feels = Math.round(data.current.apparent_temperature);
const rainSum = data.daily.precipitation_sum[0] || 0;
const verdict = rainSum >= 0.4 ? "আজকে বৃষ্টি হতে পারে" : "আজকে বৃষ্টি হবে না";

const w = new ListWidget();
const grad = new LinearGradient();
grad.colors = [new Color("#242a38"), new Color("#1d2331")];
grad.locations = [0, 1];
w.backgroundGradient = grad;
w.setPadding(14, 16, 14, 16);

const loc = w.addText(NAME);
loc.font = Font.semiboldSystemFont(12);
loc.textColor = new Color("#ffd466");
w.addSpacer(4);

const t = w.addText(\`\${toBn(temp)}°C\`);
t.font = Font.boldSystemFont(34);
t.textColor = Color.white();

const v = w.addText(verdict);
v.font = Font.semiboldSystemFont(13);
v.textColor = rainSum >= 0.4 ? new Color("#7dd3fc") : new Color("#6ee7b7");

w.addSpacer(4);
const sub = w.addText(\`অনুভূত \${toBn(feels)}°C · সর্বোচ্চ \${toBn(Math.round(data.daily.temperature_2m_max[0]))}°\`);
sub.font = Font.systemFont(11);
sub.textColor = new Color("#cbd5e1");

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  w.presentMedium();
}
Script.complete();`;
}
