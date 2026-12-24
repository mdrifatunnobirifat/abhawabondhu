import type { BlendedHour, Lang, WindowStatus } from '../types/weather';
import { getDateFromIso, getHourFromIso, formatHourLabel, formatNumber } from './numerals';
import { getCropChipLabel } from '../core/crops';
import { t } from './index';

export interface SummaryResult {
  key: string;
  headline: string; // e.g. "আজকে বৃষ্টি হবে না" or "আজকে বিকেলে বৃষ্টি হবে"
  text: string; // e.g. "সকালে রোদ থাকবে, সারাদিন পরিষ্কার আকাশ।"
  willRain: boolean;
  isTomorrow: boolean;
}

function isRainHour(h: BlendedHour): boolean {
  return (
    (h.precipitationMm ?? 0) >= 0.3 ||
    (h.rainProb ?? 0) >= 45 ||
    (h.rainModelCount >= 2 && h.rainVotes >= 2)
  );
}

function isSunnyHour(h: BlendedHour): boolean {
  return h.isDay && !isRainHour(h) && (h.cloudCover ?? 50) <= 55;
}

function isFogHour(h: BlendedHour): boolean {
  return (h.visibility ?? 9999) < 1000 || h.weatherCode === 45 || h.weatherCode === 48;
}

function partRangeCheck(
  hours: BlendedHour[],
  startH: number,
  endH: number
): BlendedHour[] {
  return hours.filter((h) => {
    const hr = getHourFromIso(h.time);
    return hr >= startH && hr < endH;
  });
}

/**
 * Generates a simple, conversational everyday Bangla/English weather verdict:
 * - "আজকে বৃষ্টি হবে না"
 * - "আজকে বৃষ্টি হবে"
 * - "আজকে সকালে রোদ থাকবে, তবে বিকেলে বৃষ্টি হতে পারে"
 * Automatically shifts to "আগামীকাল" when viewed late at night (≥ 19:00 or < 5:00).
 */
export function generateSummary(
  futureHours: BlendedHour[],
  lang: Lang
): SummaryResult {
  if (futureHours.length === 0) {
    return {
      key: 'partlyCloudy',
      headline: lang === 'bn' ? 'আবহাওয়ার তথ্য নেই' : 'No forecast data',
      text: t(lang, 'summaries.partlyCloudy'),
      willRain: false,
      isTomorrow: false
    };
  }

  const nowHour = futureHours[0];
  const currentHr = getHourFromIso(nowHour.time);
  const currentDate = getDateFromIso(nowHour.time);

  // If it's evening/night (after 7 PM) and there's a next day in futureHours, focus the day story on tomorrow
  const nextDayHours = futureHours.filter((h) => getDateFromIso(h.time) !== currentDate);
  const todayHours = futureHours.filter((h) => getDateFromIso(h.time) === currentDate);
  const isLateNight = currentHr >= 19 && nextDayHours.length >= 12;
  const focusDate = isLateNight ? getDateFromIso(nextDayHours[0].time) : currentDate;
  const focusHours = futureHours.filter((h) => getDateFromIso(h.time) === focusDate);
  const dayWordBn = isLateNight ? 'আগামীকাল' : 'আজকে';
  const dayWordEn = isLateNight ? 'Tomorrow' : 'Today';

  const morning = partRangeCheck(focusHours, 6, 12);
  const noon = partRangeCheck(focusHours, 12, 15);
  const afternoon = partRangeCheck(focusHours, 15, 18);
  const evening = partRangeCheck(focusHours, 18, 22);

  const rainIn = (arr: BlendedHour[]) => arr.some(isRainHour);
  const thunderIn = (arr: BlendedHour[]) => arr.some((h) => (h.weatherCode ?? 0) >= 95);
  const sunnyIn = (arr: BlendedHour[]) => arr.length > 0 && arr.filter(isSunnyHour).length >= Math.ceil(arr.length / 2);
  const fogIn = (arr: BlendedHour[]) => arr.some(isFogHour);

  const tonightRain = isLateNight && todayHours.some(isRainHour);
  const morningRain = rainIn(morning);
  const noonRain = rainIn(noon);
  const afternoonRain = rainIn(afternoon);
  const eveningRain = rainIn(evening);
  const anyFocusRain = morningRain || noonRain || afternoonRain || eveningRain || rainIn(focusHours);
  const anyThunder = thunderIn(focusHours);
  const morningSunny = sunnyIn(morning);
  const afternoonSunny = sunnyIn(afternoon);
  const hasFog = fogIn(morning) || fogIn(todayHours);

  // Build rain parts list
  const rainPartsBn: string[] = [];
  const rainPartsEn: string[] = [];
  if (morningRain) {
    rainPartsBn.push('সকালে');
    rainPartsEn.push('morning');
  }
  if (noonRain) {
    rainPartsBn.push('দুপুরে');
    rainPartsEn.push('noon');
  }
  if (afternoonRain) {
    rainPartsBn.push('বিকেলে');
    rainPartsEn.push('afternoon');
  }
  if (eveningRain) {
    rainPartsBn.push('সন্ধ্যায়/রাতে');
    rainPartsEn.push('evening/night');
  }

  const joinPartsBn = (parts: string[]) =>
    parts.length <= 1
      ? parts[0] ?? 'দিনের কোনো সময়ে'
      : `${parts.slice(0, -1).join(', ')} ও ${parts[parts.length - 1]}`;
  const joinPartsEn = (parts: string[]) =>
    parts.length <= 1
      ? parts[0] ?? 'later'
      : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;

  if (anyFocusRain || tonightRain) {
    const headline =
      lang === 'bn'
        ? anyThunder
          ? `${dayWordBn} বজ্রসহ বৃষ্টি হতে পারে`
          : `${dayWordBn} বৃষ্টি হবে`
        : anyThunder
          ? `Thunderstorm likely ${dayWordEn.toLowerCase()}`
          : `It will rain ${dayWordEn.toLowerCase()}`;

    let text: string;
    if (lang === 'bn') {
      const rText = rainPartsBn.length > 0 ? joinPartsBn(rainPartsBn) : 'রাতে';
      if (morningSunny && (afternoonRain || eveningRain || noonRain)) {
        text = `${dayWordBn} সকালে রোদ থাকবে, তবে ${rText} বৃষ্টি হতে পারে — ছাতা সাথে রাখুন।`;
      } else if (morningRain && afternoonSunny) {
        text = `${dayWordBn} সকালে বৃষ্টি হতে পারে, বিকেলে রোদ উঠতে পারে।`;
      } else if (rainPartsBn.length >= 3) {
        text = `${dayWordBn} থেমে থেমে সারাদিন বৃষ্টি হতে পারে — ছাতা সাথে রাখুন।`;
      } else {
        text = `${dayWordBn} ${rText} বৃষ্টির সম্ভাবনা আছে — ছাতা সাথে রাখুন।`;
      }
    } else {
      const rText = rainPartsEn.length > 0 ? joinPartsEn(rainPartsEn) : 'tonight';
      if (morningSunny && (afternoonRain || eveningRain || noonRain)) {
        text = `${dayWordEn} morning looks sunny, but rain is likely in the ${rText} — take an umbrella.`;
      } else if (morningRain && afternoonSunny) {
        text = `Rain likely in the ${dayWordEn.toLowerCase()} morning, clearing to sun in the afternoon.`;
      } else {
        text = `Rain likely in the ${rText} — carry an umbrella.`;
      }
    }

    return {
      key: anyThunder ? 'thunderLikely' : 'rainLikely',
      headline,
      text,
      willRain: true,
      isTomorrow: isLateNight
    };
  }

  // DRY DAY ("আজকে বৃষ্টি হবে না" / "আগামীকাল বৃষ্টি হবে না")
  const headline =
    lang === 'bn'
      ? `${dayWordBn} বৃষ্টি হবে না`
      : `No rain ${dayWordEn.toLowerCase()}`;

  const avgCloud =
    focusHours.reduce((s, h) => s + (h.cloudCover ?? 40), 0) / Math.max(1, focusHours.length);
  const hot = focusHours.some((h) => (h.apparentTemp ?? h.temperature ?? 0) >= 36);

  let text: string;
  if (lang === 'bn') {
    if (hasFog && morningSunny) {
      text = `ভোরে হালকা কুয়াশা থাকতে পারে, তবে সকালে রোদ থাকবে।`;
    } else if (hasFog) {
      text = `${dayWordBn} সকালে কুয়াশা থাকতে পারে — চলাচলে সাবধান থাকুন।`;
    } else if (morningSunny && afternoonSunny && hot) {
      text = `${dayWordBn} সকালে রোদ থাকবে এবং দুপুরে ভ্যাপসা গরম পড়বে — পানি সাথে রাখুন।`;
    } else if (morningSunny && afternoonSunny) {
      text = `${dayWordBn} সকালে ও বিকেলে রোদ থাকবে, আকাশ মূলত পরিষ্কার।`;
    } else if (morningSunny) {
      text = `${dayWordBn} সকালে রোদ থাকবে, পরে আংশিক মেঘলা হতে পারে।`;
    } else if (avgCloud < 35) {
      text = `${dayWordBn} আকাশ পরিষ্কার ও শুষ্ক থাকবে।`;
    } else {
      text = `${dayWordBn} আংশিক মেঘলা থাকবে, তবে বৃষ্টির সম্ভাবনা নেই।`;
    }
  } else {
    if (hasFog) {
      text = `Light fog possible early morning, no rain expected.`;
    } else if (morningSunny && afternoonSunny && hot) {
      text = `Sunny morning and hot afternoon — carry water.`;
    } else if (morningSunny && afternoonSunny) {
      text = `Sunny in the morning and afternoon with mostly clear skies.`;
    } else if (morningSunny) {
      text = `Sunny morning, partly cloudy later — staying dry.`;
    } else if (avgCloud < 35) {
      text = `Clear and dry skies ahead.`;
    } else {
      text = `Partly cloudy, but no rain expected.`;
    }
  }

  return {
    key: hot ? 'hotHumid' : avgCloud < 35 ? 'clearDry' : 'partlyCloudy',
    headline,
    text,
    willRain: false,
    isTomorrow: isLateNight
  };
}

export interface QuickAnswerChip {
  id: 'umbrella' | 'crop' | 'mask';
  question: string;
  answer: string;
  status: WindowStatus;
  reason: string;
}

export function buildQuickAnswerChips(
  futureHours: BlendedHour[],
  lang: Lang,
  bengaliNumerals: boolean
): QuickAnswerChip[] {
  const next6 = futureHours.slice(0, 6);
  const next24 = futureHours.slice(0, 24);
  const current = next6[0];

  // 1. Umbrella?
  const rainHit = next6.find(isRainHour);
  const splitHit = next6.find((h) => h.agreement.rainSplit);

  let umbrella: QuickAnswerChip;
  if (rainHit) {
    const time = formatHourLabel(rainHit.time, lang, bengaliNumerals);
    const val =
      rainHit.rainProb !== null
        ? `${formatNumber(rainHit.rainProb, { bengali: bengaliNumerals })}%`
        : `${formatNumber(rainHit.rainVotes, { bengali: bengaliNumerals })}/${formatNumber(rainHit.rainModelCount, { bengali: bengaliNumerals })}`;
    umbrella = {
      id: 'umbrella',
      question: t(lang, 'chips.umbrella'),
      answer: t(lang, 'chips.yes'),
      status: 'AVOID',
      reason: t(lang, 'chips.umbrellaYes', { time, val })
    };
  } else if (splitHit) {
    umbrella = {
      id: 'umbrella',
      question: t(lang, 'chips.umbrella'),
      answer: t(lang, 'chips.maybe'),
      status: 'WAIT',
      reason: t(lang, 'chips.umbrellaMaybe')
    };
  } else {
    umbrella = {
      id: 'umbrella',
      question: t(lang, 'chips.umbrella'),
      answer: t(lang, 'chips.no'),
      status: 'GO',
      reason: t(lang, 'chips.umbrellaNo')
    };
  }

  // 2. Farming / Crop care?
  const hasRainSoon = next24.some(isRainHour);
  const hasFog = next24.some(isFogHour);
  const cropChip = getCropChipLabel(lang, hasRainSoon, hasFog);
  const crop: QuickAnswerChip = {
    id: 'crop',
    ...cropChip
  };

  // 3. Mask?
  const aqi = current?.usAqi ?? null;
  const aqiStr = aqi !== null ? formatNumber(aqi, { bengali: bengaliNumerals }) : '—';
  let mask: QuickAnswerChip;
  if (aqi !== null && aqi > 150) {
    mask = {
      id: 'mask',
      question: t(lang, 'chips.mask'),
      answer: t(lang, 'chips.yes'),
      status: 'AVOID',
      reason: t(lang, 'chips.maskYes', { aqi: aqiStr })
    };
  } else if (aqi !== null && aqi > 100) {
    mask = {
      id: 'mask',
      question: t(lang, 'chips.mask'),
      answer: t(lang, 'chips.maybe'),
      status: 'WAIT',
      reason: t(lang, 'chips.maskMaybe', { aqi: aqiStr })
    };
  } else {
    mask = {
      id: 'mask',
      question: t(lang, 'chips.mask'),
      answer: t(lang, 'chips.no'),
      status: 'GO',
      reason: t(lang, 'chips.maskNo', { aqi: aqiStr })
    };
  }

  return [umbrella, crop, mask];
}
