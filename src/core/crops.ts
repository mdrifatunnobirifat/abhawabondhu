import type { BlendedHour, DailyModelData, District, Lang } from '../types/weather';
import { medianValue, maxValue } from './blend';
import { getDhakaMonth } from '../i18n/numerals';

export interface CropAdvice {
  seasonBn: string;
  seasonEn: string;
  nextMonthBn: string;
  nextMonthEn: string;
  nextMonthCropsBn: string[];
  nextMonthCropsEn: string[];
  regionalNoteBn: string | null;
  regionalNoteEn: string | null;
  seasonTasksBn: string[];
  seasonTasksEn: string[];
  weatherTipsBn: string[];
  weatherTipsEn: string[];
}

interface MonthEntry {
  seasonBn: string;
  seasonEn: string;
  monthBn: string;
  monthEn: string;
  cropsBn: string[];
  cropsEn: string[];
  tasksBn: string[];
  tasksEn: string[];
}

const MONTHS_BY_NUM: Record<number, MonthEntry> = {
  1: {
    seasonBn: 'রবি মৌসুম (শীত)',
    seasonEn: 'Rabi season (Winter)',
    monthBn: 'জানুয়ারি',
    monthEn: 'January',
    cropsBn: ['বোরো ধান (রোপণ)', 'ভুট্টা', 'মুগডাল', 'তরমুজ ও বাঙ্গি', 'মিষ্টিকুমড়া'],
    cropsEn: ['Boro rice (transplant)', 'Maize', 'Mung bean', 'Watermelon', 'Pumpkin'],
    tasksBn: [
      'বোরো চারা রোপণের জমি তৈরি ও সুষম সার প্রয়োগ করুন।',
      'আলু ও টমেটোতে নাবি ধসা (কুয়াশা-জনিত রোগ) দমনে নজর রাখুন।'
    ],
    tasksEn: [
      'Prepare fields and apply balanced fertilizer for Boro transplanting.',
      'Watch potato and tomato for late blight caused by winter fog.'
    ]
  },
  2: {
    seasonBn: 'রবি শেষ / খরিফ-১ শুরু',
    seasonEn: 'Late Rabi / Early Kharif-1',
    monthBn: 'ফেব্রুয়ারি',
    monthEn: 'February',
    cropsBn: ['পাট (প্রস্তুতি)', 'আউশ ধান (বীজতলা)', 'তিল', 'মুগডাল', 'ঢেঁড়স ও করলা'],
    cropsEn: ['Jute (prep)', 'Aus rice (seedbed)', 'Sesame', 'Mung bean', 'Okra & bitter gourd'],
    tasksBn: [
      'বোরো ধানে হালকা সেচ ধরে রাখুন ও আগাছা পরিষ্কার করুন।',
      'সরিষা, গম ও আলু সময়মতো কেটে সংগ্রহ শুরু করুন।'
    ],
    tasksEn: [
      'Maintain light irrigation and weed Boro rice fields.',
      'Start timely harvesting of mustard, wheat, and potato.'
    ]
  },
  3: {
    seasonBn: 'খরিফ-১ মৌসুম (বসন্ত)',
    seasonEn: 'Kharif-1 (Spring)',
    monthBn: 'মার্চ',
    monthEn: 'March',
    cropsBn: ['পাট (বপন)', 'আউশ ধান', 'চালকুমড়া ও ঝিঙা', 'পটোল', 'তিল'],
    cropsEn: ['Jute (sowing)', 'Aus rice', 'Ash gourd & ridge gourd', 'Pointed gourd', 'Sesame'],
    tasksBn: [
      'খরার সময় গ্রীষ্মকালীন সবজি ও বোরো ধানে নিয়মিত সেচ দিন।',
      'কালবৈশাখী ঝড়ের আগে বাগানের ডালপালা ও সবজির মাচা শক্ত করুন।'
    ],
    tasksEn: [
      'Irrigate summer vegetables and Boro rice regularly during dry spells.',
      'Reinforce vegetable trellises and orchard trees ahead of Kalbaishakhi storms.'
    ]
  },
  4: {
    seasonBn: 'খরিফ-১ মৌসুম (গ্রীষ্ম)',
    seasonEn: 'Kharif-1 (Summer)',
    monthBn: 'এপ্রিল',
    monthEn: 'April',
    cropsBn: ['আউশ ধান (রোপণ)', 'পাট', 'পুঁইশাক ও ডাঁটা', 'শসা', 'বরবটি'],
    cropsEn: ['Aus rice (transplant)', 'Jute', 'Malabar spinach & amaranth', 'Cucumber', 'Yardlong bean'],
    tasksBn: [
      'বোরো ধান ৮০% পাকলে দ্রুত কেটে নিন — শিলাবৃষ্টি/ঝড়ের ঝুঁকি থাকে।',
      'তীব্র রোদে সকাল বা বিকেলে সেচ দিন, দুপুরে স্প্রে এড়িয়ে চলুন।'
    ],
    tasksEn: [
      'Harvest Boro rice promptly at 80% maturity to beat storms and hail.',
      'Irrigate in early morning or late afternoon; avoid midday spraying.'
    ]
  },
  5: {
    seasonBn: 'প্রাক-বর্ষা / খরিফ-১',
    seasonEn: 'Pre-monsoon / Kharif-1',
    monthBn: 'মে',
    monthEn: 'May',
    cropsBn: ['রোপা আমন (বীজতলা প্রস্তুতি)', 'বর্ষাকালীন বেগুন ও মরিচ', 'কচু', 'পেঁপে'],
    cropsEn: ['Aman rice (seedbed prep)', 'Monsoon brinjal & chili', 'Taro', 'Papaya'],
    tasksBn: [
      'সবজি ও পাটের জমিতে পানি নিষ্কাশনের নালা পরিষ্কার রাখুন।',
      'আম ও লিচু বাগানে ঝড়-পরবর্তী পড়ে যাওয়া ফল দ্রুত সংগ্রহ করুন।'
    ],
    tasksEn: [
      'Clear drainage channels in vegetable and jute plots.',
      'Gather wind-fallen mangoes and lychees quickly after storms.'
    ]
  },
  6: {
    seasonBn: 'খরিফ-২ মৌসুম (বর্ষা)',
    seasonEn: 'Kharif-2 (Monsoon)',
    monthBn: 'জুন',
    monthEn: 'June',
    cropsBn: ['রোপা আমন ধান (বীজতলা)', 'ধুন্দল ও চিচিঙ্গা', 'লাউ (আগাম)', 'কলা'],
    cropsEn: ['Aman rice (seedbed)', 'Sponge & snake gourd', 'Early bottle gourd', 'Banana'],
    tasksBn: [
      'আমন বীজতলা উঁচু জমিতে করুন যাতে জলাবদ্ধতায় নষ্ট না হয়।',
      'বৃষ্টির দিনে সার ও কীটনাশক প্রয়োগ স্থগিত রাখুন।'
    ],
    tasksEn: [
      'Raise Aman seedbeds on higher ground to prevent waterlogging.',
      'Hold off on fertilizer and pesticide spraying during rain.'
    ]
  },
  7: {
    seasonBn: 'খরিফ-২ মৌসুম (বর্ষা)',
    seasonEn: 'Kharif-2 (Monsoon)',
    monthBn: 'জুলাই',
    monthEn: 'July',
    cropsBn: ['রোপা আমন ধান (রোপণ)', 'পাট কাটা ও জাগ দেওয়া', 'আগাম বাঁধাকপি/ফুলকপি (বীজতলা)'],
    cropsEn: ['Aman rice (transplant)', 'Jute harvest & retting', 'Early cabbage/cauliflower (seedbed)'],
    tasksBn: [
      'বর্ষার পানিতে সময়মতো আমন চারা রোপণ সম্পন্ন করুন।',
      'বন্যার ঝুঁকি থাকা এলাকায় উঁচু স্থানে গবাদিপশু ও বীজ সংরক্ষণ করুন।'
    ],
    tasksEn: [
      'Complete Aman rice transplanting while monsoon moisture is ideal.',
      'Move seeds and livestock to raised ground in flood-prone zones.'
    ]
  },
  8: {
    seasonBn: 'খরিফ-২ মৌসুম (ভাদ্র)',
    seasonEn: 'Kharif-2 (Late monsoon)',
    monthBn: 'আগস্ট',
    monthEn: 'August',
    cropsBn: ['আগাম শীতকালীন সবজি', 'মুলা ও পালংশাক', 'শিম', 'লাউ ও টমেটো (আগাম)'],
    cropsEn: ['Early winter veggies', 'Radish & spinach', 'Country bean', 'Early bottle gourd & tomato'],
    tasksBn: [
      'আমন ধানে আগাছা পরিষ্কার ও উপরি সার প্রয়োগের সময়সূচি মানুন।',
      'মাজরা ও বাদামি গাছফড়িং পোকার আক্রমণ নিয়মিত পর্যবেক্ষণ করুন।'
    ],
    tasksEn: [
      'Weed Aman rice and follow top-dressing fertilizer timing.',
      'Monitor regularly for stem borer and brown planthopper.'
    ]
  },
  9: {
    seasonBn: 'শরৎ / রবি প্রস্তুতি',
    seasonEn: 'Autumn / Pre-Rabi',
    monthBn: 'সেপ্টেম্বর',
    monthEn: 'September',
    cropsBn: ['আগাম আলু', 'ফুলকপি ও বাঁধাকপি', 'গাজর ও টমেটো', 'লালশাক ও পালং'],
    cropsEn: ['Early potato', 'Cauliflower & cabbage', 'Carrot & tomato', 'Red amaranth & spinach'],
    tasksBn: [
      'রবি মৌসুমের ভালো বীজ সংগ্রহ ও জমি প্রস্তুতির পরিকল্পনা করুন।',
      'বৃষ্টির পরপরই সবজি ক্ষেতে জমে থাকা পানি বের করে দিন।'
    ],
    tasksEn: [
      'Source quality Rabi seeds and plan field preparation.',
      'Drain standing water from vegetable plots promptly after rain.'
    ]
  },
  10: {
    seasonBn: 'রবি মৌসুম শুরু',
    seasonEn: 'Early Rabi season',
    monthBn: 'অক্টোবর',
    monthEn: 'October',
    cropsBn: ['সরিষা', 'আলু', 'পেঁয়াজ ও রসুন', 'মসুর ডাল', 'গম (প্রস্তুতি)'],
    cropsEn: ['Mustard', 'Potato', 'Onion & garlic', 'Lentil', 'Wheat (prep)'],
    tasksBn: [
      'আমনের পানি বের করে দিয়ে জমি শুকাতে দিন।',
      'রস-কষ যুক্ত মাটিতে আগাম সরিষা ও ডাল বপন শুরু করুন।'
    ],
    tasksEn: [
      'Drain Aman fields to help soil firm up for harvest.',
      'Begin early mustard and pulse sowing where soil moisture permits.'
    ]
  },
  11: {
    seasonBn: 'রবি মৌসুম (হেমন্ত)',
    seasonEn: 'Rabi season (Late autumn)',
    monthBn: 'নভেম্বর',
    monthEn: 'November',
    cropsBn: ['গম', 'আলু', 'ভুট্টা', 'মসুর ও ছোলা', 'সরিষা', 'বোরো (বীজতলা)'],
    cropsEn: ['Wheat', 'Potato', 'Maize', 'Lentil & chickpea', 'Mustard', 'Boro (seedbed)'],
    tasksBn: [
      'রোপা আমন ধান কেটে দ্রুত রবি ফসল (গম, সরিষা, আলু) বপন করুন।',
      'শীতের শুরুতে বোরো ধানের বীজতলা তৈরি শুরু করুন।'
    ],
    tasksEn: [
      'Harvest Aman promptly and sow wheat, mustard, or potato.',
      'Start preparing Boro rice seedbeds as winter begins.'
    ]
  },
  12: {
    seasonBn: 'রবি মৌসুম (শীত)',
    seasonEn: 'Rabi season (Winter)',
    monthBn: 'ডিসেম্বর',
    monthEn: 'December',
    cropsBn: ['বোরো ধান (চারা রোপণ)', 'ভুট্টা', 'মুগডাল', 'পেঁয়াজ', 'শীতকালীন সবজি'],
    cropsEn: ['Boro rice (transplant)', 'Maize', 'Mung bean', 'Onion', 'Winter vegetables'],
    tasksBn: [
      'কুয়াশা ও তীব্র শীতে বোরো বীজতলা পলিথিন দিয়ে ঢেকে ও রাতে পানি রেখে রক্ষা করুন।',
      'আলু, সরিষা ও টমেটোতে ছত্রাকজনিত রোগ ও সেচের সময় ঠিক রাখুন।'
    ],
    tasksEn: [
      'Protect Boro seedbeds during cold fog with night water retention or polythene covers.',
      'Manage irrigation and watch for fungal blight in potato, mustard, and tomato.'
    ]
  }
};

const BARIND_DISTRICTS = new Set(['naogaon', 'rajshahi', 'chapainawabganj', 'joypurhat', 'natore']);
const HAOR_DISTRICTS = new Set(['sunamganj', 'sylhet', 'habiganj', 'moulvibazar', 'kishoreganj', 'netrokona']);
const COASTAL_DISTRICTS = new Set(['coxs-bazar', 'barguna', 'bhola', 'patuakhali', 'pirojpur', 'jhalokati', 'barishal', 'satkhira', 'bagerhat', 'khulna', 'lakshmipur', 'noakhali']);
const HILL_DISTRICTS = new Set(['rangamati', 'bandarban', 'khagrachhari']);

function getRegionalNote(
  district: District,
  month: number
): { bn: string | null; en: string | null } {
  if (BARIND_DISTRICTS.has(district.id)) {
    if (month >= 11 || month <= 2) {
      return {
        bn: `${district.bn} বরেন্দ্র অঞ্চলে এখন কম পানির ফসল (গম, সরিষা, ভুট্টা, আলু) ও আম বাগানের পরিচর্যা খুবই লাভজনক।`,
        en: `In the Barind tract (${district.en}), low-water crops (wheat, mustard, maize, potato) and mango orchard care do best now.`
      };
    }
    if (month >= 3 && month <= 5) {
      return {
        bn: `${district.bn} এলাকায় আমের গুটি/পাকা মৌসুম — কালবৈশাখী ও খরায় বাগানে সেচ ও সুরক্ষা নিশ্চিত করুন।`,
        en: `Mango season in ${district.en} — prioritize irrigation and storm protection during Kalbaishakhi.`
      };
    }
    return {
      bn: `${district.bn} বরেন্দ্র এলাকায় বৃষ্টিনির্ভর রোপা আমন ধান ও আগাম রবি সবজির জন্য খাল/পুকুরের পানি সংরক্ষণ করুন।`,
      en: `Conserve surface water in ponds/canals for Aman rice and early Rabi vegetables in ${district.en}.`
    };
  }

  if (HAOR_DISTRICTS.has(district.id)) {
    if (month >= 3 && month <= 5) {
      return {
        bn: `${district.bn} হাওর এলাকায় আকস্মিক পাহাড়ি ঢলের ঝুঁকি থাকে — বোরো ধান ৮০% পাকলেই দ্রুত কেটে নিন।`,
        en: `Flash-flood risk in ${district.en} haor zone — harvest Boro rice promptly at 80% maturity.`
      };
    }
    if (month >= 11 || month <= 2) {
      return {
        bn: `${district.bn} হাওরে বোরো ধানের মূল মৌসুম — স্বল্পমেয়াদি ও ঠান্ডা-সহনশীল জাত বেছে নিন।`,
        en: `Peak Boro rice season in ${district.en} haor — prefer short-duration, cold-tolerant varieties.`
      };
    }
    return {
      bn: `${district.bn} হাওর এলাকায় বর্ষায় উঁচু ভিটায় শাকসবজি ও নৌ-যাতায়াত-বান্ধব চাষের ওপর জোর দিন।`,
      en: `Focus on raised-bed homestead vegetables during monsoon in ${district.en}.`
    };
  }

  if (COASTAL_DISTRICTS.has(district.id)) {
    if (month >= 12 || month <= 3) {
      return {
        bn: `${district.bn} উপকূলীয় এলাকায় রবি মৌসুমে লবণাক্ততা-সহনশীল মুগডাল, তরমুজ, সূর্যমুখী ও ভুট্টা ভালো ফলন দেয়।`,
        en: `Salinity-tolerant mung bean, watermelon, sunflower, and maize thrive in ${district.en} during winter/dry months.`
      };
    }
    return {
      bn: `${district.bn} উপকূলে ঝড় ও জোয়ারের সতর্কতা মেনে চলুন এবং বেড়িবাঁধ-সংলগ্ন জমিতে নিষ্কাশন ঠিক রাখুন।`,
      en: `Monitor storm/tidal alerts in ${district.en} and keep drainage clear near embankments.`
    };
  }

  if (HILL_DISTRICTS.has(district.id)) {
    return {
      bn: `${district.bn} পাহাড়ি এলাকায় আদা, হলুদ, আনারস, কলা ও ফলদ বাগান এবং ঢালু জমিতে পানি নিষ্কাশনে নজর দিন।`,
      en: `Ginger, turmeric, pineapple, banana, and hillside orchards thrive in ${district.en} — watch slope drainage.`
    };
  }

  if (district.division === 'rangpur') {
    return {
      bn: `${district.bn} অঞ্চলে শীতকালে আলু, ভুট্টা, গম ও শাকসবজিতে কুয়াশা-জনিত রোগ থেকে সুরক্ষা নিন।`,
      en: `Protect potato, maize, wheat, and winter vegetables from fog-related blight in ${district.en}.`
    };
  }

  if (district.division === 'mymensingh' || district.division === 'dhaka') {
    return {
      bn: `${district.bn} এলাকায় শাকসবজি, ধান ও মৌসুমি ফল চাষে জৈব সার ও সেচ-নিষ্কাশনের ভারসাম্য রাখুন।`,
      en: `Balance organic inputs and irrigation/drainage for rice, vegetables, and seasonal fruits in ${district.en}.`
    };
  }

  return { bn: null, en: null };
}

export function getCropAdvice(
  district: District,
  futureHours: BlendedHour[],
  daily: DailyModelData[],
  currentMonth: number = getDhakaMonth()
): CropAdvice {
  const safeMonth = currentMonth >= 1 && currentMonth <= 12 ? currentMonth : 12;
  const nextMonth = (safeMonth % 12) + 1;
  const curr = MONTHS_BY_NUM[safeMonth];
  const next = MONTHS_BY_NUM[nextMonth];
  const regional = getRegionalNote(district, safeMonth);

  const next72 = futureHours.slice(0, 72);
  const rain3d = daily
    .slice(0, 3)
    .reduce((sum, d) => sum + (medianValue(d.precipitation_sum) ?? 0), 0);
  const maxTemp3d = Math.max(
    -99,
    ...daily.slice(0, 3).map((d) => maxValue(d.temperature_2m_max) ?? -99)
  );
  const hasFog = next72.some(
    (h) => (h.visibility ?? 9999) < 1200 || h.weatherCode === 45 || h.weatherCode === 48
  );
  const hasColdNight = next72.some((h) => (h.temperature ?? 25) <= 13);
  const hasRainSoon = next72.some(
    (h) => (h.precipitationMm ?? 0) >= 0.5 || (h.rainProb ?? 0) >= 55
  );
  const hasStrongWind = next72.some((h) => (h.windGusts ?? 0) >= 40);

  const weatherTipsBn: string[] = [];
  const weatherTipsEn: string[] = [];

  if (hasRainSoon || rain3d >= 5) {
    weatherTipsBn.push(
      'আগামী ৩ দিনে বৃষ্টির সম্ভাবনা আছে — কীটনাশক/ছত্রাকনাশক স্প্রে ও ফসল শুকানো স্থগিত রাখুন।'
    );
    weatherTipsEn.push(
      'Rain is possible in the next 3 days — postpone spraying and crop drying.'
    );
  } else {
    weatherTipsBn.push(
      'আগামী ৩ দিন শুষ্ক থাকবে — সার প্রয়োগ, স্প্রে ও ফসল সংগ্রহের জন্য ভালো সময়।'
    );
    weatherTipsEn.push(
      'Next 3 days look dry — good window for fertilizing, spraying, and harvesting.'
    );
  }

  if (hasFog || hasColdNight) {
    weatherTipsBn.push(
      'রাতে ঠান্ডা/কুয়াশা থাকবে — বোরো বীজতলা, আলু ও টমেটো ক্ষেতে নাবি ধসার সতর্কতা নিন।'
    );
    weatherTipsEn.push(
      'Cool/foggy nights ahead — protect Boro seedbeds and watch potato/tomato for late blight.'
    );
  }

  if (maxTemp3d >= 35) {
    weatherTipsBn.push(
      'দিনের তাপমাত্রা বেশি — ফসলে সকাল বা বিকেলে হালকা সেচ দিন।'
    );
    weatherTipsEn.push(
      'High daytime heat — irrigate lightly in the early morning or late afternoon.'
    );
  }

  if (hasStrongWind) {
    weatherTipsBn.push(
      'দমকা হাওয়ার ঝুঁকি আছে — সবজির মাচা, কলা ও ফল গাছ বেঁধে সুরক্ষিত রাখুন।'
    );
    weatherTipsEn.push(
      'Gusty winds expected — support vegetable trellises, banana, and fruit trees.'
    );
  }

  return {
    seasonBn: curr.seasonBn,
    seasonEn: curr.seasonEn,
    nextMonthBn: next.monthBn,
    nextMonthEn: next.monthEn,
    nextMonthCropsBn: next.cropsBn,
    nextMonthCropsEn: next.cropsEn,
    regionalNoteBn: regional.bn,
    regionalNoteEn: regional.en,
    seasonTasksBn: curr.tasksBn,
    seasonTasksEn: curr.tasksEn,
    weatherTipsBn,
    weatherTipsEn
  };
}

export function getCropChipLabel(lang: Lang, hasRainSoon: boolean, hasFog: boolean): {
  question: string;
  answer: string;
  reason: string;
  status: 'GO' | 'WAIT' | 'AVOID';
} {
  if (hasRainSoon) {
    return {
      question: lang === 'bn' ? 'স্প্রে / শুকানো?' : 'Spray / Dry?',
      answer: lang === 'bn' ? 'না' : 'No',
      reason:
        lang === 'bn'
          ? 'বৃষ্টির ঝুঁকি আছে — স্প্রে স্থগিত রাখুন'
          : 'Rain risk — postpone spraying',
      status: 'AVOID'
    };
  }
  if (hasFog) {
    return {
      question: lang === 'bn' ? 'ফসলের যত্ন?' : 'Crop care?',
      answer: lang === 'bn' ? 'সাবধান' : 'Watch',
      reason:
        lang === 'bn'
          ? 'কুয়াশা আছে — আলু ও বীজতলা দেখুন'
          : 'Foggy — watch potato & seedbeds',
      status: 'WAIT'
    };
  }
  return {
    question: lang === 'bn' ? 'মাঠের কাজ?' : 'Farm work?',
    answer: lang === 'bn' ? 'ভালো' : 'Good',
    reason:
      lang === 'bn'
        ? 'শুষ্ক আবহাওয়া — সেচ ও পরিচর্যার সেরা সময়'
        : 'Dry weather — ideal for fieldwork',
    status: 'GO'
  };
}
