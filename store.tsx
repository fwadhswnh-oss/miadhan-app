import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AMMAN, Calc, dayAt } from './astronomy';
export type Saved = { id: string; title: string; body: string };
export type Post = {
  id: string;
  owner: string;
  name: string;
  body: string;
  created_at: string;
  parent: string | null;
};
export type Log = { salat: number[]; dhikr: Record<string, number>; tasbih: number; read: string[] };
export type Plan = {
  start: number;
  duration: number;
  first: number;
  next: number;
  lastCheck: number;
  lastFrom: number;
};
export type State = Calc & {
  plan: Plan | null;
  theme: 'dark' | 'light' | 'auto';
  alarms: boolean[];
  enabled: boolean;
  sound: number;
  before: number;
  adhkarAlarm: boolean;
  asked: boolean;
  hijriOffset: number;
  reciter: number;
  font: number;
  mode: number;
  last: { s: number; i: number } | null;
  marks: Saved[];
  days: Record<string, Log>;
  counts: Record<string, number>;
  phrase: string;
  goal: number;
  name: string;
  posts: Post[];
  hearts: string[];
  cloud: { url: string; key: string } | null;
  ollama: string;
  localAiEndpoint: string;
  localAiModel: string;
  downloaded: Record<string, number>;
};
const initial: State = {
  city: AMMAN,
  plan: null,
  method: 'auto',
  hanafi: false,
  clock24: false,
  offsets: [0, 0, 0, 0, 0, 0],
  theme: 'dark',
  alarms: [true, false, true, true, true, true],
  enabled: Platform.OS !== 'web',
  asked: false,
  sound: 0,
  before: 0,
  adhkarAlarm: false,
  hijriOffset: 0,
  reciter: 0,
  font: 25,
  mode: 0,
  last: null,
  marks: [],
  days: {},
  counts: {},
  phrase: 'سبحان الله',
  goal: 33,
  name: '',
  posts: [],
  hearts: [],
  cloud: null,
  ollama: '',
  localAiEndpoint: '',
  localAiModel: 'Qwen3-1.7B',
  downloaded: {},
};
const night = {
  dark: true,
  bg: '#0b1326',
  card: '#131f37',
  card2: '#192742',
  line: '#273651',
  nav: '#101b31',
  text: '#f5f7ff',
  muted: '#acbad3',
  dim: '#8999b7',
  gold: '#f5c97e',
  fill: '#342e2b',
  mint: '#60d8c5',
  danger: '#ff9396',
  input: '#111e36',
  sky: '#29395a',
};
const light = {
  dark: false,
  bg: '#f3f5fa',
  card: '#ffffff',
  card2: '#e9eef7',
  line: '#d8dfeb',
  nav: '#ffffff',
  text: '#14233f',
  muted: '#526580',
  dim: '#647592',
  gold: '#946111',
  fill: '#f6e9d3',
  mint: '#13796c',
  danger: '#bd3246',
  input: '#fff',
  sky: '#c8d5e9',
};
type Patch = Partial<State> | ((prev: State) => Partial<State>);
type StoreValue = {
  p: State;
  patch: (v: Patch) => void;
  c: typeof night;
  day: number;
  log: Log;
  record: (fn: (l: Log) => Partial<Log>, d?: number) => void;
  notice: string;
  toast: (msg: string) => void;
  toggle: (s: Saved) => void;
};
const Context = createContext<StoreValue>(null!);
export const useApp = () => useContext(Context);
export const blank: Log = { salat: [], dhikr: {}, tasbih: 0, read: [] };
const STORAGE = 'miethan.v1';
export function Store({ children }: { children: React.ReactNode }) {
  const [p, set] = useState<State>(initial);
  const [ready, loaded] = useState(false);
  const [notice, say] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scheme = useColorScheme();
  const now = useTime(30000);
  const day = dayAt(p.city, now);
  const toast = useCallback((msg: string) => {
    clearTimeout(timer.current);
    say(msg);
    timer.current = setTimeout(() => say(''), 2800);
  }, []);
  useEffect(() => {
    AsyncStorage.getItem(STORAGE)
      .then((st) => {
        if (st) set({ ...initial, ...JSON.parse(st) });
      })
      .catch(() => toast('تعذّر استرجاع البيانات على هذا الجهاز'))
      .finally(() => loaded(true));
  }, [toast]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      AsyncStorage.setItem(STORAGE, JSON.stringify(p)).catch(() => toast('تعذّر الحفظ على الجهاز'));
    }, 60);
    return () => clearTimeout(t);
  }, [p, ready, toast]);
  const patch = useCallback(
    (v: Patch) => set((prev) => ({ ...prev, ...(typeof v === 'function' ? v(prev) : v) })),
    []
  );
  const toggle = useCallback(
    (s: Saved) => {
      const had = p.marks.some((r) => r.id === s.id);
      patch((old) => ({ marks: had ? old.marks.filter((r) => r.id !== s.id) : [s, ...old.marks] }));
      toast(had ? 'أُزيل من المحفوظات' : 'تم الحفظ في المحفوظات');
    },
    [p.marks, patch, toast]
  );
  const record = useCallback(
    (fn: (l: Log) => Partial<Log>, d = day) =>
      patch((prev) => {
        const old = prev.days[d] || blank;
        return { days: { ...prev.days, [d]: { ...old, ...fn(old) } } };
      }),
    [day, patch]
  );
  const c = p.theme === 'light' || (p.theme === 'auto' && scheme === 'light') ? light : night;
  if (!ready) return <ActivityIndicator style={{ flex: 1 }} color={c.gold} />;
  return (
    <Context.Provider value={{ p, patch, c, day, log: p.days[day] || blank, record, notice, toast, toggle }}>
      {children}
    </Context.Provider>
  );
}
export function useTime(interval = 1000) {
  const [t, set] = useState(Date.now);
  useEffect(() => {
    const cb = () => set(Date.now());
    const id = setInterval(cb, interval);
    const sub = AppState.addEventListener('change', cb);
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [interval]);
  return t;
}
