import { useEffect, useMemo, useState } from 'react';
import type { District, Division, Lang } from '../types/weather';
import { DISTRICTS, DIVISIONS, useLocationsStore } from '../store/locations';
import { searchBangladeshPlaces, type GeoPlaceResult } from '../api/geocode';
import { loadUnions, loadUpazilas, type AdminItem } from '../api/bdHierarchy';
import { t } from '../i18n';
import { GpsIcon, StarIcon } from './Icons';

interface Props {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onRequestGps: () => void;
  gpsLocating: boolean;
}

export function LocationPicker({
  open,
  onClose,
  lang,
  onRequestGps,
  gpsLocating
}: Props) {
  const [query, setQuery] = useState('');
  const [favMsg, setFavMsg] = useState<string | null>(null);

  // Cascading drill-down state: Division -> District -> Upazila -> Union
  const [activeDivision, setActiveDivision] = useState<Division | null>(null);
  const [activeDistrict, setActiveDistrict] = useState<District | null>(null);
  const [activeUpazila, setActiveUpazila] = useState<AdminItem | null>(null);

  // Lazy-loaded hierarchy data
  const [upazilasMap, setUpazilasMap] = useState<Record<string, AdminItem[]> | null>(null);
  const [unionsMap, setUnionsMap] = useState<Record<string, AdminItem[]> | null>(null);
  const [loadingUpas, setLoadingUpas] = useState(false);
  const [loadingUnions, setLoadingUnions] = useState(false);

  // Live Open-Meteo Geocoding search for villages/hats/bazars
  const [placeResults, setPlaceResults] = useState<GeoPlaceResult[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const selected = useLocationsStore((s) => s.selected);
  const favorites = useLocationsStore((s) => s.favorites);
  const selectDistrict = useLocationsStore((s) => s.selectDistrict);
  const selectCustomPlace = useLocationsStore((s) => s.selectCustomPlace);
  const toggleFavorite = useLocationsStore((s) => s.toggleFavorite);

  // Lazy-load upazilas when picker opens or user searches
  useEffect(() => {
    if (!open) return;
    if (!upazilasMap) {
      setLoadingUpas(true);
      loadUpazilas()
        .then(setUpazilasMap)
        .catch(() => {})
        .finally(() => setLoadingUpas(false));
    }
  }, [open, upazilasMap]);

  // Lazy-load unions when drilling into an upazila OR typing a search query
  useEffect(() => {
    if (!open) return;
    const needUnions = Boolean(activeUpazila) || query.trim().length >= 2;
    if (needUnions && !unionsMap) {
      setLoadingUnions(true);
      loadUnions()
        .then(setUnionsMap)
        .catch(() => {})
        .finally(() => setLoadingUnions(false));
    }
  }, [open, activeUpazila, query, unionsMap]);

  // Debounced live village/bazar search
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setPlaceResults([]);
      setSearchingPlaces(false);
      return;
    }
    const controller = new AbortController();
    setSearchingPlaces(true);
    const timer = window.setTimeout(async () => {
      const results = await searchBangladeshPlaces(trimmed, controller.signal);
      setPlaceResults(results);
      setSearchingPlaces(false);
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const favDistricts = useMemo(
    () =>
      favorites
        .map((id) => DISTRICTS.find((d) => d.id === id))
        .filter((d): d is District => Boolean(d)),
    [favorites]
  );

  // Fast local search across Districts, Upazilas, and Unions
  const searchMatches = useMemo(() => {
    const raw = query.trim();
    const q = raw.toLowerCase();
    if (raw.length < 2) return { districts: [], upazilas: [], unions: [] };

    const districts = DISTRICTS.filter(
      (d) => d.bn.includes(raw) || d.en.toLowerCase().includes(q)
    ).slice(0, 8);

    const upazilas: { item: AdminItem; district: District }[] = [];
    if (upazilasMap) {
      for (const d of DISTRICTS) {
        const list = upazilasMap[d.id] ?? [];
        for (const item of list) {
          if (item.bn.includes(raw) || item.en.toLowerCase().includes(q)) {
            upazilas.push({ item, district: d });
            if (upazilas.length >= 12) break;
          }
        }
        if (upazilas.length >= 12) break;
      }
    }

    const unions: { item: AdminItem; upazila: AdminItem; district: District }[] = [];
    if (unionsMap && upazilasMap) {
      outer: for (const d of DISTRICTS) {
        const uList = upazilasMap[d.id] ?? [];
        for (const upa of uList) {
          const unList = unionsMap[upa.id] ?? [];
          for (const un of unList) {
            if (un.bn.includes(raw) || un.en.toLowerCase().includes(q)) {
              unions.push({ item: un, upazila: upa, district: d });
              if (unions.length >= 15) break outer;
            }
          }
        }
      }
    }

    return { districts, upazilas, unions };
  }, [query, upazilasMap, unionsMap]);

  if (!open) return null;

  const isSearching = query.trim().length >= 2;

  const handleToggleFav = (id: string) => {
    const ok = toggleFavorite(id);
    if (!ok) {
      setFavMsg(t(lang, 'locations.favLimit'));
      setTimeout(() => setFavMsg(null), 2500);
    }
  };

  const resetToLevel = (level: 'division' | 'district' | 'upazila') => {
    if (level === 'division') {
      setActiveDivision(null);
      setActiveDistrict(null);
      setActiveUpazila(null);
    } else if (level === 'district') {
      setActiveDistrict(null);
      setActiveUpazila(null);
    } else {
      setActiveUpazila(null);
    }
  };

  const currentStepDistricts = activeDivision
    ? DISTRICTS.filter((d) => d.division === activeDivision.id)
    : [];
  const currentStepUpazilas =
    activeDistrict && upazilasMap ? upazilasMap[activeDistrict.id] ?? [] : [];
  const currentStepUnions =
    activeUpazila && unionsMap ? unionsMap[activeUpazila.id] ?? [] : [];

  const noSearchHits =
    isSearching &&
    !searchingPlaces &&
    !loadingUnions &&
    searchMatches.districts.length === 0 &&
    searchMatches.upazilas.length === 0 &&
    searchMatches.unions.length === 0 &&
    placeResults.length === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] mt-6 flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-river-800 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Search */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {lang === 'bn' ? 'অবস্থান নির্বাচন করুন' : 'Choose location'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'বিভাগ → জেলা → উপজেলা → ইউনিয়ন বা বাজার/গ্রাম খুঁজুন'
                  : 'Division → District → Upazila → Union or search village/bazar'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onRequestGps();
              onClose();
            }}
            disabled={gpsLocating}
            className="w-full min-h-[44px] rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <GpsIcon className="w-4 h-4" />
            <span>
              {gpsLocating ? t(lang, 'status.gpsLocating') : t(lang, 'locations.useGps')}
            </span>
          </button>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'খুঁজুন: জেলা, উপজেলা, ইউনিয়ন, গ্রাম (যেমন: পোরশা / Porsha)'
                : 'Search district, upazila, union, village (e.g. Porsha)'
            }
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-river-900 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />

          {/* Breadcrumb when browsing hierarchy */}
          {!isSearching && (
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => resetToLevel('division')}
                className={`px-2 py-1 rounded-lg font-medium ${
                  !activeDivision
                    ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200 font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-river-900'
                }`}
              >
                {lang === 'bn' ? 'বিভাগ' : 'Division'}
              </button>
              {activeDivision && (
                <>
                  <span className="text-slate-400">›</span>
                  <button
                    type="button"
                    onClick={() => resetToLevel('district')}
                    className={`px-2 py-1 rounded-lg font-medium ${
                      !activeDistrict
                        ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-river-900'
                    }`}
                  >
                    {lang === 'bn' ? activeDivision.bn : activeDivision.en}
                  </button>
                </>
              )}
              {activeDistrict && (
                <>
                  <span className="text-slate-400">›</span>
                  <button
                    type="button"
                    onClick={() => resetToLevel('upazila')}
                    className={`px-2 py-1 rounded-lg font-medium ${
                      !activeUpazila
                        ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200 font-bold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-river-900'
                    }`}
                  >
                    {lang === 'bn' ? activeDistrict.bn : activeDistrict.en}
                  </button>
                </>
              )}
              {activeUpazila && (
                <>
                  <span className="text-slate-400">›</span>
                  <span className="px-2 py-1 rounded-lg bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200 font-bold">
                    {lang === 'bn' ? activeUpazila.bn : activeUpazila.en}
                  </span>
                </>
              )}
            </div>
          )}

          {favMsg && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              {favMsg}
            </p>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isSearching ? (
            <>
              {/* Matching Unions */}
              {searchMatches.unions.length > 0 && (
                <Section
                  title={lang === 'bn' ? 'ইউনিয়ন' : 'Unions'}
                >
                  {searchMatches.unions.map(({ item, upazila, district }) => (
                    <button
                      key={`un-${item.id}`}
                      type="button"
                      onClick={() => {
                        selectCustomPlace(
                          item.lat,
                          item.lon,
                          `${item.bn}, ${upazila.bn}`,
                          `${item.en}, ${upazila.en}`,
                          district.id
                        );
                        onClose();
                      }}
                      className="w-full min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-brand-50 dark:hover:bg-river-900 transition"
                    >
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                        {lang === 'bn' ? item.bn : item.en}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({lang === 'bn' ? item.en : item.bn})
                        </span>
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {lang === 'bn'
                          ? `${upazila.bn}, ${district.bn}`
                          : `${upazila.en}, ${district.en}`}
                      </span>
                    </button>
                  ))}
                </Section>
              )}

              {/* Matching Upazilas */}
              {searchMatches.upazilas.length > 0 && (
                <Section title={lang === 'bn' ? 'উপজেলা' : 'Upazilas'}>
                  {searchMatches.upazilas.map(({ item, district }) => (
                    <div key={`up-${item.id}`} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          selectCustomPlace(
                            item.lat,
                            item.lon,
                            `${item.bn}, ${district.bn}`,
                            `${item.en}, ${district.en}`,
                            district.id
                          );
                          onClose();
                        }}
                        className="flex-1 min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-brand-50 dark:hover:bg-river-900 transition"
                      >
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                          {lang === 'bn' ? item.bn : item.en}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            ({lang === 'bn' ? item.en : item.bn})
                          </span>
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                          {lang === 'bn' ? district.bn : district.en}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const div = DIVISIONS.find((dv) => dv.id === district.division) ?? null;
                          setQuery('');
                          setActiveDivision(div);
                          setActiveDistrict(district);
                          setActiveUpazila(item);
                        }}
                        className="min-h-[40px] px-2.5 rounded-lg text-[11px] font-semibold text-brand-700 dark:text-brand-200 hover:bg-brand-50 dark:hover:bg-river-900 shrink-0"
                      >
                        {lang === 'bn' ? 'ইউনিয়ন ›' : 'Unions ›'}
                      </button>
                    </div>
                  ))}
                </Section>
              )}

              {/* Matching Districts */}
              {searchMatches.districts.length > 0 && (
                <Section title={lang === 'bn' ? 'জেলা' : 'Districts'}>
                  {searchMatches.districts.map((d) => {
                    const isFav = favorites.includes(d.id);
                    return (
                      <div key={`di-${d.id}`} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            selectDistrict(d.id);
                            onClose();
                          }}
                          className="flex-1 min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-brand-50 dark:hover:bg-river-900 transition"
                        >
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                            {lang === 'bn' ? d.bn : d.en}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({lang === 'bn' ? d.en : d.bn})
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFav(d.id)}
                          className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center ${
                            isFav ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'
                          }`}
                          aria-label={isFav ? t(lang, 'locations.removeFav') : t(lang, 'locations.addFav')}
                        >
                          <StarIcon filled={isFav} className="w-5 h-5" />
                        </button>
                      </div>
                    );
                  })}
                </Section>
              )}

              {/* Live Village / Bazar Search via Open-Meteo */}
              {(searchingPlaces || placeResults.length > 0) && (
                <Section
                  title={
                    lang === 'bn'
                      ? 'গ্রাম / বাজার / এলাকা (লাইভ সার্চ)'
                      : 'Village / Bazar / Area (Live search)'
                  }
                >
                  {searchingPlaces && placeResults.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2 px-3">
                      {lang === 'bn' ? 'খোঁজা হচ্ছে...' : 'Searching...'}
                    </p>
                  ) : (
                    placeResults.map((p) => {
                      const sub = [p.admin2, p.admin1].filter(Boolean).join(', ');
                      const fullLabel = p.admin2 ? `${p.name}, ${p.admin2}` : p.name;
                      return (
                        <button
                          key={`geo-${p.id}`}
                          type="button"
                          onClick={() => {
                            selectCustomPlace(p.latitude, p.longitude, fullLabel, fullLabel);
                            onClose();
                          }}
                          className="w-full min-h-[46px] px-3 py-2 text-left rounded-xl hover:bg-brand-50 dark:hover:bg-river-900 transition"
                        >
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                            {p.name}
                          </span>
                          {sub && (
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              {sub}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </Section>
              )}

              {loadingUnions && (
                <p className="text-xs text-center text-slate-500 py-2">
                  {lang === 'bn' ? 'ইউনিয়ন তালিকা লোড হচ্ছে...' : 'Loading unions...'}
                </p>
              )}

              {noSearchHits && (
                <p className="py-8 text-center text-sm text-slate-500">
                  {t(lang, 'locations.noResult')}
                </p>
              )}
            </>
          ) : (
            <>
              {/* Favorites at top level */}
              {!activeDivision && favDistricts.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    {t(lang, 'locations.favorites')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {favDistricts.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          selectDistrict(d.id);
                          onClose();
                        }}
                        className={`min-h-[40px] rounded-full px-3.5 text-sm font-medium border transition ${
                          selected.districtId === d.id && !selected.isGps && !selected.placeLabelBn
                            ? 'bg-brand-50 border-brand-500 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200'
                            : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-river-900 dark:border-slate-700 dark:text-slate-200'
                        }`}
                      >
                        ★ {lang === 'bn' ? d.bn : d.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 1: Divisions (8) */}
              {!activeDivision && (
                <Section title={lang === 'bn' ? 'বিভাগ বেছে নিন (৮টি)' : 'Select division (8)'}>
                  <div className="grid grid-cols-2 gap-2">
                    {DIVISIONS.map((div) => (
                      <button
                        key={div.id}
                        type="button"
                        onClick={() => setActiveDivision(div)}
                        className="min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-river-900/70 px-3 py-2 text-left hover:border-brand-500 transition flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {lang === 'bn' ? div.bn : div.en}
                        </span>
                        <span className="text-slate-400 text-xs">›</span>
                      </button>
                    ))}
                  </div>
                </Section>
              )}

              {/* STEP 2: Districts */}
              {activeDivision && !activeDistrict && (
                <Section
                  title={
                    lang === 'bn'
                      ? `${activeDivision.bn} বিভাগের জেলাসমূহ`
                      : `Districts in ${activeDivision.en}`
                  }
                >
                  {currentStepDistricts.map((d) => {
                    const isFav = favorites.includes(d.id);
                    return (
                      <div key={d.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveDistrict(d)}
                          className="flex-1 min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-river-900 flex items-center justify-between"
                        >
                          <span>
                            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                              {lang === 'bn' ? d.bn : d.en}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {lang === 'bn' ? 'উপজেলা ও ইউনিয়ন দেখুন ›' : 'Browse upazilas & unions ›'}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            selectDistrict(d.id);
                            onClose();
                          }}
                          className="min-h-[38px] px-2.5 rounded-lg bg-brand-50 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 text-[11px] font-semibold shrink-0"
                        >
                          {lang === 'bn' ? 'নির্বাচন' : 'Use'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFav(d.id)}
                          className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center ${
                            isFav ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'
                          }`}
                          aria-label={isFav ? t(lang, 'locations.removeFav') : t(lang, 'locations.addFav')}
                        >
                          <StarIcon filled={isFav} className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </Section>
              )}

              {/* STEP 3: Upazilas */}
              {activeDistrict && !activeUpazila && (
                <Section
                  title={
                    lang === 'bn'
                      ? `${activeDistrict.bn} জেলার উপজেলাসমূহ`
                      : `Upazilas in ${activeDistrict.en}`
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      selectDistrict(activeDistrict.id);
                      onClose();
                    }}
                    className="w-full min-h-[44px] mb-2 rounded-xl border border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 text-xs font-semibold"
                  >
                    {lang === 'bn'
                      ? `${activeDistrict.bn} সদর / পুরো জেলার আবহাওয়া দেখুন`
                      : `Use ${activeDistrict.en} district weather`}
                  </button>
                  {loadingUpas ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      {lang === 'bn' ? 'উপজেলা তালিকা লোড হচ্ছে...' : 'Loading upazilas...'}
                    </p>
                  ) : (
                    currentStepUpazilas.map((upa) => (
                      <div key={upa.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveUpazila(upa)}
                          className="flex-1 min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-river-900"
                        >
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                            {lang === 'bn' ? upa.bn : upa.en}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({lang === 'bn' ? upa.en : upa.bn})
                            </span>
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {lang === 'bn' ? 'ইউনিয়ন দেখুন ›' : 'Browse unions ›'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            selectCustomPlace(
                              upa.lat,
                              upa.lon,
                              `${upa.bn}, ${activeDistrict.bn}`,
                              `${upa.en}, ${activeDistrict.en}`,
                              activeDistrict.id
                            );
                            onClose();
                          }}
                          className="min-h-[38px] px-2.5 rounded-lg bg-brand-50 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 text-[11px] font-semibold shrink-0"
                        >
                          {lang === 'bn' ? 'নির্বাচন' : 'Use'}
                        </button>
                      </div>
                    ))
                  )}
                </Section>
              )}

              {/* STEP 4: Unions */}
              {activeDistrict && activeUpazila && (
                <Section
                  title={
                    lang === 'bn'
                      ? `${activeUpazila.bn} উপজেলার ইউনিয়নসমূহ`
                      : `Unions in ${activeUpazila.en}`
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      selectCustomPlace(
                        activeUpazila.lat,
                        activeUpazila.lon,
                        `${activeUpazila.bn}, ${activeDistrict.bn}`,
                        `${activeUpazila.en}, ${activeDistrict.en}`,
                        activeDistrict.id
                      );
                      onClose();
                    }}
                    className="w-full min-h-[44px] mb-2 rounded-xl border border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-900/30 text-brand-800 dark:text-brand-200 text-xs font-semibold"
                  >
                    {lang === 'bn'
                      ? `${activeUpazila.bn} উপজেলার আবহাওয়া দেখুন`
                      : `Use ${activeUpazila.en} upazila weather`}
                  </button>
                  {loadingUnions ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      {lang === 'bn' ? 'ইউনিয়ন তালিকা লোড হচ্ছে...' : 'Loading unions...'}
                    </p>
                  ) : currentStepUnions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      {lang === 'bn'
                        ? 'এই উপজেলায় আলাদা ইউনিয়ন তালিকা পাওয়া যায়নি।'
                        : 'No unions listed for this upazila.'}
                    </p>
                  ) : (
                    currentStepUnions.map((un) => (
                      <button
                        key={un.id}
                        type="button"
                        onClick={() => {
                          selectCustomPlace(
                            un.lat,
                            un.lon,
                            `${un.bn}, ${activeUpazila.bn}`,
                            `${un.en}, ${activeUpazila.en}`,
                            activeDistrict.id
                          );
                          onClose();
                        }}
                        className="w-full min-h-[48px] px-3 py-2 text-left rounded-xl hover:bg-brand-50 dark:hover:bg-river-900 transition flex items-center justify-between"
                      >
                        <span>
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                            {lang === 'bn' ? un.bn : un.en}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {lang === 'bn' ? un.en : un.bn}
                          </span>
                        </span>
                        <span className="text-xs font-semibold text-brand-700 dark:text-brand-200">
                          {lang === 'bn' ? 'নির্বাচন' : 'Select'}
                        </span>
                      </button>
                    ))
                  )}
                </Section>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                {lang === 'bn'
                  ? 'আবহাওয়া মডেল ৯–২৫ কিমি গ্রিডে কাজ করে, তাই ইউনিয়ন পর্যন্ত নির্বাচন করলেই সর্বোচ্চ নির্ভুলতা পাওয়া যায়। নির্দিষ্ট গ্রাম বা বাজার খুঁজতে উপরের সার্চ বক্স ব্যবহার করুন।'
                  : 'Weather models run on 9–25 km grids, so union level gives peak model accuracy. Use the search box above for specific villages or bazars.'}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
        {title}
      </p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}
