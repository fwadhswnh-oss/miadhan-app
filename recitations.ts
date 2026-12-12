import { Platform } from 'react-native';
import { suras } from './library';
const folders = ['Alafasy_128kbps', 'Abdul_Basit_Murattal_64kbps', 'Husary_128kbps'];
export const reciters = ['مشاري العفاسي', 'عبد الباسط عبد الصمد', 'محمود خليل الحصري'];
export const audioKey = (voice: number, s: number) => `${voice}-${s}`;
const key = (voice: number, s: number) => 'miethan-recitation-' + audioKey(voice, s);
export function verseURL(s: number, i: number, voice: number) {
  return `https://everyayah.com/data/${folders[voice]}/${String(s).padStart(3, '0')}${String(i).padStart(3, '0')}.mp3`;
}
export async function localVerse(s: number, i: number, voice: number) {
  if (Platform.OS === 'web') {
    const cache = await caches.open(key(voice, s));
    const hit = await cache.match(verseURL(s, i, voice));
    return hit ? URL.createObjectURL(await hit.blob()) : null;
  }
  const { File, Paths } = await import('expo-file-system');
  const file = new File(Paths.document, key(voice, s), i + '.mp3');
  return file.exists && file.size > 0 ? file.uri : null;
}
export async function eraseSurah(s: number, voice: number) {
  if (Platform.OS === 'web') {
    await caches.delete(key(voice, s));
    return;
  }
  const { Directory, Paths } = await import('expo-file-system');
  const folder = new Directory(Paths.document, key(voice, s));
  if (folder.exists) folder.delete();
}
export async function storeSurah(
  s: number,
  voice: number,
  report: (count: number) => void,
  abort: AbortController
) {
  const count = suras[s - 1].count;
  let total = 0,
    progress = 0;
  async function get(i: number) {
    const url = verseURL(s, i, voice);
    const signal = abort.signal;
    if (signal.aborted) throw Error('cancel');
    if (Platform.OS === 'web') {
      const cache = await caches.open(key(voice, s));
      const res = await fetch(url, { signal });
      if (!res.ok || !res.headers.get('Content-Type')?.includes('audio')) throw Error('connection');
      const blob = await res.blob();
      if (!blob.size || signal.aborted) throw Error('cancel');
      total += blob.size;
      await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
    } else {
      const { File, Directory, Paths } = await import('expo-file-system');
      const directory = new Directory(Paths.document, key(voice, s));
      directory.create({ idempotent: true });
      const file = await File.downloadFileAsync(url, new File(directory, i + '.mp3'), {
        idempotent: true,
        signal,
      });
      if (!file.size) throw Error('connection');
      total += file.size;
    }
    if (!signal.aborted) report(++progress);
  }
  try {
    for (let k = 1; k <= count; k += 2) {
      const pending = [get(k)];
      if (k + 1 <= count) pending.push(get(k + 1));
      const done = await Promise.allSettled(pending);
      if (done.some((r) => r.status === 'rejected')) throw Error('connection');
    }
    if (abort.signal.aborted) throw Error('cancel');
    return total;
  } catch (error) {
    await eraseSurah(s, voice).catch(() => {});
    throw error;
  }
}
