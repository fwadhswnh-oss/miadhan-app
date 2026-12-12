import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, G, Line, Path, Text as ST } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { blank, useApp } from '../lib/store';
import { direction, methodFor, methods, week } from '../lib/astronomy';
import { digits, verseName } from '../lib/library';
import {
  Action,
  between,
  Button,
  center,
  Chips,
  Field,
  fill,
  Flow,
  Heading,
  Icon,
  IName,
  Item,
  Page,
  Panel,
  Pattern,
  Picture,
  row,
  Rule,
  Section,
  Sheet,
  Stepper,
  Sub,
  T,
  Tap,
  useNav,
} from '../components/UI';
import { tools, Tracker } from './Home';
import { authClient } from '../lib/cloud';

export function More() {
  const { c, p } = useApp();
  const nav = useNav();
  const list = [
    ['مواقيت الصلاة', 'Schedule', 'time-outline'],
    ['التقويم الهجري', 'Schedule', 'calendar-outline'],
    ['اتجاه القبلة', 'Qibla', 'compass-outline'],
    ['المسبحة الإلكترونية', 'Tasbih', 'finger-print-outline'],
    ['الأدعية', 'Duas', 'heart-outline'],
    ['موسوعة الحديث', 'Ahadith', 'library-outline'],
    ['المساعد الذكي', 'Assistant', 'sparkles-outline'],
    ['حاسبة الزكاة', 'Zakat', 'calculator-outline'],
    ['ختمتي', 'Khatma', 'book-outline'],
    ['تنزيل التلاوات', 'Downloads', 'cloud-download-outline'],
    ['تقدّمي', 'Progress', 'bar-chart-outline'],
    ['المحفوظات', 'Favorites', 'bookmarks-outline'],
  ] as const;
  return (
    <Page
      title="المزيد"
      tab
      side={<Action filled name="settings-outline" label="الإعدادات" on={() => nav.navigate('Settings')} />}
    >
      <Flow>
        <LinearGradient
          colors={['#243a5b', '#172644']}
          style={[row, { gap: 14, borderRadius: 22, padding: 19, overflow: 'hidden' }]}
        >
          <Pattern />
          <Picture name="mark" size={53} />
          <View style={fill}>
            <T size={20} color="white" weight="bold">
              {p.name || 'مِئذان'}
            </T>
            <T color="#e5d4ba" size={14}>
              من عمّان، رفيق عبادتك أينما كنت
            </T>
          </View>
        </LinearGradient>
        <Heading title="الأدوات والمكتبات" />
        <View style={[row, { flexWrap: 'wrap', gap: 11 }]}>
          {list.map(([name, screen, icon], i) => {
            const image = tools.find((t) => t.key === screen);
            return (
              <Panel
                key={name}
                on={() => nav.navigate(screen, i === 1 ? { calendar: true } : undefined)}
                style={[
                  row,
                  { width: '48%', flexGrow: 1, gap: 9, padding: 11, minHeight: 72, borderRadius: 17 },
                ]}
              >
                {image ? (
                  <Picture name={image.image} size={36} />
                ) : (
                  <View style={[center, { width: 36, height: 38 }]}>
                    <Icon name={icon} color={c.gold} size={25} />
                  </View>
                )}
                <T weight="semi" style={fill} size={14}>
                  {name}
                </T>
              </Panel>
            );
          })}
        </View>
        <Section>التفضيلات</Section>
        <Panel style={{ padding: 2 }}>
          <Item title="الإعدادات" icon="settings-outline" on={() => nav.navigate('Settings')} />
          <Rule />
          <Item title="الأذان والتنبيهات" icon="notifications-outline" on={() => nav.navigate('Alerts')} />
          <Rule />
          <Item title="حساب المجتمع" icon="cloud-outline" on={() => nav.navigate('Connect')} />
          <Rule />
          <Item
            title={Platform.OS === 'web' ? 'التثبيت ودون إنترنت' : 'تنزيل التلاوات'}
            icon="cloud-download-outline"
            on={() => nav.navigate(Platform.OS === 'web' ? 'Offline' : 'Downloads')}
          />
          <Rule />
          <Item
            title="عن مِئذان والمصادر"
            icon="information-circle-outline"
            on={() => nav.navigate('About')}
          />
        </Panel>
      </Flow>
    </Page>
  );
}
export function Settings() {
  const nav = useNav();
  const { p, c, patch, toast } = useApp();
  const [name, type] = useState(p.name);
  return (
    <Page title="الإعدادات" keyboard>
      <Flow>
        <Section>الاسم في المجتمع</Section>
        <View style={[row, { gap: 9 }]}>
          <Field style={fill} value={name} onChangeText={type} maxLength={40} placeholder="اسم العرض" />
          <Button
            soft
            label="حفظ"
            on={() => {
              patch({ name: name.trim() });
              toast('تم حفظ الاسم');
            }}
          />
        </View>
        <Section>الصلاة والموقع</Section>
        <Panel style={{ padding: 2 }}>
          <Item
            title="المدينة والموقع"
            icon="location-outline"
            desc={p.city[0] + '، ' + p.city[1]}
            on={() => nav.navigate('LocationPicker')}
          />
          <Rule />
          <Item
            title="حساب المواقيت"
            icon="options-outline"
            desc={methods[methodFor(p)]}
            on={() => nav.navigate('Calculation')}
          />
          <Rule />
          <Item
            title="الأذان والتنبيهات"
            icon="notifications-outline"
            desc={p.enabled ? 'مفعّلة' : 'متوقفة'}
            on={() => nav.navigate('Alerts')}
          />
        </Panel>
        <Section>المظهر</Section>
        <Chips
          labels={['داكن', 'فاتح', 'تلقائي']}
          index={['dark', 'light', 'auto'].indexOf(p.theme)}
          on={(k) => patch({ theme: (['dark', 'light', 'auto'] as const)[k] })}
        />
        <Panel style={{ padding: 3 }}>
          <Item
            title="خط القرآن الكريم"
            icon="text-outline"
            side={<Stepper value={p.font} min={19} max={38} on={(font) => patch({ font })} />}
          />
        </Panel>
        <Section>البيانات والخصوصية</Section>
        <Panel style={{ padding: 2 }}>
          <Item
            title="المساعد الذكي"
            icon="sparkles-outline"
            desc={p.ollama ? 'نموذج متصل ونتائج محلية' : 'بحث دلالي محلي'}
            on={() => nav.navigate('Assistant', { settings: true })}
          />
          <Rule />
          <Item
            title="تسجيل الخروج"
            icon="log-out-outline"
            desc="الخروج من حساب مِئذان على هذا الجهاز"
            on={async () => {
              const auth = authClient();
              if (!auth) return;
              const { error } = await auth.auth.signOut();
              if (error) toast('تعذّر تسجيل الخروج. أعد المحاولة.');
              else toast('تم تسجيل الخروج');
            }}
          />
          <Rule />
          <Item
            title="عن التطبيق ومصادر المحتوى"
            icon="information-circle-outline"
            on={() => nav.navigate('About')}
          />
        </Panel>
        <T size={13} color={c.muted}>
          تُحفظ إعداداتك ووردك وموقعك على هذا الجهاز. لا تتم مشاركة الموقع في المجتمع.
        </T>
      </Flow>
    </Page>
  );
}
export function About() {
  const { c } = useApp();
  const sources = [
    [
      'القرآن الكريم',
      'نص موسوعة القرآن الكريم بالرسم العثماني. الخط: مصحف حفص، مجمّع الملك فهد لطباعة المصحف الشريف. ترجمة المعاني: الإنجليزية Saheeh International والفرنسية محمد حميد الله من Tanzil، عبر Quran JSON 3.1.2 ‏(Risan Bagja Pradana، CC BY-SA 4.0).',
      'https://github.com/risan/quran-json',
    ],
    [
      'التفسير والصفحات',
      'التفسير الميسّر وتفسير الجلالين وفهرس الأجزاء والصفحات من AlQuran Cloud.',
      'https://alquran.cloud/',
    ],
    [
      'التلاوة',
      'الآيات الصوتية من مشروع EveryAyah، مع مصدر بديل من شبكة Islamic Network.',
      'https://everyayah.com/',
    ],
    [
      'موسوعة الأحاديث النبوية',
      'HadeethEnc.com · الإصدار 1.8.0 · 2026-10-14. النصوص والشروح والحقوق للموسوعة. للإبلاغ عن ملاحظة أو لمتابعة تحديثات النسخة افتح المصدر.',
      'https://hadeethenc.com/en/check/ar/v1.8.0',
    ],
    [
      'الصحيحان',
      'صحيح البخاري مع فتح الباري وصحيح مسلم مع شرح النووي من Open Hadith Data. ‏ODbL 1.0 / DBCL 1.0. الأرقام بحسب المصدر، مع تعدد الروايات وطرق الحديث. لا يتضمن كل سند شرحًا مستقلًا.',
      'https://github.com/mhashim6/Open-Hadith-Data',
    ],
    [
      'حصن المسلم',
      'سعيد بن علي بن وهف القحطاني، من Adhkar-json. الأدعية العامة غير منسوبة للنبي ﷺ.',
      'https://github.com/rn0x/Adhkar-json',
    ],
    ['أذكار الصباح والمساء', 'نصوص الأذكار وتكراراتها من Azkar DB.', 'https://github.com/osamayy/azkar-db'],
    [
      'المواقيت والأذان',
      'مكتبة Adhan لحساب المواقيت والقبلة. إعداد الأردن: 18° للفجر والعشاء و5 دقائق للمغرب. التسجيلات A4 وA9 من AlAdhan.',
      'https://aladhan.com/',
    ],
    [
      'مدن العالم',
      'GeoNames · CC BY 4.0 مع أسماء عربية. يمكن استخدام موقع أدق بإذن الجهاز.',
      'https://www.geonames.org/',
    ],
    [
      'المساعد الذكي',
      'محرك معاني مفتوح المصدر للبحث الدلالي باستخدام TF-IDF وLSA مدرّب على نصوص المكتبة بواسطة scikit-learn. يعرض مراجع ولا يصدر فتاوى.',
      'https://scikit-learn.org/',
    ],
  ];
  return (
    <Page title="عن مِئذان">
      <Flow>
        <View style={[center, { paddingVertical: 19, gap: 10 }]}>
          <Picture name="mark" size={90} />
          <T weight="bold" size={24}>
            مِئذان
          </T>
          <Sub>من عمّان، رفيق عبادتك أينما كنت · 1.0</Sub>
        </View>
        <Heading title="المصادر والتراخيص" />
        {sources.map(([title, text, url]) => (
          <Panel key={title} on={() => Linking.openURL(url)} style={{ gap: 6 }}>
            <View style={between}>
              <T color={c.gold} weight="semi" size={16}>
                {title}
              </T>
              <Icon color={c.dim} name="open-outline" size={18} />
            </View>
            <T size={14} color={c.muted} style={{ lineHeight: 25 }}>
              {text}
            </T>
          </Panel>
        ))}
      </Flow>
    </Page>
  );
}
export function Progress() {
  const { p, log, day, c } = useApp();
  const days = Array.from({ length: 7 }, (_, k) => day + k - 6);
  const values = days.map((d) => p.days[d] || blank);
  const total = values.reduce((n, l) => n + l.salat.length, 0);
  return (
    <Page title="تقدّمي">
      <Flow>
        <Tracker summary />
        <Panel style={{ gap: 19 }}>
          <View style={between}>
            <T weight="semi">الصلوات خلال 7 أيام</T>
            <T ltr color={c.mint}>
              {total} / 35
            </T>
          </View>
          <View style={[between, { alignItems: 'flex-end' }]}>
            {days.map((d, k) => (
              <View style={[center, fill, { gap: 6 }]} key={d}>
                <Sub>{values[k].salat.length}</Sub>
                <View
                  style={{
                    height: 105,
                    backgroundColor: c.card2,
                    borderRadius: 11,
                    width: 21,
                    justifyContent: 'flex-end',
                  }}
                >
                  <View
                    style={{
                      height: `${values[k].salat.length * 20}%`,
                      backgroundColor: c.mint,
                      borderRadius: 11,
                    }}
                  />
                </View>
                <T size={11} color={c.muted} numberOfLines={1}>
                  {d === day ? 'اليوم' : week(d)}
                </T>
              </View>
            ))}
          </View>
        </Panel>
        <Section>نشاط اليوم</Section>
        <Panel style={{ padding: 2 }}>
          {[
            ['تسبيحات المسبحة', log.tasbih, 'finger-print-outline'],
            [
              'تكرارات الأذكار والأدعية',
              Object.values(log.dhikr).reduce((a, b) => a + b, 0),
              'heart-outline',
            ],
            ['آيات توقّفت عندها', log.read.length, 'book-outline'],
          ].map(([title, n, icon]) => (
            <Item
              key={title}
              title={String(title)}
              icon={icon as IName}
              side={
                <T size={21} weight="semi" color={c.gold}>
                  {n}
                </T>
              }
            />
          ))}
        </Panel>
        {p.last && <Sub>آخر قراءة: {verseName(p.last.s, p.last.i)}</Sub>}
      </Flow>
    </Page>
  );
}
const phrases = [
  'سبحان الله',
  'الحمد لله',
  'الله أكبر',
  'لا إله إلا الله',
  'أستغفر الله',
  'سبحان الله وبحمده',
  'اللهم صلِّ وسلم على نبينا محمد',
];
export function Tasbih() {
  const { p, c, patch, log, record, toast } = useApp();
  const [sheet, show] = useState('');
  const [text, type] = useState('');
  const { width } = useWindowDimensions();
  const animated = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: animated.get() }] }));
  const n = p.counts[p.phrase] || 0;
  const size = Math.min(270, width * 0.67);
  const fraction = p.goal ? (n === 0 ? 0 : ((n - 1) % p.goal) + 1) / p.goal : 1;
  function add(delta: number) {
    if (delta < 0 && !n) return;
    patch((old) => ({
      counts: { ...old.counts, [p.phrase]: Math.max(0, (old.counts[p.phrase] || 0) + delta) },
    }));
    record((l) => ({ tasbih: Math.max(0, l.tasbih + delta) }));
    animated.set(withSequence(withTiming(0.955, { duration: 62 }), withTiming(1, { duration: 142 })));
    if (delta > 0 && p.goal && (n + 1) % p.goal === 0) {
      toast(`أتممت ${p.goal} تسبيحة`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else Haptics.selectionAsync().catch(() => {});
  }
  return (
    <Page
      title="المسبحة الإلكترونية"
      side={
        <Action
          name="bar-chart-outline"
          label="تسبيحات اليوم"
          on={() => toast(`سبّحت اليوم ${log.tasbih} مرة`)}
        />
      }
    >
      <Flow style={{ gap: 19 }}>
        <Panel style={{ padding: 2 }}>
          <Item title={p.phrase} icon="list-outline" desc="اضغط لاختيار الذكر" on={() => show('choose')} />
        </Panel>
        <Chips
          labels={['33', '99', '100', 'مفتوح']}
          index={[33, 99, 100, 0].indexOf(p.goal)}
          on={(i) => patch({ goal: [33, 99, 100, 0][i] })}
        />
        <View style={[center, { paddingVertical: 12 }]}>
          <Animated.View style={style}>
            <Tap label="سبّح" on={() => add(1)} style={[center, { width: size, height: size }]}>
              <LinearGradient
                colors={c.dark ? ['#243b62', '#111f39'] : ['#ffffff', '#ecdec2']}
                style={[StyleSheet.absoluteFill, { borderRadius: size, overflow: 'hidden' }]}
              >
                <Pattern opacity={0.17} />
              </LinearGradient>
              <Svg width={size} height={size} viewBox="0 0 220 220" style={StyleSheet.absoluteFill}>
                <Circle r={102} cx={110} cy={110} strokeWidth={5} stroke={c.line} fill="none" />
                <Circle
                  r={102}
                  cx={110}
                  cy={110}
                  fill="none"
                  stroke={c.gold}
                  strokeLinecap="round"
                  strokeWidth={4}
                  strokeDasharray={[641, 641]}
                  strokeDashoffset={641 * (1 - fraction)}
                  rotation={-90}
                  origin="110,110"
                />
              </Svg>
              <T size={59} ltr weight="semi" color={c.gold}>
                {n}
              </T>
              <T size={15} color={c.muted} weight="medium">
                اضغط للتسبيح
              </T>
            </Tap>
          </Animated.View>
        </View>
        <View style={[row, center, { gap: 38 }]}>
          <Action name="arrow-undo-outline" filled dim={48} on={() => add(-1)} label="تراجع" />
          <T color={c.gold} weight="medium">
            {p.goal ? `${Math.floor(n / p.goal)} جولات` : 'عدّ مفتوح'}
          </T>
          <Action filled dim={48} name="refresh-outline" label="تصفير العداد" on={() => show('reset')} />
        </View>
        <Sub style={{ textAlign: 'center' }}>مجموع تسبيحات اليوم: {log.tasbih}</Sub>
      </Flow>
      <Sheet
        open={!!sheet}
        close={() => show('')}
        title={sheet === 'reset' ? 'تصفير العدّاد؟' : 'اختيار الذكر'}
      >
        {sheet === 'reset' ? (
          <>
            <Sub>سيبدأ عدّاد هذا الذكر من الصفر دون تغيير سجلّ اليوم.</Sub>
            <Button
              label="تصفير"
              on={() => {
                patch({ counts: { ...p.counts, [p.phrase]: 0 } });
                show('');
              }}
            />
            <Button label="إلغاء" soft on={() => show('')} />
          </>
        ) : (
          <>
            <View style={{ height: 285 }}>
              <Flow style={{ gap: 5 }}>
                {phrases.map((phrase) => (
                  <Panel
                    key={phrase}
                    style={{ padding: 11 }}
                    on={() => {
                      patch({ phrase });
                      show('');
                    }}
                  >
                    <View style={between}>
                      <T weight="medium">{phrase}</T>
                      <Sub>{p.counts[phrase] || 0}</Sub>
                    </View>
                  </Panel>
                ))}
              </Flow>
            </View>
            <View style={[row, { gap: 8 }]}>
              <Field style={fill} value={text} placeholder="أضف ذكراً" maxLength={70} onChangeText={type} />
              <Button
                label="اختيار"
                disabled={!text.trim()}
                on={() => {
                  patch({ phrase: text.trim() });
                  type('');
                  show('');
                }}
              />
            </View>
          </>
        )}
      </Sheet>
    </Page>
  );
}
export function Qibla() {
  const { c, p } = useApp();
  const nav = useNav();
  const { width } = useWindowDimensions();
  const { deg, km } = direction(p.city);
  const [heading, set] = useState<number | null>(null);
  const [busy, wait] = useState(false);
  const [msg, note] = useState('');
  const dispose = useRef<() => void>(() => {});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function clear() {
    dispose.current();
    clearTimeout(timer.current);
  }
  useEffect(() => clear, []);
  async function start() {
    clear();
    if (heading !== null) {
      set(null);
      note('');
      return;
    }
    wait(true);
    note('');
    const fail = () => {
      clear();
      wait(false);
      note('تعذّر الوصول إلى مستشعر البوصلة. وجّه أعلى جهازك نحو الشمال الجغرافي واتبع السهم.');
    };
    const update = (v: number) => {
      if (!Number.isFinite(v) || v < 0) return;
      clearTimeout(timer.current);
      wait(false);
      set(v % 360);
    };
    try {
      if (Platform.OS === 'web') {
        const evt = (window as any).DeviceOrientationEvent;
        if (!evt) {
          fail();
          return;
        }
        if (evt.requestPermission && (await evt.requestPermission()) !== 'granted') {
          fail();
          return;
        }
        const move = (e: any) => {
          if (e.webkitCompassHeading != null) update(e.webkitCompassHeading);
          else if (e.absolute && e.alpha != null) update(360 - e.alpha);
        };
        window.addEventListener('deviceorientationabsolute', move);
        window.addEventListener('deviceorientation', move);
        dispose.current = () => {
          window.removeEventListener('deviceorientationabsolute', move);
          window.removeEventListener('deviceorientation', move);
        };
        timer.current = setTimeout(fail, 4200);
      } else {
        const ok = await Location.requestForegroundPermissionsAsync();
        if (!ok.granted) return fail();
        timer.current = setTimeout(fail, 9000);
        const listener = await Location.watchHeadingAsync((v) =>
          update(v.trueHeading >= 0 ? v.trueHeading : v.magHeading)
        );
        dispose.current = () => listener.remove();
      }
    } catch {
      fail();
    }
  }
  const size = Math.min(width - 66, 330);
  const rot = -(heading || 0);
  const angle = rot + deg;
  const aligned = heading !== null && Math.abs(((angle + 540) % 360) - 180) < 4;
  return (
    <Page
      title="اتجاه القبلة"
      subtitle={`${p.city[0]}، ${p.city[1]}`}
      side={
        <Action
          name="location-outline"
          filled
          label="تغيير المدينة"
          on={() => nav.navigate('LocationPicker')}
        />
      }
    >
      <Flow style={{ gap: 18 }}>
        <View style={[center, { gap: 3 }]}>
          <T color={c.gold} weight="bold" size={32} ltr>
            {deg.toFixed(1)}°
          </T>
          <Sub>من الشمال الجغرافي · {km.toLocaleString('en-US')} كم إلى مكة</Sub>
        </View>
        <View style={center}>
          <Svg width={size} height={size} viewBox="0 0 320 320">
            <Circle cx={160} cy={160} r={158} stroke={c.sky} fill={c.card} />
            <Circle cx={160} cy={160} r={110} fill="none" stroke={c.gold + '55'} />
            <G rotation={rot} origin="160,160">
              {Array.from({ length: 72 }, (_, i) => (
                <Line
                  key={i}
                  x1={160}
                  x2={160}
                  y1={11}
                  y2={i % 9 === 0 ? 30 : 18}
                  stroke={i % 9 === 0 ? c.gold : c.dim}
                  strokeWidth={i % 9 === 0 ? 2 : 1}
                  rotation={i * 5}
                  origin="160,160"
                />
              ))}
              {['N', 'E', 'S', 'W'].map((k, i) => (
                <ST
                  key={k}
                  fill={i ? c.text : c.gold}
                  x={160 + Math.sin((i * Math.PI) / 2) * 121}
                  y={166 - Math.cos((i * Math.PI) / 2) * 121}
                  fontSize={15}
                  textAnchor="middle"
                >
                  {k}
                </ST>
              ))}
            </G>
            <G origin="160,160" rotation={angle}>
              <Path d="M160 57L180 165L160 151L140 165Z" fill={aligned ? c.mint : c.gold} />
              <Path d="M160 251L172 170L160 178L148 170Z" fill={c.dim} />
              <Circle cx="160" cy="160" r="8" fill={c.mint} />
            </G>
            <Path d="M151 4L160 15L169 4Z" fill={c.gold} />
          </Svg>
        </View>
        <T weight="semi" align="center" color={aligned ? c.mint : c.text}>
          {aligned
            ? 'أنت باتجاه القبلة'
            : heading === null
              ? 'السهم الذهبي يشير إلى القبلة'
              : 'أدر هاتفك حتى يصل السهم إلى الأعلى'}
        </T>
        <Button
          icon="compass-outline"
          busy={busy}
          on={start}
          label={heading === null ? 'تشغيل البوصلة الحيّة' : 'تثبيت الاتجاه على الشمال'}
        />
        <Sub>
          {msg ||
            'الاتجاه حسب المدينة المحدّدة. في الوضع الثابت، وجّه أعلى هاتفك إلى الشمال الجغرافي. للقراءة الحيّة أبعد الهاتف عن المعادن وضعه أفقيًا.'}
        </Sub>
      </Flow>
    </Page>
  );
}
export function Zakat() {
  const { p, c } = useApp();
  const [fields, change] = useState(['', '', '', '', '']);
  const amount = fields.map((v) =>
    Math.max(0, parseFloat(digits(v).replace(/[,٬]/g, '').replace('٫', '.')) || 0)
  );
  const total = Math.max(0, amount[0] + amount[1] + amount[2] - amount[3]);
  const due = amount[4] > 0 && total >= amount[4] ? total * 0.025 : 0;
  const currency = p.city[6] === 'JO' ? 'د.أ' : 'وحدة نقدية';
  return (
    <Page title="حاسبة زكاة المال" keyboard>
      <Flow>
        <Panel style={{ alignItems: 'center', gap: 5 }}>
          <Pattern />
          <Sub>الزكاة التقديرية</Sub>
          <T size={32} color={c.gold} weight="semi">
            {amount[4] ? `${due.toFixed(2)} ${currency}` : '—'}
          </T>
          <Sub>
            صافي المال: {total.toFixed(2)} {currency}
          </Sub>
        </Panel>
        <Sub>أدخل القيم بعملة واحدة بعد مرور حول هجري. احصل على قيمة النصاب من جهة الإفتاء المحلية.</Sub>
        {[
          'النقود والمدّخرات',
          'قيمة الذهب والفضة الخاضعة للزكاة',
          'عروض التجارة',
          'الديون المستحقة للخصم',
          'قيمة النصاب المحلي',
        ].map((title, i) => (
          <View key={title} style={{ gap: 5 }}>
            <T size={14} weight="medium">
              {title}
            </T>
            <Field
              keyboardType="decimal-pad"
              placeholder="0.00"
              maxLength={16}
              value={fields[i]}
              onChangeText={(v) => change(fields.map((x, k) => (k === i ? v : x)))}
            />
          </View>
        ))}
        <Sub>
          {amount[4] > total ? 'المال دون النصاب المدخل.' : 'يُحسب ربع العشر (2.5٪) عند بلوغ النصاب.'} هذه
          أداة تقديرية وليست فتوى.
        </Sub>
        <Button label="مسح الحقول" soft icon="refresh-outline" on={() => change(['', '', '', '', ''])} />
      </Flow>
    </Page>
  );
}
