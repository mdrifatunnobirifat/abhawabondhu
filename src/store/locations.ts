import { create } from 'zustand';
import districtsData from '../data/districts.json';
import type { District, Division, SelectedLocation } from '../types/weather';
import { findNearestDistrict, isInsideBangladesh } from '../core/geo';
import { MAX_FAVORITES } from '../core/thresholds';

export const DIVISIONS: Division[] = districtsData.divisions;
export const DISTRICTS: District[] = districtsData.districts;

const STORAGE_KEY = 'abhawa_bondhu_locations_v1';

const DEFAULT_DISTRICT = DISTRICTS.find((d) => d.id === 'dhaka') ?? DISTRICTS[0];

const DEFAULT_LOCATION: SelectedLocation = {
  districtId: DEFAULT_DISTRICT.id,
  lat: DEFAULT_DISTRICT.lat,
  lon: DEFAULT_DISTRICT.lon,
  isGps: false
};

interface PersistedLocations {
  selected: SelectedLocation;
  favorites: string[];
}

function loadLocations(): PersistedLocations {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { selected: DEFAULT_LOCATION, favorites: ['dhaka'] };
    const parsed = JSON.parse(raw) as Partial<PersistedLocations>;
    let selected = parsed.selected ?? DEFAULT_LOCATION;
    if (selected.isGps && !isInsideBangladesh(selected.lat, selected.lon)) {
      selected = DEFAULT_LOCATION;
    }
    return {
      selected,
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.slice(0, MAX_FAVORITES)
        : ['dhaka']
    };
  } catch {
    return { selected: DEFAULT_LOCATION, favorites: ['dhaka'] };
  }
}

function saveLocations(data: PersistedLocations): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

export function getDistrictById(id: string): District {
  return DISTRICTS.find((d) => d.id === id) ?? DEFAULT_DISTRICT;
}

interface LocationsState {
  selected: SelectedLocation;
  favorites: string[];
  gpsStatus: 'idle' | 'locating' | 'denied';
  selectDistrict: (districtId: string) => void;
  selectCustomPlace: (
    lat: number,
    lon: number,
    labelBn: string,
    labelEn?: string,
    districtId?: string
  ) => void;
  setGpsLocation: (
    lat: number,
    lon: number,
    labels?: { bn?: string | null; en?: string | null }
  ) => void;
  setGpsStatus: (status: 'idle' | 'locating' | 'denied') => void;
  toggleFavorite: (districtId: string) => boolean;
}

export const useLocationsStore = create<LocationsState>((set, get) => {
  const initial = loadLocations();
  return {
    selected: initial.selected,
    favorites: initial.favorites,
    gpsStatus: 'idle',
    selectDistrict: (districtId) => {
      const d = getDistrictById(districtId);
      const selected: SelectedLocation = {
        districtId: d.id,
        lat: d.lat,
        lon: d.lon,
        isGps: false,
        placeLabelBn: null,
        placeLabelEn: null
      };
      const favorites = get().favorites;
      saveLocations({ selected, favorites });
      set({ selected, gpsStatus: 'idle' });
    },
    selectCustomPlace: (lat, lon, labelBn, labelEn, districtId) => {
      const nearest = districtId
        ? getDistrictById(districtId)
        : findNearestDistrict(lat, lon, DISTRICTS);
      const selected: SelectedLocation = {
        districtId: nearest.id,
        lat,
        lon,
        isGps: false,
        placeLabelBn: labelBn,
        placeLabelEn: labelEn ?? labelBn
      };
      const favorites = get().favorites;
      saveLocations({ selected, favorites });
      set({ selected, gpsStatus: 'idle' });
    },
    setGpsLocation: (lat, lon, labels) => {
      const nearest = findNearestDistrict(lat, lon, DISTRICTS);
      const selected: SelectedLocation = {
        districtId: nearest.id,
        lat,
        lon,
        isGps: true,
        placeLabelBn: labels?.bn ?? null,
        placeLabelEn: labels?.en ?? null
      };
      const favorites = get().favorites;
      saveLocations({ selected, favorites });
      set({ selected, gpsStatus: 'idle' });
    },
    setGpsStatus: (gpsStatus) => set({ gpsStatus }),
    toggleFavorite: (districtId) => {
      const current = get().favorites;
      if (current.includes(districtId)) {
        const next = current.filter((id) => id !== districtId);
        saveLocations({ selected: get().selected, favorites: next });
        set({ favorites: next });
        return true;
      }
      if (current.length >= MAX_FAVORITES) {
        return false;
      }
      const next = [...current, districtId];
      saveLocations({ selected: get().selected, favorites: next });
      set({ favorites: next });
      return true;
    }
  };
});
