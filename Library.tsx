import React, { useCallback, useMemo, useState } from 'react';
import { Linking, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  books,
  duas,
  hadith,
  has,
  loadIndex,
  norm,
  openSaved,
  useDebounced,
  useResource,
} from '../lib/library';
import { useApp } from '../lib/store';
import {
  Action,
  between,
  Button,
  center,
  Chips,
  Empty,
  Feed,
  fill,
  Flow,
  Heading,
  Icon,
  Item,
  Page,
  Panel,
  Pattern,
  Picture,
  row,
  Save,
  Search,
  ShareIt,
  Sheet,
  Sub,
  T,
  Tap,
  useNav,
  useParams,
  Waiting,
} from '../components/UI';
const groups = ['حصن المسلم', 'قرآنية', 'الأنبياء', 'عامة'];
function numberOf(n: number, dhikr: boolean) {
  if (n === 1) return dhikr ? 'ذِكر واحد' : 'نصّ واحد';
  if (n === 2) return dhikr ? 'ذِكران' : 'نصّان';
  return `${n} ${dhikr ? (n < 11 ? 'أذكار' : 'ذِكرًا') : n < 11 ? 'نصوص' : 'نصًّا'}`;
}
export function Adhkar() {
  return <Supplications morning />;
}
export function Duas() {
  return <Supplications morning={false} />;
}
function Supplications({ morning }: { morning: boolean }) {
  const { log } = useApp();
  const nav = useNav();
  const [q, type] = useState('');
  const [index, tab] = useState(0);
  const text = norm(useDebounced(q));
  const data = useMemo(() => {
    const ids = morning
      ? duas.filter((d) => d.group === 0)
      : [
          duas[2],
          duas[3],
          ...duas.filter((d) => d.group === 3),
          ...duas.slice(4).filter((d) => d.group === 0),
        ];
    return ids
      .filter((d) => (morning ? !!text || d.id > 1 : index === 0 || d.group === index % 4))
      .map((d) => ({
        ...d,
        hit:
          !text || has(norm(d.title), text)
            ? 0
            : d.items.findIndex((x) => has(norm(x.ref + ' ' + x.text), text)),
      }))
      .filter((r) => r.hit >= 0);
  }, [morning, text, index]);
  function open(s: number, i = 0) {
    nav.navigate('DhikrReader', { s, i });
  }
  return (
    <Page
      tab={morning}
      title={morning ? 'الأذكار' : 'مكتبة الأدعية'}
      subtitle={morning ? 'وِردك اليومي وحصن المسلم' : 'أدعية القرآن والأنبياء وجوامع الدعاء'}
      side={
        <Action
          label="المحفوظات"
          name="bookmarks-outline"
          filled
          on={() => nav.navigate('Favorites', { tab: 3 })}
        />
      }
    >
      <View style={{ paddingHorizontal: 17, gap: 12, paddingBottom: 8 }}>
        <Search value={q} set={type} hint={morning ? 'ابحث في الأذكار' : 'ابحث في الأدعية والمناسبات'} />
        {!morning && (
          <Chips
            compact
            labels={['الكل', 'قرآنية', 'الأنبياء', 'عامة', 'حصن المسلم']}
            index={index}
            on={tab}
          />
        )}
      </View>
      <Feed
        data={data}
        key={text + index}
        keyExtractor={(r) => String(r.id)}
        ListEmptyComponent={<Empty />}
        ListHeaderComponent={
          morning && !q ? (
            <View style={{ gap: 14, marginBottom: 8 }}>
              <View style={[row, { gap: 12 }]}>
                {[0, 1].map((n) => (
                  <Tap key={n} style={fill} on={() => open(n)}>
                    <LinearGradient
                      colors={n ? ['#393864', '#242748'] : ['#68503c', '#3f3040']}
                      style={{ borderRadius: 21, padding: 14, overflow: 'hidden', gap: 5 }}
                    >
                      <Pattern opacity={0.19} />
                      <Picture name={n ? 'moon' : 'sun'} size={55} />
                      <T color="white" weight="semi" size={18}>
                        {duas[n].title}
                      </T>
                      <T color="#e1e3f1" size={12}>
                        {duas[n].items.filter((x, k) => (log.dhikr[`d${n}:${k}`] || 0) >= x.count).length} من{' '}
                        {duas[n].items.length} مكتمل
                      </T>
                    </LinearGradient>
                  </Tap>
                ))}
              </View>
              <Panel style={{ padding: 1 }}>
                <Item
                  title="مكتبة الأدعية"
                  desc="أدعية قرآنية وأدعية الأنبياء وأدعية عامة"
                  on={() => nav.navigate('Duas')}
                  thumb={<Picture name="dua" />}
                />
              </Panel>
              <Heading title="أذكار ومناسبات" action="المسبحة" on={() => nav.navigate('Tasbih')} />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Panel style={{ padding: 1 }}>
            <Item
              on={() => open(item.id, item.hit)}
              title={item.title}
              desc={`${groups[item.group]} · ${numberOf(item.items.length, morning)}`}
              icon={
                item.group === 1
                  ? 'book-outline'
                  : item.group === 2
                    ? 'moon-outline'
                    : item.group === 3
                      ? 'heart-outline'
                      : 'leaf-outline'
              }
            />
          </Panel>
        )}
      />
    </Page>
  );
}
export function DhikrReader() {
  const params = useParams();
  const { c, log, record, toast } = useApp();
  const s: number = params.s;
  const topic = duas[s];
  const [i, select] = useState<number>(params.i || 0);
  const [show, toggle] = useState(false);
  const a = topic.items[i];
  const n = topic.items.length;
  const id = `d${s}:${i}`;
  const count = log.dhikr[id] || 0;
  const done = count >= a.count;
  function mark(value: number) {
    record((l) => ({ dhikr: { ...l.dhikr, [id]: value } }));
    if (value) {
      Haptics.selectionAsync().catch(() => {});
      if (value === a.count && i === n - 1) toast('تقبّل الله منك');
    }
  }
  return (
    <Page
      title={topic.title}
      subtitle={`${i + 1} من ${n}`}
      side={<Action name="list-outline" label="قائمة النصوص" on={() => toggle(true)} filled />}
    >
      <View
        style={{
          height: 4,
          borderRadius: 3,
          marginHorizontal: 19,
          backgroundColor: c.line,
          alignItems: 'flex-end',
          marginBottom: 10,
        }}
      >
        <View
          style={{ width: `${((i + 1) / n) * 100}%`, height: 4, borderRadius: 2, backgroundColor: c.gold }}
        />
      </View>
      <Feed
        key={id}
        data={[a]}
        keyExtractor={() => id}
        renderItem={() => (
          <Panel style={{ gap: 12 }}>
            <View style={between}>
              <T color={c.gold} weight="medium" size={13}>
                {a.count > 1 ? `التكرار: ${a.count}` : groups[topic.group]}
              </T>
              <View style={row}>
                <Save item={{ title: topic.title, id, body: a.text }} />
                <ShareIt text={`${a.text}\n${a.ref}`} />
              </View>
            </View>
            <T
              selectable
              size={24}
              align="center"
              weight={topic.group === 1 || topic.group === 2 ? 'verse' : 'amiri'}
              style={{ lineHeight: 47 }}
            >
              {a.text}
            </T>
            <T align="center" weight="medium" size={14} color={c.muted}>
              {a.ref}
            </T>
            <View style={[row, center, { gap: 8 }]}>
              <Action label="تصفير العداد" name="refresh-outline" color={c.dim} on={() => mark(0)} />
              <T color={done ? c.mint : c.gold} weight="semi">
                {done ? 'مكتمل' : `تبقّى ${a.count - count}`}
              </T>
            </View>
          </Panel>
        )}
      />
      <View style={{ paddingHorizontal: 17, paddingBottom: 14, gap: 11 }}>
        <Button
          label={
            done
              ? i === n - 1
                ? 'التكرار من البداية'
                : 'النص التالي'
              : `${topic.group === 0 ? 'تسبيح' : 'قرأت'}  ·  ${count} من ${a.count}`
          }
          on={() => {
            if (!done) {
              mark(count + 1);
              return;
            }
            if (i + 1 < n) {
              select(i + 1);
              return;
            }
            record((l) => ({
              dhikr: Object.fromEntries(Object.entries(l.dhikr).filter(([id]) => !id.startsWith(`d${s}:`))),
            }));
            select(0);
          }}
          icon={done ? 'checkmark-circle' : 'finger-print-outline'}
        />
        <View style={between}>
          <Tap on={() => select(i - 1)} disabled={i === 0} style={[row, { gap: 5 }]}>
            <Icon name="chevron-forward" size={17} />
            <T>السابق</T>
          </Tap>
          <Sub>
            {i + 1} من {n}
          </Sub>
          <Tap on={() => select(i + 1)} disabled={i === n - 1} style={[row, { gap: 5 }]}>
            <T>التالي</T>
            <Icon name="chevron-back" size={17} />
          </Tap>
        </View>
      </View>
      <Sheet title={topic.title} open={show} close={() => toggle(false)}>
        <View style={{ height: 365 }}>
          <Feed
            data={topic.items}
            keyExtractor={(_, k) => String(k)}
            contentContainerStyle={{ paddingHorizontal: 0 }}
            renderItem={({ item, index }) => (
              <Panel
                on={() => {
                  select(index);
                  toggle(false);
                }}
              >
                <T size={13} color={c.gold}>
                  {index + 1} · {item.ref}
                </T>
                <T numberOfLines={2} weight="amiri" size={18}>
                  {item.text}
                </T>
              </Panel>
            )}
          />
        </View>
      </Sheet>
    </Page>
  );
}
export function Ahadith() {
  const db = useResource(loadIndex);
  const { c } = useApp();
  const nav = useNav();
  const [q, type] = useState('');
  const [tab, select] = useState(0);
  const [explained, filter] = useState(false);
  const query = norm(useDebounced(q, 240));
  const data = useMemo(() => {
    const words = query.split(' ');
    return db.value?.filter(
      (x) =>
        (tab === 0 || x[0][0] === ' ebm'[tab]) &&
        (!explained || x[5]) &&
        (!query || x[0].slice(1) === query || words.every((w) => x[4].includes(w) || norm(x[2]).includes(w)))
    );
  }, [tab, query, explained, db.value]);
  return (
    <Page
      title="موسوعة الحديث"
      subtitle="15,952 رواية  ·  12,616 مع شرح"
      side={
        <Action name="bookmarks-outline" label="المحفوظات" on={() => nav.navigate('Favorites', { tab: 2 })} />
      }
    >
      <View style={{ paddingHorizontal: 17, gap: 10 }}>
        <Search value={q} set={type} hint="نص الحديث أو الراوي أو الرقم" />
        <Chips labels={['الكل', 'الموسوعة', 'البخاري', 'مسلم']} index={tab} on={select} />
        <View style={[between, { paddingVertical: 5 }]}>
          <Sub>{data ? `${data.length.toLocaleString('en-US')} رواية` : ''}</Sub>
          <Tap style={[row, { gap: 6 }]} on={() => filter(!explained)}>
            <Icon
              name={explained ? 'checkbox' : 'square-outline'}
              color={explained ? c.gold : c.dim}
              size={19}
            />
            <T size={14} color={explained ? c.gold : c.muted}>
              المشروحة فقط
            </T>
          </Tap>
        </View>
      </View>
      {!db.value ? (
        <Waiting {...db} />
      ) : (
        <Feed
          key={`${tab}${query}${explained}`}
          data={data}
          ListEmptyComponent={<Empty />}
          keyExtractor={(x) => x[0]}
          initialNumToRender={5}
          renderItem={({ item: x }) => (
            <Panel style={{ gap: 8 }} on={() => nav.navigate('Hadith', { id: x[0] })}>
              <View style={between}>
                <T color={c.gold} weight="medium" size={13}>
                  {x[0][0] === 'e' ? 'HadeethEnc.com · v1.8.0' : books[x[0][0]]}
                </T>
                <Sub>رقم {x[0].slice(1)}</Sub>
              </View>
              <T weight="amiri" size={20} style={{ lineHeight: 34 }} numberOfLines={3}>
                {x[1]}
              </T>
              <View style={between}>
                <T numberOfLines={1} color={c.muted} size={13} style={fill}>
                  {x[3] ? `${x[3]} · ${x[2]}` : x[5] ? 'النص والشرح' : 'نص الرواية'}
                </T>
                <Icon name="chevron-back" size={17} color={c.dim} />
              </View>
            </Panel>
          )}
        />
      )}
    </Page>
  );
}
export function Hadith() {
  const { id } = useParams() as { id: string };
  const loader = useCallback(() => hadith(id), [id]);
  const db = useResource(loader);
  const { c } = useApp();
  const x = db.value;
  const book = id[0];
  const title = `${books[book]} · ${id.slice(1)}`;
  return (
    <Page
      title="الحديث وشرحه"
      subtitle={title}
      side={
        x ? (
          <View style={row}>
            <Save item={{ id, title, body: x.title === title ? x.text : x.title }} />
            <ShareIt text={`${x.text}\n${x.source}\n${x.url ? x.url + ' · v1.8.0' : title}`} />
          </View>
        ) : null
      }
    >
      {!x ? (
        <Waiting {...db} />
      ) : (
        <Flow>
          <Panel style={{ gap: 10 }}>
            {!!x.category && (
              <T weight="semi" color={c.gold} size={14}>
                {x.category}
              </T>
            )}
            <T weight="amiri" selectable size={22} style={{ lineHeight: 41 }}>
              {x.text}
            </T>
            <T color={c.mint} weight="medium" size={14}>
              {x.grade ? `${x.grade} · ` : ''}
              {x.source}
            </T>
          </Panel>
          {!!x.explanation && (
            <Panel style={{ gap: 7 }}>
              <T weight="semi" color={c.gold} size={18}>
                {book === 'e' ? 'شرح الحديث' : book === 'b' ? 'فتح الباري · ابن حجر' : 'المنهاج · النووي'}
              </T>
              <T
                selectable
                size={book === 'e' ? 17 : 20}
                weight={book === 'e' ? 'regular' : 'amiri'}
                style={{ lineHeight: 35 }}
              >
                {x.explanation}
              </T>
            </Panel>
          )}
          {[
            [x.more, 'فوائد الحديث'],
            [x.words, 'معاني الكلمات'],
            [x.ref, 'المراجع'],
          ].map(
            ([txt, key]) =>
              !!txt &&
              txt.length > 5 && (
                <Panel key={key} style={{ gap: 7 }}>
                  <T weight="semi" color={c.gold} size={16}>
                    {key}
                  </T>
                  <T selectable size={15} style={{ lineHeight: 30 }}>
                    {txt}
                  </T>
                </Panel>
              )
          )}
          {x.url && (
            <Button
              on={() => Linking.openURL(x.url!)}
              soft
              label="HadeethEnc.com · v1.8.0"
              icon="open-outline"
            />
          )}
        </Flow>
      )}
    </Page>
  );
}
export function Favorites() {
  const { p, c } = useApp();
  const nav = useNav();
  const params = useParams();
  const [tab, set] = useState<number>(params?.tab || 0);
  const rows = p.marks.filter(
    (m) => tab === 0 || (tab === 1 ? 'q' : tab === 2 ? 'emb' : 'd').includes(m.id[0])
  );
  return (
    <Page title="المحفوظات">
      <View style={{ padding: 15, paddingTop: 5 }}>
        <Chips compact index={tab} on={set} labels={['الكل', 'آيات', 'أحاديث', 'أدعية وأذكار']} />
      </View>
      <Feed
        data={rows}
        keyExtractor={(m) => m.id}
        ListEmptyComponent={
          <Empty
            title="لا توجد محفوظات هنا"
            desc="اضغط على علامة الحفظ بجوار أي نص لتجده هنا."
            icon="bookmarks-outline"
          />
        }
        renderItem={({ item }) => (
          <Panel>
            <View style={between}>
              <Tap on={() => openSaved(nav, item.id)} style={fill} hit={6}>
                <T weight="medium" size={14} color={c.gold}>
                  {item.title}
                </T>
              </Tap>
              <Save item={item} />
            </View>
            <Tap on={() => openSaved(nav, item.id)}>
              <T
                size={20}
                weight={item.id.startsWith('q') ? 'verse' : 'amiri'}
                numberOfLines={3}
                style={{ lineHeight: 35 }}
              >
                {item.body}
              </T>
            </Tap>
          </Panel>
        )}
      />
    </Page>
  );
}
