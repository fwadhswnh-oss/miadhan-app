import React, { useCallback, useMemo, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import tzLookup from 'tz-lookup';
import { useApp, useTime } from '../lib/store';
import {
  row,
  center,
  fill,
  between,
  Page,
  Action,
  T,
  Sub,
  Tap,
  Panel,
  Flow,
  Feed,
  Item,
  Section,
  Icon,
  Search,
  Empty,
  Button,
  Waiting,
  Rule,
  Chips,
  Stepper,
  Toggle,
  ShareIt,
  useNav,
  useParams,
} from '../components/UI';
import { PrayerGlyph } from '../components/Glyphs';
import {
  AMMAN,
  City,
  current,
  dateAt,
  gregorian,
  hijri,
  methodFor,
  methods,
  calendarMonth,
  evening,
  clockLabel,
  prayers,
  schedule,
  timeStr,
  week,
} from '../lib/astronomy';
import { loadCities, norm, useDebounced, useResource } from '../lib/library';
import { permission } from '../lib/reminders';
import { useSound, voices } from '../components/Audio';
function citiesFor(country: string) {
  return ['JO', 'SA', 'AE', 'EG', 'PS', 'KW', 'QA', 'BH', 'LB', 'IQ', 'SY', 'OM', 'MA', 'TR'].includes(
    country
  );
}
export function LocationPicker() {
  const { p, c, patch, toast } = useApp();
  const nav = useNav();
  const db = useResource(loadCities);
  const [text, search] = useState('');
  const q = norm(useDebounced(text));
  const [busy, set] = useState(false);
  const [problem, show] = useState('');
  const rows = useMemo(() => {
    const data = db.value || [];
    if (!q) {
      const defaults = [
        'Amman',
        'Irbid',
        'Zarqa',
        'Aqaba',
        'Madaba',
        'Qir Moav',
        'Jarash',
        'As Salt',
        'Mafraq',
        "Ma'an",
        'At Tafilah',
        "'Ajlun",
        'Makkah',
        'Madinah',
        'Jerusalem',
        'Cairo',
        'Riyadh',
        'Dubai',
        'Doha',
        'Baghdad',
        'Damascus',
        'Istanbul',
        'London',
        'New York City',
      ];
      return defaults
        .map(
          (n) =>
            data.find((x) => x.city[5] === n && (citiesFor(x.city[6]) || ['GB', 'US'].includes(x.city[6])))
              ?.city
        )
        .filter(Boolean) as City[];
    }
    const z = q === 'mecca' ? 'makkah' : q === 'medina' ? 'madinah' : q;
    const words = z.split(' ');
    return data
      .filter((x) => words.every((w) => x.search.includes(w)))
      .map((r) => r.city)
      .sort(
        (a, b) => Number(norm(b[0]) === q || norm(b[5]) === q) - Number(norm(a[0]) === q || norm(a[5]) === q)
      );
  }, [db.value, q]);
  function select(city: City) {
    patch({ city, method: 'auto', offsets: [0, 0, 0, 0, 0, 0] });
    nav.goBack();
    toast(`تم ضبط المواقيت على ${city[0]}`);
  }
  async function locate() {
    set(true);
    show('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw Error('permission');
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      const tz = tzLookup(latitude, longitude);
      let distance = Infinity;
      let near: City = AMMAN;
      const data = await loadCities();
      for (const { city } of data) {
        const v =
          (latitude - city[2]) ** 2 + ((longitude - city[3]) * Math.cos((latitude * Math.PI) / 180)) ** 2;
        if (v < distance) {
          distance = v;
          near = city;
        }
      }
      select([distance < 0.07 ? near[0] : 'موقعي', near[1], latitude, longitude, tz, near[5], near[6]]);
    } catch {
      show('تعذّر تحديد الموقع. اسمح بالوصول للموقع أو اختر المدينة من البحث.');
    } finally {
      set(false);
    }
  }
  return (
    <Page title="المدينة والموقع" subtitle="تُحسب أوقات الصلاة على جهازك" keyboard>
      <View style={{ paddingHorizontal: 17, paddingVertical: 8, gap: 11 }}>
        <Search value={text} set={search} hint="ابحث بالعربية أو الإنجليزية" />
        <Button label="استخدام موقعي الحالي" icon="locate-outline" soft busy={busy} on={locate} />
        {!!problem && (
          <T size={13} color={c.danger}>
            {problem}
          </T>
        )}
        <Section>{q ? `${rows.length} نتيجة` : 'مدن مقترحة'}</Section>
      </View>
      {!db.value ? (
        <Waiting {...db} />
      ) : (
        <Feed
          data={rows}
          keyExtractor={(r, i) => r[5] + r[3] + i}
          ListEmptyComponent={<Empty />}
          renderItem={({ item }) => (
            <Panel style={{ padding: 0 }}>
              <Item
                title={item[0]}
                desc={`${item[1]} · ${item[4]}`}
                icon="location-outline"
                on={() => select(item)}
                side={
                  p.city[5] === item[5] && p.city[6] === item[6] ? (
                    <Icon name="checkmark-circle" color={c.gold} />
                  ) : undefined
                }
              />
            </Panel>
          )}
        />
      )}
    </Page>
  );
}
function Calendar({ value, on }: { value: number; on: (day: number) => void }) {
  const { p, c, day } = useApp();
  const [tab, pick] = useState(0);
  const { first, prev, end, title } = calendarMonth(value, tab === 0, p.hijriOffset);
  const gap = (dateAt(first).getUTCDay() + 1) % 7;
  return (
    <Panel style={{ gap: 4, padding: 10 }}>
      <Chips compact labels={['هجري', 'ميلادي']} index={tab} on={pick} />
      <View style={between}>
        <Action name="chevron-forward" label="الشهر السابق" on={() => on(prev)} />
        <Tap on={() => on(day)}>
          <T weight="semi">{title}</T>
        </Tap>
        <Action name="chevron-back" label="الشهر التالي" on={() => on(end)} />
      </View>
      <View style={row}>
        {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((x) => (
          <View key={x} style={[fill, center]}>
            <Sub>{x}</Sub>
          </View>
        ))}
      </View>
      <View style={[row, { flexWrap: 'wrap' }]}>
        {Array.from({ length: gap + end - first }, (_, i) => {
          const n = first + i - gap;
          return (
            <View key={i} style={[center, { width: '14.2857%', height: 38 }]}>
              {i >= gap && (
                <Tap
                  on={() => on(n)}
                  style={[
                    center,
                    {
                      width: 33,
                      height: 33,
                      borderRadius: 18,
                      backgroundColor: n === value ? c.gold : 'transparent',
                    },
                  ]}
                >
                  <T ltr weight="medium" color={n === value ? c.bg : n === day ? c.gold : c.text}>
                    {i + 1 - gap}
                  </T>
                </Tap>
              )}
            </View>
          );
        })}
      </View>
    </Panel>
  );
}
export function Schedule() {
  const { p, c, day, patch } = useApp();
  const params = useParams();
  const nav = useNav();
  const [value, set] = useState<number>(params?.day || day);
  const [show, toggle] = useState(!!params?.calendar);
  const now = useTime(30000);
  const times = schedule(p, value);
  const next = current(p, day, now).next;
  const night = evening(p, value);
  const share =
    `مواقيت الصلاة · ${p.city[0]}، ${p.city[1]}\n${week(value)}، ${hijri(value + p.hijriOffset)} · ${gregorian(value)}\n\n` +
    prayers.map((name, i) => `${name}: ${clockLabel(times[i], p)}`).join('\n') +
    `\n\nمِئذان · ${methods[methodFor(p)]}`;
  return (
    <Page
      title="مواقيت الصلاة"
      subtitle={`${p.city[0]}، ${p.city[1]}`}
      side={
        <View style={[row, { gap: 5 }]}>
          <ShareIt text={share} />
          <Action
            label="حساب المواقيت"
            name="options-outline"
            on={() => nav.navigate('Calculation')}
            filled
          />
        </View>
      }
    >
      <Flow>
        <Panel style={[between, { paddingHorizontal: 7 }]}>
          <Action name="chevron-forward" label="اليوم السابق" on={() => set(value - 1)} />
          <Tap on={() => toggle(!show)} style={{ alignItems: 'center' }}>
            <View style={[row, { gap: 6 }]}>
              <Icon name="calendar-outline" color={c.gold} size={17} />
              <T color={c.gold} weight="semi">
                {week(value)}، {hijri(value + p.hijriOffset)}
              </T>
            </View>
            <Sub>{gregorian(value)}</Sub>
          </Tap>
          <Action name="chevron-back" label="اليوم التالي" on={() => set(value + 1)} />
        </Panel>
        {show && <Calendar value={value} on={set} />}
        {value !== day && <Button soft label="العودة إلى اليوم" on={() => set(day)} />}
        <Panel style={{ padding: 6 }}>
          {times.map((ms, i) => {
            const highlight = (params?.selected === i && params.day === value) || ms === next.ms;
            const color = highlight ? c.gold : c.text;
            const time = timeStr(ms, p);
            return (
              <View
                key={i}
                style={[
                  row,
                  {
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    gap: 12,
                    backgroundColor: highlight ? c.fill : 'transparent',
                    borderRadius: 15,
                  },
                ]}
              >
                <PrayerGlyph i={i} color={color} />
                <T weight="semi" color={color} size={16} style={fill}>
                  {prayers[i]}
                </T>
                <View style={[row, { gap: 5 }]}>
                  <T weight="semi" ltr size={19} color={color}>
                    {time.t}
                  </T>
                  <Sub>{time.period}</Sub>
                </View>
                <Action
                  label={`تنبيه ${prayers[i]}`}
                  name={p.alarms[i] ? 'notifications-outline' : 'notifications-off-outline'}
                  color={p.alarms[i] ? c.gold : c.dim}
                  size={21}
                  on={() => {
                    patch({ alarms: p.alarms.map((b, k) => (i === k ? !b : b)) });
                    if (!p.enabled && !p.alarms[i]) nav.navigate('Alerts');
                  }}
                />
              </View>
            );
          })}
        </Panel>
        <Panel style={{ padding: 1 }}>
          <Item
            title="تنبيهات الأذان"
            desc={p.enabled ? voices[p.sound] : 'متوقفة'}
            icon="notifications-outline"
            on={() => nav.navigate('Alerts')}
          />
          <Rule />
          <Item
            title="المدينة والموقع"
            desc={p.city[4]}
            icon="location-outline"
            on={() => nav.navigate('LocationPicker')}
          />
          <Rule />
          <Item
            title="طريقة الحساب"
            desc={methods[methodFor(p)]}
            icon="options-outline"
            on={() => nav.navigate('Calculation')}
          />
        </Panel>
        <Panel style={{ padding: 2 }}>
          <Item
            icon="moon-outline"
            title="منتصف الليل"
            side={
              <T weight="semi" color={c.gold}>
                {clockLabel(night.mid, p)}
              </T>
            }
          />
          <Rule />
          <Item
            icon="sparkles-outline"
            title="بداية الثلث الأخير"
            side={
              <T weight="semi" color={c.gold}>
                {clockLabel(night.last, p)}
              </T>
            }
          />
        </Panel>
        <Sub>
          يُحسب الليل من مغرب اليوم المحدّد إلى فجر الغد. المواقيت حسابية وقد تختلف قليلًا عن تقويم المسجد
          المحلي. التاريخ الهجري حسب تقويم أم القرى وقد يتغير بالرؤية.
        </Sub>
        {Math.abs(p.city[2]) > 60 && (
          <Sub>
            في العروض القطبية تُقدّر الأوقات المتعذّر حسابها باستخدام أقرب بلد أو خط عرض بديل، فراجع تقويم
            منطقتك.
          </Sub>
        )}
      </Flow>
    </Page>
  );
}
export function Calculation() {
  const { p, c, patch } = useApp();
  const [show, toggle] = useState(false);
  return (
    <Page title="حساب المواقيت">
      <Flow>
        <Section>طريقة الحساب</Section>
        <Panel style={{ padding: 1 }}>
          <Item
            title={methods[p.method]}
            desc={p.method === 'auto' ? methods[methodFor(p)] : p.city[0]}
            icon="globe-outline"
            on={() => toggle(!show)}
            side={<Icon name={show ? 'chevron-up' : 'chevron-down'} color={c.dim} />}
          />
          {show &&
            (Object.keys(methods) as (keyof typeof methods)[]).map((k) => (
              <Item
                title={methods[k]}
                key={k}
                on={() => {
                  patch({ method: k });
                  toggle(false);
                }}
                side={
                  <Icon
                    color={p.method === k ? c.gold : c.dim}
                    name={k === p.method ? 'checkmark-circle' : 'ellipse-outline'}
                  />
                }
              />
            ))}
        </Panel>
        <Section>حساب العصر</Section>
        <Chips labels={['الجمهور', 'الحنفي']} index={+p.hanafi} on={(i) => patch({ hanafi: !!i })} />
        <Panel style={{ padding: 2 }}>
          <Item
            title="نظام 24 ساعة"
            side={<Toggle label="نظام 24 ساعة" value={p.clock24} on={(clock24) => patch({ clock24 })} />}
          />
          <Rule />
          <Item
            title="تعديل التاريخ الهجري"
            desc="بعدد الأيام"
            side={
              <Stepper value={p.hijriOffset} min={-2} max={2} on={(hijriOffset) => patch({ hijriOffset })} />
            }
          />
        </Panel>
        <Section>تعديل المواقيت بالدقائق</Section>
        <Panel style={{ padding: 2 }}>
          {prayers.map((title, i) => (
            <Item
              key={title}
              title={title}
              side={
                <Stepper
                  value={p.offsets[i]}
                  min={-30}
                  max={30}
                  on={(v) => patch({ offsets: p.offsets.map((x, k) => (i === k ? v : x)) })}
                />
              }
            />
          ))}
        </Panel>
        <Button
          on={() =>
            patch({
              method: 'auto',
              offsets: [0, 0, 0, 0, 0, 0],
              hanafi: false,
              hijriOffset: 0,
              clock24: false,
            })
          }
          label="استعادة القيم الافتراضية"
          soft
        />
      </Flow>
    </Page>
  );
}
export function Alerts() {
  const { p, c, patch, toast } = useApp();
  const sound = useSound();
  const [status, check] = useState('');
  const [busy, set] = useState(false);
  const web = Platform.OS === 'web';
  useFocusEffect(
    useCallback(() => {
      permission().then(check);
    }, [])
  );
  async function enable(v: boolean) {
    if (!v) {
      patch({ enabled: false, asked: true });
      return;
    }
    set(true);
    const result = await permission(true);
    check(result);
    set(false);
    patch({ asked: true, enabled: result === 'granted' || web });
    toast(
      result === 'granted'
        ? 'تم تفعيل تنبيهات الصلاة'
        : web
          ? 'فُعّلت التذكيرات داخل التطبيق فقط'
          : 'يتطلب تفعيل الإشعارات موافقتك'
    );
  }
  const times = schedule(p, useApp().day);
  return (
    <Page title="الأذان والتنبيهات">
      <Flow>
        <Panel style={{ padding: 3 }}>
          <Item
            title="تنبيهات الصلاة"
            desc={
              busy
                ? 'بانتظار الإذن…'
                : p.enabled
                  ? status === 'granted'
                    ? 'إشعارات مفعّلة'
                    : web
                      ? 'داخل التطبيق'
                      : 'يلزم سماح النظام'
                  : 'متوقفة'
            }
            icon="notifications-outline"
            side={<Toggle value={p.enabled} label="تنبيهات الصلاة" on={enable} />}
          />
        </Panel>
        <Sub>
          {web
            ? 'يعمل تنبيه الويب أثناء فتح التطبيق. يتطلب عرض إشعارات النظام سماح المتصفح، وقد يمنع التشغيل التلقائي للصوت.'
            : 'يُطلب إذن الهاتف عند أول تشغيل. تُجدول حتى 60 إشعارًا مقبلًا وتتجدّد عند فتح التطبيق. يعمل الأذان الكامل في الواجهة، ومقطع قصير في الخلفية ضمن قيود النظام.'}
        </Sub>
        {status !== 'granted' && !web && (
          <Button label="أذونات الجهاز" on={() => Linking.openSettings()} soft />
        )}
        <Section>تنبيه كل صلاة</Section>
        <Panel style={{ padding: 3 }}>
          {prayers.map((title, i) => {
            const t = timeStr(times[i], p);
            return (
              <Item
                title={title}
                key={title}
                desc={`${t.t} ${t.period}`}
                thumb={<PrayerGlyph i={i} color={c.gold} />}
                side={
                  <Toggle
                    label={title}
                    value={p.alarms[i]}
                    on={(flag) => patch({ alarms: p.alarms.map((v, k) => (i === k ? flag : v)) })}
                  />
                }
              />
            );
          })}
        </Panel>
        <Section>صوت الأذان</Section>
        <Panel style={{ padding: 4 }}>
          {voices.map((title, i) => (
            <View key={title} style={row}>
              <Tap on={() => patch({ sound: i })} style={[row, fill, { padding: 15, gap: 10 }]}>
                <Icon
                  name={p.sound === i ? 'radio-button-on' : 'radio-button-off'}
                  color={p.sound === i ? c.gold : c.dim}
                />
                <T>{title}</T>
              </Tap>
              {i < 2 && (
                <Action
                  label={`معاينة ${title}`}
                  name={
                    sound.track?.s === 0 && sound.track.voice === i && sound.playing
                      ? 'pause-circle'
                      : 'play-circle'
                  }
                  color={c.gold}
                  dim={52}
                  size={29}
                  on={() => sound.call(i)}
                />
              )}
            </View>
          ))}
        </Panel>
        <Section>تذكير قبل الموعد</Section>
        <Chips
          index={[0, 5, 10, 15, 30].indexOf(p.before)}
          labels={['بدون', '5 د', '10 د', '15 د', '30 د']}
          on={(i) => patch({ before: [0, 5, 10, 15, 30][i] })}
        />
        <Panel style={{ padding: 3 }}>
          <Item
            title="أذكار الصباح والمساء"
            desc="بعد الفجر والمغرب بـ20 دقيقة"
            side={
              <Toggle
                label="تذكير الأذكار"
                value={p.adhkarAlarm}
                on={(adhkarAlarm) => patch({ adhkarAlarm })}
              />
            }
          />
        </Panel>
        <Sub>للشروق تذكير فقط دون أذان. تُحفظ اختياراتك تلقائيًا.</Sub>
      </Flow>
    </Page>
  );
}
