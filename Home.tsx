import React, { useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, useTime } from '../lib/store';
import { countdown, current, gregorian, hijri, prayers, slots, timeStr, week } from '../lib/astronomy';
import {
  art,
  between,
  center,
  Feed,
  Heading,
  Icon,
  Item,
  Panel,
  Pattern,
  Picture,
  row,
  Save,
  ShareIt,
  Sub,
  T,
  Tap,
  useNav,
} from '../components/UI';
import { PrayerGlyph } from '../components/Glyphs';
import { quoteOf, verseMark, verseName, verseOf } from '../lib/library';
import { useSound } from '../components/Audio';
import { quota } from '../lib/plan';
const gold = '#ffd58c';
export const tools = [
  { key: 'Qibla', label: 'القبلة', image: 'qibla', tone: '#34ceb9' },
  { key: 'Tasbih', label: 'المسبحة', image: 'tasbih', tone: '#ffae48' },
  { key: 'Duas', label: 'الأدعية', image: 'dua', tone: '#ff8298' },
  { key: 'Ahadith', label: 'الحديث', image: 'books', tone: '#52dfae' },
  { key: 'Assistant', label: 'المساعد', image: 'ai', tone: '#a780ff' },
] as const;
function Hero() {
  const { p, c, day } = useApp();
  const nav = useNav();
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const now = useTime();
  const minute = Math.floor(now / 60000);
  const info = useMemo(() => current(p, day, minute * 60000), [day, p, minute]);
  const { next, shown } = info;
  const clock = timeStr(next.ms, p);
  const w = Math.min(520, width);
  const scale = Math.min(1.1, Math.max(0.82, w / 416), height < 735 ? 0.87 : 1.1);
  const h = Math.max(282, Math.min(407, 349 * scale - (height < 828 ? 9 : 0)));
  const off = Math.max(0, top - 10);
  const open = () => nav.navigate('Schedule');
  return (
    <View>
      <View style={{ height: h + off, backgroundColor: '#0b1326' }}>
        <Image
          source={art.sky}
          priority="high"
          contentFit="fill"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: h * 1.149 + off }}
        />
        {!c.dark && (
          <LinearGradient
            colors={['#0b132600', c.bg]}
            style={{ position: 'absolute', bottom: -66, left: 0, right: 0, height: 68 }}
          />
        )}
        <View style={[between, { paddingHorizontal: w < 345 ? 12 : 18, paddingTop: off + 13 }]}>
          <View style={[row, { gap: 5 }]}>
            <Picture size={w < 345 ? 36 : 43} name="mark" />
            <Image source={art.word} style={{ width: w < 345 ? 51 : 61, height: 36 }} contentFit="contain" />
          </View>
          <View style={[row, { gap: 10 }]}>
            <Tap
              on={() => nav.navigate('LocationPicker')}
              style={[row, glass, { gap: 6, paddingHorizontal: 11, height: 38, borderRadius: 21 }]}
            >
              <Icon name="location-outline" size={17} color={gold} />
              <T
                color="#fff"
                numberOfLines={1}
                weight="medium"
                size={13}
                style={{ maxWidth: Math.max(69, w * 0.28) }}
              >
                {p.city[0]}، {p.city[1]}
              </T>
              <Icon name="chevron-down" size={14} color="#ecf2ff" />
            </Tap>
            <Tap
              label="إعدادات التنبيهات"
              on={() => nav.navigate('Alerts')}
              style={[center, glass, { height: 39, width: 39, borderRadius: 20 }]}
            >
              <Icon name="notifications-outline" color="white" size={21} />
              {(p.enabled || !p.asked) && (
                <View
                  style={{
                    backgroundColor: gold,
                    position: 'absolute',
                    right: 8,
                    top: 7,
                    height: 7,
                    width: 7,
                    borderRadius: 6,
                    borderColor: '#172644',
                    borderWidth: 1,
                  }}
                />
              )}
            </Tap>
          </View>
        </View>
        <Tap
          on={() =>
            nav.navigate('Schedule', {
              selected: next.i,
              day: info.times[next.i] === next.ms ? day : day + 1,
            })
          }
          label={`الصلاة القادمة ${prayers[next.i]} ${clock.t} ${clock.period}`}
          style={{
            position: 'absolute',
            top: off + h * 0.24,
            right: '1.7%',
            width: '48%',
            alignItems: 'center',
          }}
        >
          <View style={[row, { gap: 8 }]}>
            <View style={dash} />
            <T size={14} weight="medium" color={gold}>
              الصلاة القادمة
            </T>
            <View style={dash} />
          </View>
          <T
            size={35 * scale}
            weight="semi"
            color="#fff"
            align="center"
            style={{ lineHeight: Math.ceil(47 * scale), marginTop: 2 }}
          >
            {prayers[next.i]}
          </T>
          <View
            style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, direction: 'ltr', marginTop: -2 }}
          >
            {!!clock.period && (
              <T color="#fff" weight="medium" size={23 * scale}>
                {clock.period}
              </T>
            )}
            <T
              color="white"
              size={(clock.t.length === 4 ? 64 : 57) * scale}
              ltr
              align="center"
              weight="semi"
              style={{
                letterSpacing: -1.5,
                lineHeight: Math.ceil(75 * scale),
                fontVariant: ['tabular-nums'],
              }}
            >
              {clock.t}
            </T>
          </View>
          <View
            style={[
              row,
              {
                gap: 7,
                backgroundColor: '#0e183883',
                borderColor: '#ffdfa14a',
                borderWidth: 1,
                paddingVertical: 5,
                paddingHorizontal: 12,
                borderRadius: 20,
                marginTop: Math.max(3, 7 * scale),
              },
            ]}
          >
            <Icon name="time-outline" size={16} color={gold} />
            <T weight="medium" color="#ffdfa7" size={13}>
              متبقي
            </T>
            <T
              color={gold}
              ltr
              weight="semi"
              size={15}
              style={{ fontVariant: ['tabular-nums'], letterSpacing: 0.45 }}
            >
              {countdown(next.ms - now)}
            </T>
          </View>
        </Tap>
        <LinearGradient
          pointerEvents="none"
          colors={['#0b132600', '#0b1326af', '#0b1326fe']}
          locations={[0, 0.58, 1]}
          style={{ position: 'absolute', bottom: -2, height: 79, width: '100%' }}
        />
        <Tap on={open} style={[between, { position: 'absolute', bottom: 12, left: 22, right: 22 }]}>
          <View style={[row, { gap: 7 }]}>
            <Icon name="calendar-outline" color={gold} size={17} />
            <T color="#f4f5ff" weight="medium" size={w < 364 ? 12 : 14}>
              {week(day)}، {hijri(day + p.hijriOffset)}
            </T>
          </View>
          <View style={[row, { gap: 6 }]}>
            <T color="#d0d8ec" size={w < 364 ? 12 : 13}>
              {gregorian(day)}
            </T>
            <Icon name="chevron-back" color="#bec8e0" size={14} />
          </View>
        </Tap>
      </View>
      <LinearGradient
        colors={c.dark ? ['#1c2c4a', '#121f38'] : ['#fff', '#f7f9ff']}
        style={{
          marginHorizontal: 16,
          borderWidth: 1,
          borderColor: c.dark ? '#35435f' : c.line,
          borderRadius: 22,
          padding: 6,
          shadowOpacity: 0.17,
          shadowColor: '#020819',
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 7 },
          elevation: 4,
        }}
      >
        <View style={row}>
          {shown.map((time, i) => {
            const active = next.i === i;
            const color = active ? c.gold : c.text;
            return (
              <Tap
                key={i}
                on={() =>
                  nav.navigate('Schedule', {
                    selected: i,
                    day: i === next.i && time !== info.times[i] ? day + 1 : day,
                  })
                }
                style={[center, { flex: 1, gap: 5, paddingVertical: 9 }]}
              >
                {active && (
                  <LinearGradient
                    colors={c.dark ? ['#69513c99', '#453a3499'] : ['#fff0c9', '#fff6e4']}
                    style={[
                      StyleSheet.absoluteFill,
                      { borderRadius: 16, borderColor: c.gold + '82', borderWidth: 1 },
                    ]}
                  />
                )}
                <T
                  size={w < 365 ? 12 : 13}
                  color={active ? color : c.muted}
                  weight={active ? 'semi' : 'medium'}
                >
                  {prayers[i]}
                </T>
                <View>
                  <PrayerGlyph
                    i={i}
                    color={active ? color : c.dark ? '#cbd6f0' : '#344d76'}
                    size={w < 360 ? 22 : 25}
                  />
                </View>
                <T weight="semi" ltr size={w < 365 ? 13 : 15} color={color}>
                  {timeStr(time, p).t}
                </T>
              </Tap>
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
}
const glass = { backgroundColor: '#1d3052a6', borderWidth: 1, borderColor: '#ffffff2d' };
const dash = { height: 1, width: 19, backgroundColor: '#f9ca7770' };
function Quick() {
  const { c } = useApp(),
    nav = useNav();
  const { width } = useWindowDimensions();
  const dim = Math.min(66, Math.round(width * 0.15));
  return (
    <View style={{ paddingHorizontal: 19, marginTop: 20, gap: 13 }}>
      <Heading title="وصول سريع" on={() => nav.navigate('More')} />
      <View style={between}>
        {tools.map((t) => (
          <Tap
            key={t.key}
            style={{ alignItems: 'center', gap: 7, minWidth: dim }}
            on={() => nav.navigate(t.key)}
          >
            <LinearGradient
              colors={[t.tone + (c.dark ? '33' : '30'), t.tone + (c.dark ? '16' : '16')]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                center,
                {
                  width: dim,
                  height: dim,
                  borderRadius: dim * 0.33,
                  borderWidth: 1,
                  borderColor: t.tone + '35',
                },
              ]}
            >
              <Picture name={t.image} size={dim * 0.72} />
            </LinearGradient>
            <T size={width < 360 ? 12 : 13.5} weight="medium">
              {t.label}
            </T>
          </Tap>
        ))}
      </View>
    </View>
  );
}
function VerseCard() {
  const { c, day } = useApp();
  const nav = useNav();
  const sound = useSound();
  const { s, i, t } = verseOf(day);
  const name = verseName(s, i),
    mark = verseMark(s, i, t);
  const playing = sound.playing && sound.track?.s === s && sound.track?.i === i;
  return (
    <LinearGradient
      colors={c.dark ? ['#1b2d4e', '#172847', '#192542'] : ['#ffffff', '#fcf8ed', '#fffaf2']}
      start={{ x: 1, y: 0.25 }}
      end={{ x: 0, y: 1 }}
      style={{
        overflow: 'hidden',
        borderRadius: 22,
        borderWidth: 1,
        borderColor: c.dark ? '#334361' : '#e2d9c5',
        paddingHorizontal: 13,
        paddingBottom: 17,
        paddingTop: 9,
      }}
    >
      <Pattern opacity={c.dark ? 0.2 : 0.36} />
      <View style={between}>
        <View style={[row, { gap: 8, paddingRight: 5 }]}>
          <Icon name="book-outline" size={19} color={c.gold} />
          <T color={c.gold} weight="semi" size={16}>
            آية اليوم
          </T>
        </View>
        <View style={[row, { gap: 1 }]}>
          <Tap
            label={playing ? 'إيقاف التلاوة' : 'استماع للآية'}
            on={() => sound.play(s, i, false)}
            style={[
              center,
              {
                height: 30,
                width: 30,
                borderRadius: 17,
                backgroundColor: c.gold + '1f',
                marginHorizontal: 4,
              },
            ]}
          >
            <Icon color={c.gold} name={playing ? 'pause' : 'play'} size={15} />
          </Tap>
          <Save item={mark} dim={34} color={c.text} />
          <ShareIt text={`${t}\n${name}`} dim={34} color={c.text} />
        </View>
      </View>
      <Tap
        on={() => nav.navigate('Reader', { s, i })}
        style={{ alignItems: 'center', marginTop: 2, paddingHorizontal: 4 }}
      >
        <T
          align="center"
          weight="verse"
          size={t.length > 55 ? 24 : 29}
          color={c.dark ? '#fff9e9' : c.text}
          style={{ lineHeight: 57 }}
        >
          <T weight="amiri" size={26} color={c.gold}>
            ﴿{' '}
          </T>
          {t}
          <T weight="amiri" size={26} color={c.gold}>
            {' '}
            ﴾
          </T>
        </T>
        <T size={13} weight="medium" color={c.muted} align="center" style={{ marginTop: 5 }}>
          {name}
        </T>
      </Tap>
    </LinearGradient>
  );
}
export function Tracker({ summary = false }: { summary?: boolean }) {
  const { c, log, record } = useApp();
  const nav = useNav();
  return (
    <Panel style={{ gap: 15 }}>
      {summary ? (
        <View style={between}>
          <T size={18} weight="semi">
            صلواتي اليوم
          </T>
          <T color={c.gold} weight="medium">
            {log.salat.length} من 5
          </T>
        </View>
      ) : (
        <Heading
          title="صلواتي اليوم"
          action={`${log.salat.length} من 5`}
          on={() => nav.navigate('Progress')}
        />
      )}
      <View style={between}>
        {slots.map((i) => {
          const done = log.salat.includes(i);
          return (
            <Tap
              key={i}
              style={[center, { gap: 5, flex: 1 }]}
              on={() => record((l) => ({ salat: done ? l.salat.filter((x) => x !== i) : [...l.salat, i] }))}
            >
              <Icon
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={28}
                color={done ? c.mint : c.dim}
              />
              <T size={13} weight="medium">
                {prayers[i]}
              </T>
            </Tap>
          );
        })}
      </View>
    </Panel>
  );
}
function Daily() {
  const { day, c, p } = useApp();
  const nav = useNav();
  const quote = quoteOf(day);
  const reading = p.plan ? quota(p.plan, day) : null;
  return (
    <View style={{ paddingHorizontal: 17, marginTop: 20, gap: 15 }}>
      <VerseCard />
      {reading && (
        <Panel style={{ padding: 1 }}>
          <Item
            icon="book-outline"
            title={`ختمتي · ${reading.percent}%`}
            desc={
              reading.complete
                ? 'اكتملت الختمة'
                : reading.checked
                  ? 'وِرد اليوم مكتمل'
                  : `وِرد اليوم من صفحة ${reading.from} إلى ${reading.to}`
            }
            on={() => nav.navigate('Khatma')}
          />
        </Panel>
      )}
      {p.last && (
        <Panel style={{ padding: 1 }}>
          <Item
            title="متابعة التلاوة"
            desc={verseName(p.last.s, p.last.i)}
            thumb={<Picture name="read" size={52} />}
            on={() => nav.navigate('Reader', p.last)}
          />
        </Panel>
      )}
      <Tracker />
      <Panel on={() => nav.navigate('Hadith', { id: quote.id })}>
        <View style={between}>
          <View style={[row, { gap: 7 }]}>
            <Icon name="library-outline" size={19} color={c.gold} />
            <T color={c.gold} weight="semi" size={16}>
              حديث اليوم
            </T>
          </View>
          <Icon name="chevron-back" color={c.dim} size={17} />
        </View>
        <T size={22} align="center" weight="amiri" style={{ marginVertical: 8 }}>
          «{quote.title}»
        </T>
        <Sub style={{ textAlign: 'center' }}>{quote.src}</Sub>
      </Panel>
      <Panel style={{ padding: 2 }}>
        <Item
          title="المحفوظات"
          icon="bookmarks-outline"
          desc="آيات وأحاديث وأدعية اخترتها"
          on={() => nav.navigate('Favorites')}
        />
      </Panel>
    </View>
  );
}
export default function Home() {
  const [version, reload] = React.useState(0);
  return (
    <Feed
      data={['hero', 'quick', 'daily']}
      keyExtractor={(i) => i}
      onReload={() => reload((v) => v + 1)}
      ItemSeparatorComponent={null}
      contentContainerStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 30 }}
      renderItem={({ item }) =>
        item === 'hero' ? <Hero key={version} /> : item === 'quick' ? <Quick /> : <Daily />
      }
    />
  );
}
