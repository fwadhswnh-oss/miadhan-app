import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
const STORE = 'miethan-local-books-v1';
type WebPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
let pending: WebPrompt | null = null;
let linked = false;
export function installWeb() {
  if (Platform.OS !== 'web' || linked) return;
  linked = true;
  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = '/manifest.webmanifest';
  document.head.appendChild(manifest);
  const logo = document.createElement('link');
  logo.rel = 'apple-touch-icon';
  logo.href = '/miethan-192.png';
  document.head.appendChild(logo);
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pending = e as WebPrompt;
  });
  window.addEventListener('appinstalled', () => {
    pending = null;
  });
}
export function canPrompt() {
  return !!pending;
}
export function standalone() {
  return (
    Platform.OS === 'web' &&
    (window.matchMedia('(display-mode: standalone)').matches || !!(navigator as any).standalone)
  );
}
export async function promptInstall() {
  if (!pending) return false;
  const install = pending;
  pending = null;
  await install.prompt();
  const answer = await install.userChoice;
  return answer.outcome === 'accepted';
}
function sources() {
  const data = [
    require('../assets/library/buk.zip'),
    require('../assets/library/mus.zip'),
    require('../assets/library/hadeethenc.db'),
    require('../assets/library/hadindex.db'),
    require('../assets/library/quran.db'),
    require('../assets/library/maani.db'),
    require('../assets/library/cities.db'),
    require('../assets/audio/adhan.mp3'),
    require('../assets/audio/adhan2.mp3'),
    require('../assets/audio/f1.mp3'),
    require('../assets/audio/f2.mp3'),
    require('../assets/audio/f3.mp3'),
    require('../assets/audio/f4.mp3'),
    require('../assets/audio/f5.mp3'),
    require('../assets/audio/f6.mp3'),
    require('../assets/audio/f7.mp3'),
    require('../assets/art/mark.png'),
    require('../assets/art/word.png'),
    require('../assets/art/twilight.jpg'),
    require('../assets/art/qibla.png'),
    require('../assets/art/dua.png'),
    require('../assets/art/books.png'),
    require('../assets/art/ai.png'),
    require('../assets/art/tasbih.png'),
    require('../assets/art/arabesque.png'),
    require('../assets/art/sun.png'),
    require('../assets/art/moon.png'),
    require('../assets/art/read.png'),
    require('../assets/art/hafs.ttf'),
  ];
  const urls = [
    '/manifest.webmanifest',
    '/miethan-192.png',
    '/miethan-512.png',
    '/miethan-maskable.png',
    '/favicon.ico',
    ...data.map((v) => Asset.fromModule(v).uri),
    ...Array.from(document.scripts).map((el) => el.src),
    ...performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter(
        (uri) =>
          uri.startsWith(location.origin + '/assets/') || uri.startsWith(location.origin + '/_expo/static/')
      ),
  ];
  return Array.from(
    new Set(
      urls
        .filter(Boolean)
        .map((x) => new URL(x, location.origin).href)
        .filter((x) => x.startsWith(location.origin + '/'))
    )
  );
}
function mainScript() {
  return Array.from(document.scripts).find((s) => s.src.includes('/_expo/static/js/'))?.src || '';
}
export async function readyOffline() {
  try {
    return !!mainScript() && localStorage.getItem(STORE) === mainScript() && (await caches.has(STORE));
  } catch {
    return false;
  }
}
export async function cacheApp(progress: (v: number) => void) {
  if (!('serviceWorker' in navigator) || !('caches' in window)) throw Error('unsupported');
  await navigator.serviceWorker.register('/miethan-worker.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  const shell = await fetch('/', { cache: 'reload' });
  if (!shell.ok) throw Error('network');
  const store = await caches.open(STORE);
  const all = sources();
  let complete = 0;
  for (let i = 0; i < all.length; i += 4) {
    await Promise.all(
      all.slice(i, i + 4).map(async (url) => {
        if (!(await store.match(url)) || !url.includes('/assets/')) {
          const data = await fetch(url);
          if (!data.ok || data.status !== 200) throw Error('network');
          await store.put(url, data);
        }
        progress(Math.floor((100 * ++complete) / (all.length + 1)));
      })
    );
  }
  await store.put('/', shell);
  progress(100);
  localStorage.setItem(STORE, mainScript());
}
