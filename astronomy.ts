import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
  Qibla,
} from 'adhan';
export type City = [string, string, number, number, string, string, string];
export const AMMAN: City = ['عمّان', 'الأردن', 31.9552, 35.945, 'Asia/Amman', 'Amman', 'JO'];
export const methods = {
  auto: 'تلقائي حسب البلد',
  Jordan: 'الأوقاف الأردنية',
  MuslimWorldLeague: 'رابطة العالم الإسلامي',
  UmmAlQura: 'جامعة أم القرى',
  Egyptian: 'الهيئة المصرية للمساحة',
  Dubai: 'دبي',
  Kuwait: 'الكويت',
  Qatar: 'قطر',
  NorthAmerica: 'أمريكا الشمالية',
  Turkey: 'تركيا',
  Karachi: 'جامعة كراتشي',
  Singapore: 'سنغافورة',
  MoonsightingCommittee: 'لجنة رؤية الهلال',
};
export type Calc = {
  city: City;
  method: keyof typeof methods;
  hanafi: boolean;
  offsets: number[];
  clock24: boolean;
};
export const prayers = ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
export const slots = [0, 2, 3, 4, 5];
export const keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const auto: Record<string, Exclude<keyof typeof methods, 'auto'>> = {
  JO: 'Jordan',
  SA: 'UmmAlQura',
  KW: 'Kuwait',
  EG: 'Egyptian',
  TR: 'Turkey',
  US: 'NorthAmerica',
  CA: 'NorthAmerica',
  QA: 'Qatar',
  PK: 'Karachi',
  IN: 'Karachi',
  BD: 'Karachi',
  SG: 'Singapore',
  AE: 'Dubai',
};
export function methodFor(p: Calc) {
  return p.method === 'auto' ? auto[p.city[6]] || 'MuslimWorldLeague' : p.method;
}
const dayMs = 86400000;
export function tz(city: City) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: city[4] });
    return city[4];
  } catch {
    return 'UTC';
  }
}
const fmts = new Map<string, Intl.DateTimeFormat>();
function parts(time: number, city: City) {
  if (!fmts.has(city[4]))
    fmts.set(
      city[4],
      new Intl.DateTimeFormat('en-GB', {
        timeZone: tz(city),
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
    );
  const values: Record<string, number> = {};
  for (const { type, value } of fmts.get(city[4])!.formatToParts(new Date(time)))
    if (type !== 'literal') values[type] = Number(value);
  return values;
}
export function dayAt(city: City, ms = Date.now()) {
  const d = parts(ms, city);
  return Math.floor(Date.UTC(d.year, d.month - 1, d.day) / dayMs);
}
export function dateAt(day: number) {
  return new Date(day * dayMs + 12 * 3600000);
}
export const months = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];
export const weekdays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export function week(day: number) {
  return weekdays[dateAt(day).getUTCDay()];
}
export function gregorian(day: number) {
  const d = dateAt(day);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function hijri(day: number) {
  try {
    const format = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    if (format.resolvedOptions().calendar.includes('islamic'))
      return format.format(dateAt(day)).replace(/[\u200f\u200e]/g, '');
  } catch {}
  const jd = day + 2440588;
  const year = Math.floor((30 * (jd - 1948440) + 10646) / 10631);
  const start = (m: number) =>
    (year - 1) * 354 + Math.floor((3 + 11 * year) / 30) + Math.ceil(29.5 * m) + 1948440;
  let month = 0;
  while (month < 11 && start(month + 1) <= jd) month++;
  return `${jd - start(month) + 1} ${['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'][month]} ${year} هـ`;
}
export const pad = (n: number) => ('0' + n).slice(-2);
export function timeStr(ms: number, p: Calc) {
  const { hour, minute } = parts(ms, p.city);
  return {
    t: `${p.clock24 ? pad(hour % 24) : hour % 12 || 12}:${pad(minute)}`,
    period: p.clock24 ? '' : hour % 24 < 12 ? 'ص' : 'م',
  };
}
export function countdown(ms: number) {
  const v = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(v / 3600), Math.floor(v / 60) % 60, v % 60].map(pad).join(':');
}
export function schedule(p: Calc, day: number) {
  const method = methodFor(p);
  const params =
    method === 'Jordan' ? new CalculationParameters('Other', 18, 18) : CalculationMethod[method]();
  if (method === 'Jordan') {
    params.adjustments.maghrib = 5;
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  }
  if (method === 'UmmAlQura' && hijri(day).includes('رمضان')) params.ishaInterval = 120;
  params.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  params.madhab = p.hanafi ? Madhab.Hanafi : Madhab.Shafi;
  keys.forEach((k, i) => (params.adjustments[k] += p.offsets[i] || 0));
  const d = dateAt(day);
  const date = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
  const calc = (lat: number) => new PrayerTimes(new Coordinates(lat, p.city[3]), date, params);
  let times = calc(p.city[2]);
  if (
    !keys.every((k) => Number.isFinite(+times[k])) ||
    (Math.abs(p.city[2]) > 60 && (+times.asr <= +times.dhuhr || +times.asr >= +times.sunset))
  )
    times = calc(Math.sign(p.city[2]) * 58);
  const diff = day - dayAt(p.city, +times.dhuhr);
  return keys.map((k) => Number(times[k]) + dayMs * diff);
}
export function current(p: Calc, day: number, now: number) {
  const times = schedule(p, day);
  const tomorrow = schedule(p, day + 1);
  const items = [...schedule(p, day - 1), ...times, ...tomorrow]
    .map((ms, i) => ({ ms, i: i % 6 }))
    .filter((x) => x.ms > now && x.i !== 1)
    .sort((a, b) => a.ms - b.ms);
  const next = items[0] || { ms: tomorrow[0], i: 0 };
  return { times, next, shown: times.map((t, i) => (i === next.i ? next.ms : t)) };
}
export function direction(city: City) {
  const rad = Math.PI / 180;
  const A = city[2] * rad;
  const B = 21.4225 * rad;
  const dist =
    6371 *
    Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          Math.sin(A) * Math.sin(B) + Math.cos(A) * Math.cos(B) * Math.cos((city[3] - 39.8262) * rad)
        )
      )
    );
  return { deg: Qibla(new Coordinates(city[2], city[3])), km: Math.round(dist) };
}
export function evening(p: Calc, day: number) {
  const start = schedule(p, day)[4];
  const end = schedule(p, day + 1)[0];
  return {
    mid: Math.round((start + end) / 120000) * 60000,
    last: Math.round((start + 2 * end) / 180000) * 60000,
  };
}
export function clockLabel(ms: number, p: Calc) {
  const { t, period } = timeStr(ms, p);
  return [t, period].filter(Boolean).join(' ');
}
export function calendarMonth(value: number, islamic: boolean, offset: number) {
  if (!islamic) {
    const d = dateAt(value);
    const y = d.getUTCFullYear(),
      m = d.getUTCMonth();
    const at = (k: number) => Date.UTC(y, m + k, 1) / dayMs;
    return { first: at(0), end: at(1), prev: at(-1), title: `${months[m]} ${y}` };
  }
  const numberOn = (d: number) => parseInt(hijri(d + offset).trim(), 10) || 1;
  const first = value - numberOn(value) + 1;
  const end = numberOn(first + 29) === 1 ? first + 29 : first + 30;
  return {
    first,
    end,
    prev: first - numberOn(first - 1),
    title: hijri(value + offset).replace(/^\s*\d+\s*/, ''),
  };
}
