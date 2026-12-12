import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View, Text } from 'react-native';
import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import Ionicons from '@expo/vector-icons/Ionicons';
import Slider from '@react-native-community/slider';
import { useApp } from '../lib/store';
import { suras, verseName } from '../lib/library';
import { audioKey, localVerse, reciters, verseURL } from '../lib/recitations';
export { reciters };
const mirrors = ['ar.alafasy', 'ar.abdulbasitmurattal', 'ar.husary'];
const fatiha = [
  require('../assets/audio/f1.mp3'),
  require('../assets/audio/f2.mp3'),
  require('../assets/audio/f3.mp3'),
  require('../assets/audio/f4.mp3'),
  require('../assets/audio/f5.mp3'),
  require('../assets/audio/f6.mp3'),
  require('../assets/audio/f7.mp3'),
];
const calls = [require('../assets/audio/adhan.mp3'), require('../assets/audio/adhan2.mp3')];
export const voices = ['الأذان الأول', 'الأذان الثاني', 'نغمة النظام', 'صامت'];
export type Track = { s: number; i: number; queue: boolean; voice: number };
const zero = { time: 0, duration: 0, loading: false, playing: false, error: false };
const Context = createContext<{
  track: Track | null;
  playing: boolean;
  loading: boolean;
  play: (s: number, i: number, queue?: boolean, voice?: number) => void;
  call: (n: number) => void;
  pause: () => void;
  stop: () => void;
  loop: boolean;
  repeat: () => void;
}>(null!);
const Progress = createContext({
  status: zero,
  seek: (v: number) => {
    void v;
  },
});
export const useSound = () => useContext(Context);
export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { p } = useApp();
  const [track, change] = useState<Track | null>(null);
  const [status, set] = useState(zero);
  const [loop, repeat] = useState(false);
  const repeating = useRef(false);
  const handle = useRef<{
    play: () => void;
    pause: () => void;
    seek: (n: number) => void;
    release: () => void;
  } | null>(null);
  const cancel = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clear = useCallback(() => {
    cancel.current++;
    clearTimeout(timer.current);
    handle.current?.release();
    handle.current = null;
  }, []);
  const stop = useCallback(() => {
    clear();
    change(null);
    set(zero);
  }, [clear]);
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      }).catch(() => {});
    }
    return clear;
  }, [clear]);
  const start = useCallback(
    function start(t: Track, mirror = false) {
      clear();
      const id = cancel.current;
      const { s, i, voice } = t;
      change(t);
      set({ ...zero, loading: true });
      const uri = !s
        ? calls[voice]
        : s === 1 && !voice
          ? fatiha[i - 1]
          : mirror
            ? `https://cdn.islamic.network/quran/audio/${voice === 1 ? 64 : 128}/${mirrors[voice]}/${suras[s - 1].start + i - 1}.mp3`
            : verseURL(s, i, voice);
      const title = s ? verseName(s, i) : voices[voice];
      function finish() {
        if (id !== cancel.current) return;
        if (s && repeating.current) start(t);
        else if (t.queue && s && i < suras[s - 1].count) start({ ...t, i: i + 1 });
        else if (t.queue && s && s < 114) start({ ...t, s: s + 1, i: 1 });
        else stop();
      }
      function error() {
        if (id !== cancel.current) return;
        if (!mirror && typeof uri === 'string' && uri.startsWith('https:')) {
          start(t, true);
          return;
        }
        clear();
        set({ ...zero, error: true });
      }
      function report(time: number, duration: number, playing: boolean, loading: boolean) {
        if (id !== cancel.current) return;
        if (playing || duration) clearTimeout(timer.current);
        set({
          time: time || 0,
          duration: Number.isFinite(duration) ? duration : 0,
          playing,
          loading,
          error: false,
        });
      }
      timer.current = setTimeout(error, 18000);
      if (!mirror && s && p.downloaded[audioKey(voice, s)])
        localVerse(s, i, voice).then(
          (source) => mount(source || uri),
          () => mount(uri)
        );
      else mount(uri);
      function mount(source: string | number) {
        function cleanup() {
          if (typeof source === 'string' && source.startsWith('blob:')) URL.revokeObjectURL(source);
        }
        if (id !== cancel.current) {
          cleanup();
          return;
        }
        try {
          if (Platform.OS === 'web') {
            const a = new Audio();
            a.preload = 'auto';
            let pending = true;
            const update = () => report(a.currentTime, a.duration, !a.paused, pending);
            a.onloadeddata = () => {
              pending = false;
              update();
            };
            a.onplaying = () => {
              pending = false;
              update();
            };
            a.onwaiting = () => {
              pending = true;
              update();
            };
            a.ontimeupdate = update;
            a.onpause = update;
            a.onended = finish;
            a.onerror = error;
            a.src = typeof source === 'string' ? source : Asset.fromModule(source).uri;
            const go = () =>
              a.play().catch((e) => {
                if (id !== cancel.current) return;
                if (e.name === 'NotAllowedError') {
                  pending = false;
                  clearTimeout(timer.current);
                  update();
                } else error();
              });
            handle.current = {
              play: go,
              pause: () => a.pause(),
              seek: (n) => {
                a.currentTime = n;
              },
              release: () => {
                a.pause();
                a.onerror =
                  a.onended =
                  a.onplaying =
                  a.onpause =
                  a.ontimeupdate =
                  a.onwaiting =
                  a.onloadeddata =
                    null;
                a.removeAttribute('src');
                a.load();
                cleanup();
              },
            };
            go();
          } else {
            const a = createAudioPlayer(source, { updateInterval: 450 });
            const sub = a.addListener('playbackStatusUpdate', (r) => {
              if (r.error) error();
              else if (r.didJustFinish) finish();
              else report(r.currentTime, r.duration, r.playing, !r.isLoaded || r.isBuffering);
            });
            handle.current = {
              play: () => a.play(),
              pause: () => a.pause(),
              seek: (n) => {
                a.seekTo(n).catch(() => {});
              },
              release: () => {
                sub.remove();
                a.pause();
                a.remove();
              },
            };
            a.play();
            try {
              a.setActiveForLockScreen(true, { title, artist: s ? reciters[voice] : 'مِئذان' });
            } catch {}
          }
        } catch {
          cleanup();
          error();
        }
      }
    },
    [clear, stop, p.downloaded]
  );
  const pause = useCallback(() => {
    if (!track) return;
    if (status.error) start(track);
    else if (status.playing) handle.current?.pause();
    else handle.current?.play();
  }, [track, status.error, status.playing, start]);
  const play = useCallback(
    (s: number, i: number, queue = true, voice = p.reciter) => {
      if (track?.s === s && track.i === i && track.voice === voice) pause();
      else start({ s, i, queue, voice });
    },
    [p.reciter, track, pause, start]
  );
  const info = React.useMemo(
    () => ({
      track,
      playing: status.playing,
      loading: status.loading,
      play,
      call: (n: number) => play(0, 0, false, n),
      pause,
      stop,
      loop,
      repeat: () => {
        repeating.current = !repeating.current;
        repeat(repeating.current);
      },
    }),
    [track, status.playing, status.loading, play, pause, stop, loop]
  );
  return (
    <Context.Provider value={info}>
      <Progress.Provider value={{ status, seek: (n) => handle.current?.seek(n) }}>
        {children}
      </Progress.Provider>
    </Context.Provider>
  );
}
export function PlayerDock() {
  const { track, loop, repeat, pause, play, stop } = useSound();
  const { status: r, seek } = useContext(Progress);
  const { c } = useApp();
  if (!track) return null;
  const { s, i, voice } = track;
  function move(n: number) {
    let v = i + n,
      k = s;
    if (v < 1) {
      if (k === 1) {
        seek(0);
        return;
      }
      k--;
      v = suras[k - 1].count;
    }
    if (v > suras[k - 1].count) {
      if (k === 114) {
        stop();
        return;
      }
      k++;
      v = 1;
    }
    play(k, v, true, voice);
  }
  const button = (
    name: React.ComponentProps<typeof Ionicons>['name'],
    label: string,
    fn: () => void,
    color = c.text
  ) => (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={fn}
      hitSlop={4}
      style={{ alignItems: 'center', justifyContent: 'center', width: 34, height: 40 }}
    >
      <Ionicons name={name} color={color} size={21} />
    </Pressable>
  );
  return (
    <View
      style={{
        backgroundColor: c.card2,
        borderTopWidth: 1,
        borderColor: c.line,
        paddingHorizontal: 10,
        paddingTop: 4,
      }}
    >
      <View style={{ flexDirection: 'row-reverse', gap: 2, alignItems: 'center' }}>
        {r.loading ? (
          <ActivityIndicator color={c.gold} style={{ width: 34 }} />
        ) : (
          button(
            r.error ? 'refresh' : r.playing ? 'pause' : 'play',
            r.error ? 'إعادة المحاولة' : r.playing ? 'إيقاف مؤقت' : 'تشغيل',
            pause,
            c.gold
          )
        )}
        <View style={{ flex: 1, paddingHorizontal: 5 }}>
          <Text
            numberOfLines={1}
            style={{ fontFamily: 'Semi', fontSize: 13, textAlign: 'right', color: c.text }}
          >
            {r.error ? 'تعذّر التحميل، أعد المحاولة' : s ? verseName(s, i) : voices[voice]}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontFamily: 'Plex', fontSize: 11, color: c.muted, textAlign: 'right' }}
          >
            {r.error ? 'تحقّق من الاتصال بالإنترنت' : s ? reciters[voice] : 'مِئذان'}
          </Text>
        </View>
        {!!s && (
          <>
            {button('play-skip-forward', 'الآية التالية', () => move(1))}
            {button('play-skip-back', 'الآية السابقة', () => move(-1))}
            {button('repeat', 'تكرار الآية', repeat, loop ? c.gold : c.dim)}
          </>
        )}
        {button('close', 'إغلاق المشغّل', stop, c.dim)}
      </View>
      <Slider
        style={{ height: 20, width: '100%' }}
        minimumValue={0}
        maximumValue={r.duration || 1}
        value={r.time}
        minimumTrackTintColor={c.gold}
        maximumTrackTintColor={c.line}
        thumbTintColor={c.gold}
        disabled={!r.duration}
        onSlidingComplete={seek}
      />
    </View>
  );
}
