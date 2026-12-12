import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { gunzipSync, strFromU8, unzipSync } from 'fflate';
import { City } from './astronomy';
import type { Saved } from './store';
export const suras: {
  n: number;
  title: string;
  count: number;
  en: string;
  type: string;
  page: number;
  juz: number;
  start: number;
}[] = require('../assets/library/suras.json');
export const parts: number[][] = require('../assets/library/juz.json');
export const duas: {
  title: string;
  group: number;
  id: number;
  items: { text: string; ref: string; count: number }[];
}[] = require('../assets/library/duas.json');
const daily: { s: number; i: number; t: string }[] = require('../assets/library/daily.json');
const quotes: {
  id: string;
  title: string;
  src: string;
  grade: string;
}[] = require('../assets/library/quotes.json');
export const verseOf = (day: number) => daily[(day + 21) % daily.length];
export const quoteOf = (day: number) => quotes[(day + 5) % quotes.length];
export const verseName = (s: number, i: number) => `سورة ${suras[s - 1].title} · الآية ${i}`;
export function verseMark(s: number, i: number, body: string): Saved {
  return { id: `q${s}:${i}`, title: verseName(s, i), body };
}
export const modes = ['الآيات', 'الميسّر', 'الجلالين', 'English', 'Français'];
export const books: Record<string, string> = {
  e: 'موسوعة الأحاديث النبوية',
  m: 'صحيح مسلم',
  b: 'صحيح البخاري',
};
export function digits(s: string) {
  return s.replace(/[٠-٩]/g, (v) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(v)));
}
export const arabic = (n: number) => String(n).replace(/[0-9]/g, (v) => '٠١٢٣٤٥٦٧٨٩'[+v]);
export const norm = (s: string) =>
  digits(s.toLowerCase())
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200b-\u200f]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
export const has = (s: string, q: string) =>
  norm(q)
    .split(' ')
    .every((w) => s.includes(w));
export function openSaved(nav: any, id: string) {
  const [s, i] = id.slice(1).split(':').map(Number);
  if (id[0] === 'q') nav.push('Reader', { s, i });
  else if (id[0] === 'd') nav.push('DhikrReader', { s, i });
  else nav.push('Hadith', { id });
}
export function memo<T>(loader: () => Promise<T>) {
  let pending: Promise<T> | undefined;
  return () =>
    pending ||
    (pending = loader().catch((err) => {
      pending = undefined;
      throw err;
    }));
}
export async function bytes(module: number) {
  const file = Asset.fromModule(module);
  if (Platform.OS === 'web') {
    const res = await fetch(file.uri);
    if (!res.ok) throw Error('asset');
    return new Uint8Array(await res.arrayBuffer());
  }
  await file.downloadAsync();
  const { File } = await import('expo-file-system');
  return new File(file.localUri || file.uri).bytes();
}
export async function unpack<T>(module: number): Promise<T> {
  const data = await bytes(module);
  return JSON.parse(strFromU8(gunzipSync(data)));
}
export type Verse = [string, string, string, string, string, number, number, string];
export const loadQuran = memo(() => unpack<Verse[][]>(require('../assets/library/quran.db')));
export type HIndex = [string, string, string, string, string, boolean];
export const loadIndex = memo(() => unpack<HIndex[]>(require('../assets/library/hadindex.db')));
export const loadCities = memo(async () => {
  const cities = await unpack<City[]>(require('../assets/library/cities.db'));
  return cities.map((city) => ({ city, search: norm(`${city[0]} ${city[5]} ${city[1]} ${city[6]}`) }));
});
export const loadEnc = memo(() =>
  unpack<{
    rows: string[][];
    extra: Record<string, [string, string, string[]]>;
    info: string;
    categories: [string, string, number][];
  }>(require('../assets/library/hadeethenc.db'))
);
const bukhari = memo(() => bytes(require('../assets/library/buk.zip')));
const muslim = memo(() => bytes(require('../assets/library/mus.zip')));
export type HadithDoc = {
  title: string;
  source: string;
  text: string;
  explanation: string;
  ref: string;
  grade?: string;
  more?: string;
  words?: string;
  url?: string;
  category?: string;
};
export async function hadith(id: string): Promise<HadithDoc> {
  const n = id.slice(1),
    book = id[0];
  if (book === 'e') {
    const data = await loadEnc();
    const r = data.rows.find((v) => v[0] === n)!;
    const extra = data.extra[n];
    return {
      title: r[1],
      source: r[7],
      text: r[2],
      explanation: r[3],
      ref: extra?.[0],
      grade: r[6],
      more: r[5],
      words: r[4],
      url: r[8],
      category: extra?.[2]
        .map((i) => data.categories.find((x) => x[0] === i)?.[1])
        .filter(Boolean)
        .join(' · '),
    };
  }
  const key = String(Math.floor((+n - 1) / 100));
  const zip = await (book === 'b' ? bukhari() : muslim());
  const compressed = unzipSync(zip, { filter: (value) => value.name === key });
  const [text, explanation] = JSON.parse(strFromU8(compressed[key]))[n];
  return {
    title: `${books[book]} · ${n}`,
    source: books[book],
    text,
    explanation,
    ref: 'Open Hadith Data · الترقيم بحسب قاعدة البيانات، وقد يختلف عن ترقيم الطبعات الأخرى.',
  };
}
export function useResource<T>(loader: () => Promise<T>) {
  const [request, set] = useState<{ source: () => Promise<T>; value: T | null; failed: boolean } | null>(
    null
  );
  const [version, reload] = useState(0);
  useEffect(() => {
    let live = true;
    loader().then(
      (value) => {
        if (live) set({ source: loader, value, failed: false });
      },
      () => {
        if (live) set({ source: loader, value: null, failed: true });
      }
    );
    return () => {
      live = false;
    };
  }, [loader, version]);
  return {
    value: request?.source === loader ? request.value : null,
    failed: request?.source === loader && request.failed,
    retry: () => {
      set(null);
      reload((a) => a + 1);
    },
  };
}
export function useDebounced<T>(s: T, delay = 170) {
  const [value, set] = useState(s);
  useEffect(() => {
    const t = setTimeout(() => set(s), delay);
    return () => clearTimeout(t);
  }, [s, delay]);
  return value;
}
