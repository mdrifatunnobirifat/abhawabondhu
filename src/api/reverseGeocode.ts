export interface ReverseGeoResult {
  bn: string | null;
  en: string | null;
}

async function fetchOne(lat: number, lon: number, lang: 'bn' | 'en'): Promise<string | null> {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&localityLanguage=${lang}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    locality?: string;
    city?: string;
    principalSubdivision?: string;
  };
  const locality = data.locality?.trim() || '';
  const city = data.city?.trim() || '';
  if (locality && city && locality !== city) {
    return `${locality}, ${city}`;
  }
  return locality || city || data.principalSubdivision?.trim() || null;
}

export async function reverseGeocode(
  lat: number,
  lon: number
): Promise<ReverseGeoResult> {
  try {
    const [bn, en] = await Promise.allSettled([
      fetchOne(lat, lon, 'bn'),
      fetchOne(lat, lon, 'en')
    ]);
    return {
      bn: bn.status === 'fulfilled' ? bn.value : null,
      en: en.status === 'fulfilled' ? en.value : null
    };
  } catch {
    return { bn: null, en: null };
  }
}
