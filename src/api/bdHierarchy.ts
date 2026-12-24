export interface AdminItem {
  id: string;
  bn: string;
  en: string;
  lat: number;
  lon: number;
}

type CompactTuple = [string, string, string, number, number];
type CompactMap = Record<string, CompactTuple[]>;

let upazilasCache: Record<string, AdminItem[]> | null = null;
let unionsCache: Record<string, AdminItem[]> | null = null;

function expandMap(raw: CompactMap): Record<string, AdminItem[]> {
  const out: Record<string, AdminItem[]> = {};
  for (const [k, list] of Object.entries(raw)) {
    out[k] = list.map(([id, bn, en, lat, lon]) => ({ id, bn, en, lat, lon }));
  }
  return out;
}

export async function loadUpazilas(): Promise<Record<string, AdminItem[]>> {
  if (upazilasCache) return upazilasCache;
  const res = await fetch('/data/upazilas.json');
  if (!res.ok) throw new Error('Failed to load upazilas');
  const raw = (await res.json()) as CompactMap;
  upazilasCache = expandMap(raw);
  return upazilasCache;
}

export async function loadUnions(): Promise<Record<string, AdminItem[]>> {
  if (unionsCache) return unionsCache;
  const res = await fetch('/data/unions.json');
  if (!res.ok) throw new Error('Failed to load unions');
  const raw = (await res.json()) as CompactMap;
  unionsCache = expandMap(raw);
  return unionsCache;
}
