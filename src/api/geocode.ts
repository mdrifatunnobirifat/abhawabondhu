export interface GeoPlaceResult {
  id: number;
  name: string;
  admin1?: string;
  admin2?: string;
  latitude: number;
  longitude: number;
}

export async function searchBangladeshPlaces(
  query: string,
  signal?: AbortSignal
): Promise<GeoPlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  try {
    const params = new URLSearchParams({
      name: trimmed,
      count: '8',
      language: 'en',
      format: 'json',
      countryCode: 'BD'
    });
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
      { signal }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: (GeoPlaceResult & { country_code?: string })[];
    };
    return (data.results ?? []).filter((r) => !r.country_code || r.country_code === 'BD');
  } catch {
    return [];
  }
}
