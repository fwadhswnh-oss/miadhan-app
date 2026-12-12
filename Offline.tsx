import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useApp } from '../lib/store';
import { norm, suras } from '../lib/library';
import { audioKey, reciters, eraseSurah, storeSurah } from '../lib/recitations';
import { cacheApp, canPrompt, readyOffline, promptInstall, standalone } from '../lib/install';
import { useSound } from '../components/Audio';
import { permission } from '../lib/reminders';
import {
  Action,
  Button,
  center,
  Chips,
  Empty,
  Feed,
  Flow,
  Icon,
  Item,
  Page,
  Panel,
  Pattern,
  Picture,
  Search,
  Section,
  Sheet,
  Sub,
  T,
  Tap,
  useNav,
  useParams,
} from '../components/UI';
export function WebWelcome() {
  const { p, patch, toast } = useApp();
  const [busy, wait] = useState(false);
  if (p.asked || !standalone()) return null;
  const skip = () => patch({ asked: true, enabled: false });
  const enable = async () => {
    wait(true);
    const granted = await permission(true);
    patch({ enabled: true, asked: true });
    wait(false);
    toast(granted === 'granted' ? 'تم تفعيل الإشعارات' : 'تم تفعيل التذكير داخل التطبيق فقط');
  };
  return (
    <Sheet title="تنبيهات الصلاة" open close={skip}>
      <Sub>
        هل تسمح لمِئذان بتذكيرك بمواقيت الصلاة في {p.city[0]}؟ تعمل تنبيهات نسخة الويب أثناء فتحها، ويمكنك
        تعديلها لاحقًا من جرس التنبيهات.
      </Sub>
      <Button icon="notifications-outline" busy={busy} label="السماح بالإشعارات" on={enable} />
      <Button label="ليس الآن" soft on={skip} />
    </Sheet>
  );
}
export function Offline() {
  const { c, toast } = useApp();
  const nav = useNav();
  const [ready, set] = useState(false);
  const [progress, update] = useState(-1);
  const [problem, warn] = useState('');
  const [install, installed] = useState(standalone);
  useEffect(() => {
    if (Platform.OS === 'web') readyOffline().then(set);
  }, []);
  async function prepare() {
    update(0);
    warn('');
    try {
      await cacheApp(update);
      set(true);
      toast('أصبحت مكتباتك متاحة دون إنترنت');
    } catch {
      warn('تعذّر الحفظ. افتح التطبيق مباشرة في متصفّح حديث وتحقق من مساحة التخزين والشبكة.');
    } finally {
      update(-1);
    }
  }
  return (
    <Page title="التثبيت ودون إنترنت">
      <Flow>
        <Panel style={[center, { gap: 10, paddingVertical: 23 }]}>
          <Pattern />
          <Picture name="mark" size={68} />
          <T size={20} weight="bold">
            مِئذان في جيبك
          </T>
          <Sub>رفيق عبادتك أينما كنت</Sub>
        </Panel>
        {Platform.OS === 'web' && (
          <>
            <Section>التثبيت على الهاتف</Section>
            {install ? (
              <Item title="التطبيق مُثبّت" icon="checkmark-circle" />
            ) : canPrompt() ? (
              <Button
                label="تثبيت مِئذان"
                icon="download-outline"
                on={() => {
                  promptInstall()
                    .then(installed)
                    .catch(() => toast('استخدم خيار التثبيت من قائمة المتصفّح'));
                }}
              />
            ) : (
              <Sub>
                افتح مِئذان مباشرة في متصفح الهاتف. في سفاري اختر «مشاركة» ثم «إضافة إلى الشاشة الرئيسية». في
                كروم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» من القائمة.
              </Sub>
            )}
            <Section>القراءة دون اتصال</Section>
            <Sub>
              احفظ التطبيق والنصوص والتفاسير والحديث ومحرّك البحث والمدن وصوت الأذان والفاتحة للعفاسي على هذا
              الجهاز. يحتاج إلى نحو 40 م.ب. قد يحذف المتصفّح البيانات عند انخفاض المساحة.
            </Sub>
            {ready && (
              <T color={c.mint} weight="medium">
                المكتبات محفوظة على هذا الجهاز.
              </T>
            )}
            <Button
              icon="cloud-download-outline"
              label={
                progress >= 0
                  ? `جارٍ الحفظ · ${progress}%`
                  : ready
                    ? 'تحديث النسخة المحفوظة'
                    : 'حفظ المكتبات دون إنترنت'
              }
              busy={progress >= 0}
              on={prepare}
            />
            {!!problem && (
              <T size={14} color={c.danger}>
                {problem}
              </T>
            )}
          </>
        )}
        <Panel style={{ padding: 1 }}>
          <Item
            title="تنزيل التلاوات"
            desc="اختيار السور والقارئ للاستماع دون اتصال"
            icon="headset-outline"
            on={() => nav.navigate('Downloads')}
          />
          <Item
            title="تنبيهات الصلاة"
            desc={Platform.OS === 'web' ? 'تعمل أثناء فتح التطبيق في المتصفّح' : 'مواعيد مجدولة محليًا'}
            icon="notifications-outline"
            on={() => nav.navigate('Alerts')}
          />
        </Panel>
      </Flow>
    </Page>
  );
}
export function Downloads() {
  const { p, c, patch, toast } = useApp();
  const nav = useNav();
  const params = useParams();
  const player = useSound();
  const [voice, choose] = useState(p.reciter);
  const [q, type] = useState('');
  const [s, select] = useState<number>(params?.s || 0);
  const [show, set] = useState(0);
  const [task, save] = useState(0);
  const [progress, update] = useState(0);
  const [error, warn] = useState('');
  const token = useRef<AbortController | null>(null);
  const included = (n: number) => voice === 0 && n === 1;
  const downloaded = (n: number) => included(n) || !!p.downloaded[audioKey(voice, n)];
  const visible = suras.filter(
    (r) =>
      (!show || downloaded(r.n)) &&
      (!q || norm(r.title + ' ' + r.en).includes(norm(q)) || String(r.n) === norm(q))
  );
  useEffect(
    () => () => {
      token.current?.abort();
    },
    []
  );
  async function change() {
    const n = s;
    select(0);
    warn('');
    const id = audioKey(voice, n);
    if (downloaded(n)) {
      if (included(n)) return;
      try {
        await eraseSurah(n, voice);
        patch((old) => {
          const downloaded = { ...old.downloaded };
          delete downloaded[id];
          return { downloaded };
        });
        toast('حُذف التنزيل');
      } catch {
        warn('تعذّر حذف التسجيل.');
      }
      return;
    }
    const control = new AbortController();
    token.current = control;
    save(n);
    update(0);
    try {
      const bytes = await storeSurah(n, voice, update, control);
      patch((old) => ({ downloaded: { ...old.downloaded, [id]: bytes } }));
      toast('اكتمل تنزيل سورة ' + suras[n - 1].title);
    } catch {
      if (!control.signal.aborted)
        warn('تعذّر تنزيل التلاوة. تحقق من الشبكة والمساحة المتاحة ثم أعد المحاولة.');
    } finally {
      token.current = null;
      save(0);
    }
  }
  return (
    <Page title="تنزيل التلاوات" subtitle="استمع إلى السور المحفوظة دون اتصال">
      <View style={{ paddingHorizontal: 17, gap: 10, marginBottom: 10 }}>
        <Chips
          compact
          labels={['العفاسي', 'عبد الباسط', 'الحصري']}
          index={voice}
          on={(i) => {
            if (!task) {
              choose(i);
              warn('');
            }
          }}
        />
        <Search value={q} set={type} hint="اسم السورة أو رقمها" />
        <Chips labels={['كل السور', 'على الجهاز']} index={show} on={set} />
        {!!task && (
          <Panel style={{ padding: 1 }}>
            <Item
              title={`تنزيل سورة ${suras[task - 1].title}`}
              desc={`${progress} من ${suras[task - 1].count} · أبقِ هذه الشاشة مفتوحة`}
              side={
                <Action
                  label="إلغاء التنزيل"
                  name="stop-circle"
                  color={c.danger}
                  on={() => token.current?.abort()}
                />
              }
            />
            <View
              style={{
                alignSelf: 'flex-end',
                width: `${(progress / suras[task - 1].count) * 100}%`,
                height: 3,
                backgroundColor: c.mint,
              }}
            />
          </Panel>
        )}
        {!!error && (
          <T color={c.danger} size={14}>
            {error}
          </T>
        )}
      </View>
      <Feed
        key={`${voice}-${show}`}
        data={visible}
        keyExtractor={(r) => String(r.n)}
        ListEmptyComponent={
          <Empty
            title={q ? 'لا توجد نتائج' : 'لا توجد تنزيلات لهذا القارئ'}
            desc="اختر سورة من قائمة كل السور"
          />
        }
        renderItem={({ item }) => {
          const n = item.n;
          const ready = downloaded(n);
          const size = p.downloaded[audioKey(voice, n)];
          const desc = included(n)
            ? 'مرفقة مع التطبيق'
            : ready
              ? `على الجهاز · ${(size / 1048576).toFixed(1)} م.ب`
              : `${item.count} آية`;
          return (
            <Panel style={{ padding: 2 }}>
              <Item
                title={'سورة ' + item.title}
                desc={desc}
                thumb={
                  <Tap
                    on={() => player.play(n, 1, true, voice)}
                    label={'استمع إلى سورة ' + item.title}
                    style={[center, { width: 42, height: 42 }]}
                  >
                    <Icon
                      name={
                        player.playing && player.track?.voice === voice && player.track.s === n
                          ? 'pause-circle'
                          : 'play-circle-outline'
                      }
                      color={ready ? c.mint : c.gold}
                      size={30}
                    />
                  </Tap>
                }
                side={
                  included(n) ? (
                    <Action
                      name="book-outline"
                      label="قراءة الفاتحة"
                      on={() => nav.navigate('Reader', { s: 1, i: 1 })}
                    />
                  ) : (
                    <Action
                      label={(ready ? 'حذف ' : 'تنزيل ') + item.title}
                      color={task ? c.dim : ready ? c.muted : c.gold}
                      name={ready ? 'trash-outline' : 'download-outline'}
                      on={() => {
                        if (!task) select(n);
                        else toast('انتظر اكتمال التنزيل أو ألغِه أولاً');
                      }}
                    />
                  )
                }
              />
            </Panel>
          );
        }}
      />
      <Sheet
        title={`${downloaded(s) ? 'حذف' : 'تنزيل'} سورة ${suras[s - 1]?.title || ''}`}
        open={s > 0}
        close={() => select(0)}
      >
        <T weight="semi">{reciters[voice]}</T>
        <Sub>
          {downloaded(s)
            ? 'ستُحذف النسخة الصوتية لهذا القارئ فقط.'
            : 'قد تستهلك السور الطويلة بيانات ومساحة كبيرة. يُفضّل استخدام شبكة واي فاي. أبقِ صفحة التنزيلات مفتوحة حتى يكتمل الحفظ.'}
        </Sub>
        <Button label={downloaded(s) ? 'حذف التنزيل' : 'بدء التنزيل'} on={change} />
        <Button soft label="إلغاء" on={() => select(0)} />
      </Sheet>
    </Page>
  );
}
