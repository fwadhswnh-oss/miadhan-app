import { useEffect, useEffectEvent, useMemo } from 'react';
import { AppState, Platform } from 'react-native';
import { State, useApp } from './store';
import { dayAt, prayers, schedule } from './astronomy';
import { useSound } from '../components/Audio';
const native = () => import('expo-notifications');
const soundFiles = ['call.wav', 'call2.wav', 'default', null];
const channels = ['miethan-adhan', 'miethan-adhan2', 'miethan-tone', 'miethan-quiet'];
let initialized = false;
async function init() {
  if (initialized) return;
  const n = await native();
  if (Platform.OS === 'android')
    await Promise.all(
      channels.map((key, k) =>
        n.setNotificationChannelAsync(key, {
          name: ['الأذان الأول', 'الأذان الثاني', 'التذكيرات', 'تنبيهات صامتة'][k],
          importance: n.AndroidImportance.MAX,
          sound: soundFiles[k],
          enableVibrate: true,
          vibrationPattern: [0, 220, 200, 220],
        })
      )
    );
  n.setNotificationHandler({
    handleNotification: async (notification) => ({
      shouldPlaySound:
        !notification.request.content.data?.full && notification.request.content.data?.silent !== true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldSetBadge: false,
    }),
  });
  initialized = true;
}
export async function permission(ask = false) {
  if (Platform.OS === 'web') {
    if (typeof Notification === 'undefined') return 'unsupported';
    try {
      return ask ? await Notification.requestPermission() : Notification.permission;
    } catch {
      return 'unsupported';
    }
  }
  try {
    await init();
    const n = await native();
    const response = ask ? await n.requestPermissionsAsync() : await n.getPermissionsAsync();
    return response.granted ? 'granted' : response.status;
  } catch {
    return 'unsupported';
  }
}
function events(
  p: Pick<
    State,
    'city' | 'method' | 'offsets' | 'hanafi' | 'clock24' | 'before' | 'alarms' | 'sound' | 'adhkarAlarm'
  >,
  day: number,
  count: number
) {
  const entries: { ms: number; title: string; body: string; sound: number }[] = [];
  for (let i = 0; i < count; i++) {
    const times = schedule(p, day + i);
    times.forEach((ms, k) => {
      if (!p.alarms[k]) return;
      if (p.before > 0)
        entries.push({
          ms: ms - p.before * 60000,
          title: `يتبقى ${p.before} ${p.before <= 10 ? 'دقائق' : 'دقيقة'} على ${prayers[k]}`,
          body: p.city[0],
          sound: p.sound === 3 ? 3 : 2,
        });
      entries.push({
        ms,
        title: k === 1 ? 'حان وقت الشروق' : `حان وقت صلاة ${prayers[k]}`,
        body: `${p.city[0]}، ${p.city[1]}`,
        sound: k === 1 && p.sound !== 3 ? 2 : p.sound,
      });
    });
    if (p.adhkarAlarm)
      [0, 4].forEach((k) =>
        entries.push({
          ms: times[k] + 20 * 60000,
          title: k === 0 ? 'حان وقت أذكار الصباح' : 'حان وقت أذكار المساء',
          body: 'اذكر الله مع مِئذان',
          sound: p.sound === 3 ? 3 : 2,
        })
      );
  }
  return entries.sort((a, b) => a.ms - b.ms);
}
async function showWeb(title: string, body: string, silent: boolean) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const opts = { body, silent, icon: '/miethan-192.png' };
    if ('serviceWorker' in navigator) {
      const sw = await navigator.serviceWorker.getRegistration();
      if (sw?.active) {
        await sw.showNotification(title, opts);
        return;
      }
    }
    new Notification(title, opts);
  } catch {
    return;
  }
}
let jobs = Promise.resolve();
export function Reminders() {
  const { p: state, patch, day, toast } = useApp();
  const { call } = useSound();
  const onCall = useEffectEvent((i: number) => call(i));
  const { city, enabled, alarms, method, hanafi, before, adhkarAlarm, sound, offsets, asked, clock24 } =
    state;
  const p = useMemo(
    () => ({ city, enabled, alarms, method, hanafi, before, adhkarAlarm, sound, offsets, asked, clock24 }),
    [city, enabled, alarms, method, hanafi, before, adhkarAlarm, sound, offsets, asked, clock24]
  );
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!asked) permission(true).then((status) => patch({ asked: true, enabled: status === 'granted' }));
    else init().catch(() => {});
    let cancelled = false;
    let listener: { remove: () => void } | undefined;
    native()
      .then((n) => {
        if (!cancelled)
          listener = n.addNotificationReceivedListener((event) => {
            const data = event.request.content.data;
            if (AppState.currentState === 'active' && data?.full) onCall(Number(data.voice));
          });
      })
      .catch(() => toast('تعذّر تشغيل الإشعارات على هذا الجهاز'));
    return () => {
      cancelled = true;
      listener?.remove();
    };
  }, [asked, patch, toast]);
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (!p.enabled) return;
      const alarms = events(p, day, 2);
      let then = Date.now();
      const t = setInterval(() => {
        const now = Date.now();
        for (const a of alarms) {
          if (a.ms <= then || a.ms > now || now - a.ms > 60000) continue;
          if (a.sound < 2) onCall(a.sound);
          toast(a.title);
          void showWeb(a.title, a.body, a.sound !== 2);
        }
        then = now;
      }, 1000);
      return () => clearInterval(t);
    }
    if (!p.asked) return;
    let cancelled = false;
    const plan = () => {
      jobs = jobs
        .then(async () => {
          if (cancelled) return;
          const n = await native();
          const allowed = await permission();
          await n.cancelAllScheduledNotificationsAsync();
          if (!p.enabled || allowed !== 'granted') return;
          const upcoming = events(p, dayAt(p.city), 14)
            .filter((t) => t.ms > Date.now() + 1000)
            .slice(0, 60);
          for (const a of upcoming) {
            if (cancelled) return;
            await n.scheduleNotificationAsync({
              content: {
                title: a.title,
                body: a.body,
                sound: soundFiles[a.sound] || false,
                data: { full: a.sound < 2, voice: a.sound, silent: a.sound === 3 },
              },
              trigger: {
                type: n.SchedulableTriggerInputTypes.DATE,
                date: new Date(a.ms),
                channelId: channels[a.sound],
              },
            });
          }
        })
        .catch(() => toast('تعذّرت جدولة التنبيهات. راجع أذونات الجهاز.'));
    };
    const t = setTimeout(plan, 380);
    const listener = AppState.addEventListener('change', (v) => {
      if (v === 'active') plan();
    });
    return () => {
      cancelled = true;
      clearTimeout(t);
      listener.remove();
    };
  }, [day, p, toast]);
  return null;
}
