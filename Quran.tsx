import React, { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  arabic,
  digits,
  has,
  loadQuran,
  modes,
  norm,
  parts,
  suras,
  useDebounced,
  useResource,
  verseMark,
  verseName,
} from '../lib/library';
import { useApp } from '../lib/store';
import { useSound, reciters } from '../components/Audio';
import {
  Action,
  between,
  Button,
  center,
  Chips,
  Empty,
  Feed,
  Field,
  fill,
  Icon,
  Item,
  Page,
  Panel,
  Pattern,
  Picture,
  row,
  Save,
  Search,
  Section,
  ShareIt,
  Sheet,
  Stepper,
  Sub,
  T,
  Tap,
  useNav,
  useParams,
  Waiting,
} from '../components/UI';
function NumberBadge({ n }: { n: number }) {
  const { c } = useApp();
  return (
    <View style={[center, { height: 42, width: 42 }]}>
      {[0, 45].map((v) => (
        <View
          key={v}
          style={{
            position: 'absolute',
            width: 32,
            height: 32,
            borderColor: c.gold + '90',
            borderWidth: 1,
            borderRadius: 6,
            transform: [{ rotate: v + 'deg' }],
          }}
        />
      ))}
      <T size={13} color={c.gold} weight="semi" ltr>
        {n}
      </T>
    </View>
  );
}
export function Quran() {
  const { p, c } = useApp();
  const nav = useNav();
  const [index, mode] = useState(0);
  const [q, search] = useState('');
  const query = norm(useDebounced(q));
  const db = useResource(loadQuran);
  const { s, i } = p.last || { s: 1, i: 1 };
  const sound = useSound();
  const data = useMemo(() => {
    if (index === 1)
      return parts
        .map(([s, i, page], n) => ({ s, i, page, n: n + 1, verse: '' }))
        .filter((r) => !query || `${r.n}` === query || norm(suras[r.s - 1].title).includes(query));
    if (index === 2) {
      const results: { s: number; i: number; page: number; n: number; verse: string }[] = [];
      if (!query) return results;
      db.value?.forEach((surah, k) =>
        surah.forEach((a, j) => {
          if (
            has(a[7], query) ||
            norm(a[3]).includes(query) ||
            norm(a[4]).includes(query) ||
            query === `${k + 1}:${j + 1}`
          )
            results.push({ s: k + 1, i: j + 1, page: a[6], n: j + 1, verse: a[0] });
        })
      );
      return results;
    }
    const title = query.replace(/^(سوره|surah|sura)\s+/, '').replace(/[-'\s]/g, '');
    return suras
      .filter(
        (s) =>
          !title ||
          norm(`${s.title} ${s.en}`)
            .replace(/[-'\s]/g, '')
            .includes(title) ||
          title === String(s.n)
      )
      .map((s) => ({ s: s.n, i: 1, page: s.page, n: s.n, verse: '' }));
  }, [query, index, db.value]);
  return (
    <Page
      tab
      title="القرآن الكريم"
      subtitle="114 سورة  ·  30 جزءًا"
      side={
        <View style={[row, { gap: 9 }]}>
          <Action
            name="cloud-download-outline"
            label="تنزيل التلاوات"
            filled
            on={() => nav.navigate('Downloads')}
          />
          <Action
            name="bookmarks-outline"
            label="المحفوظات"
            filled
            on={() => nav.navigate('Favorites', { tab: 1 })}
          />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 17, paddingBottom: 9, gap: 12 }}>
        {!q && index === 0 && (
          <LinearGradient
            colors={['#1f4461', '#192a50']}
            style={{ borderRadius: 21, overflow: 'hidden', borderWidth: 1, borderColor: '#38536d' }}
          >
            <Pattern opacity={0.2} />
            <View style={[row, { padding: 14, gap: 12 }]}>
              <Picture name="read" size={71} />
              <Tap on={() => nav.navigate('Reader', { s, i })} style={fill}>
                <T size={13} color="#ffda9b" weight="medium">
                  {p.last ? 'متابعة القراءة' : 'ابدأ القراءة'}
                </T>
                <T weight="bold" size={21} color="#fff">
                  سورة {suras[s - 1].title}
                </T>
                <T size={12} color="#c8d8ef">
                  الآية {i} · {reciters[p.reciter]}
                </T>
              </Tap>
              <Tap
                label="استماع"
                on={() => (sound.track?.s === s ? sound.pause() : sound.play(s, i))}
                style={[center, { width: 43, height: 43, backgroundColor: '#f6cf89', borderRadius: 25 }]}
              >
                <Icon color="#152646" name={sound.track?.s === s && sound.playing ? 'pause' : 'play'} />
              </Tap>
            </View>
          </LinearGradient>
        )}
        <Search
          value={q}
          set={search}
          hint={['اسم السورة أو رقمها', 'رقم الجزء أو سورة البداية', 'ابحث في الآيات أو اكتب 2:255'][index]}
        />
        <Chips
          compact
          labels={['السور', 'الأجزاء', 'بحث بالآيات', 'ختمتي']}
          index={index}
          on={(k) => (k === 3 ? nav.navigate('Khatma') : mode(k))}
        />
      </View>
      {index === 2 && !db.value ? (
        <Waiting {...db} />
      ) : (
        <Feed
          data={data}
          key={index + query}
          keyExtractor={(r) => `${r.s}-${r.i}`}
          ListEmptyComponent={
            index === 2 && !query ? (
              <Empty title="البحث في 6,236 آية" desc="اكتب كلمة أو أكثر بالعربية أو الإنجليزية" />
            ) : (
              <Empty />
            )
          }
          renderItem={({ item: r }) => {
            const a = suras[r.s - 1];
            return (
              <Panel on={() => nav.navigate('Reader', { s: r.s, i: r.i })} style={{ gap: 6, padding: 13 }}>
                <View style={[row, { gap: 13 }]}>
                  <NumberBadge n={r.n} />
                  <View style={fill}>
                    <T weight="semi" size={17}>
                      {index === 1 ? `الجزء ${r.n}` : `سورة ${a.title}`}
                    </T>
                    <Sub>
                      {index === 1
                        ? verseName(r.s, r.i)
                        : index === 2
                          ? `الآية ${r.i}`
                          : `${a.type}  ·  ${a.count} ${a.count < 11 ? 'آيات' : 'آية'}`}
                    </Sub>
                  </View>
                  <Sub>ص {r.page}</Sub>
                  <Icon name="chevron-back" size={16} color={c.dim} />
                </View>
                {!!r.verse && (
                  <T weight="verse" size={21} numberOfLines={3}>
                    {r.verse}
                  </T>
                )}
              </Panel>
            );
          }}
        />
      )}
    </Page>
  );
}
export function Reader() {
  const nav = useNav();
  const params = useParams();
  const { p, c, patch, record } = useApp();
  const sound = useSound();
  const db = useResource(loadQuran);
  const [s, setS] = useState<number>(params.s);
  const [start, jump] = useState<number>(params.i || 1);
  const [sheet, show] = useState('');
  const [target, type] = useState('');
  const [visible, remember] = useState<number>(start);
  const [extra, more] = useState(0);
  const info = suras[s - 1];
  const here = sound.track?.s === s;
  const list = useRef<FlatList<number>>(null);
  const limit: number | undefined = params.limit;
  const indices = useMemo(
    () =>
      Array.from({ length: info.count - start + 1 }, (_, k) => start + k).filter(
        (i) => !limit || !db.value || db.value[s - 1][i - 1][6] <= limit
      ),
    [info, start, s, limit, db.value]
  );
  const lastPage =
    !!limit && !!db.value && (indices.length < info.count - start + 1 || s === 114 || suras[s].page > limit);
  function go(n: number, k = 1) {
    setS(n);
    jump(k);
    remember(k);
    show('');
    more(0);
    type('');
  }
  const change = useCallback(({ viewableItems }: { viewableItems: { item: number }[] }) => {
    const k = viewableItems[0]?.item;
    if (k) remember(k);
  }, []);
  const config = useMemo(() => ({ itemVisiblePercentThreshold: 20, minimumViewTime: 200 }), []);
  useEffect(() => {
    if (!db.value || visible > info.count || visible < start) return;
    const t = setTimeout(() => {
      patch({ last: { s, i: visible } });
      record((l) => ({ read: Array.from(new Set([...l.read, `${s}:${visible}`])) }));
    }, 400);
    return () => clearTimeout(t);
  }, [s, visible, start, db.value, info.count, patch, record]);
  const playing = sound.track?.i || 0;
  const follow = useEffectEvent(() => {
    if (limit && playing > indices[indices.length - 1]) return;
    if (playing < start) go(s, playing);
    else if (playing !== visible)
      list.current?.scrollToIndex({ index: playing - start, animated: true, viewPosition: 0 });
  });
  useEffect(() => {
    if (!here || !sound.playing || !sound.track?.queue) return;
    const timer = setTimeout(follow, 80);
    return () => clearTimeout(timer);
  }, [playing, here, sound.playing, sound.track?.queue]);
  const t = +digits(target);
  const valid =
    Number.isInteger(t) &&
    t > 0 &&
    t <= info.count &&
    (!limit || !db.value || db.value[s - 1][t - 1][6] <= limit);
  return (
    <Page
      title={`سورة ${info.title}`}
      subtitle={
        limit
          ? `وِرد اليوم حتى صفحة ${limit}`
          : `${info.type}  ·  ${info.count} ${info.count < 11 ? 'آيات' : 'آية'}`
      }
      side={
        <View style={row}>
          <Action
            name="cloud-download-outline"
            label="تنزيل تلاوة السورة"
            on={() => nav.navigate('Downloads', { s: s === 1 && !p.reciter ? undefined : s })}
          />
          <Action name="list-outline" label="انتقال لآية" on={() => show('jump')} />
          <Action name="options-outline" label="خيارات القراءة" on={() => show('options')} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 15, gap: 10, paddingBottom: 9 }}>
        <Chips
          labels={modes}
          compact
          index={p.mode}
          on={(mode) => {
            patch({ mode });
            more(0);
          }}
        />
        <View style={between}>
          <Tap on={() => show('options')} style={[row, { gap: 7 }]}>
            <Icon name="headset-outline" size={18} color={c.gold} />
            <Sub>{reciters[p.reciter]}</Sub>
            <Icon name="chevron-down" color={c.dim} size={13} />
          </Tap>
          <Tap style={[row, { gap: 5 }]} on={() => (here ? sound.pause() : sound.play(s, visible))}>
            <Icon name={here && sound.playing ? 'pause-circle' : 'play-circle'} size={24} color={c.gold} />
            <T weight="medium" color={c.gold} size={14}>
              {here && sound.playing ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            </T>
          </Tap>
        </View>
      </View>
      {!db.value ? (
        <Waiting {...db} />
      ) : (
        <FlatList
          ref={list}
          data={indices}
          key={s + ':' + start}
          onViewableItemsChanged={change}
          viewabilityConfig={config}
          keyExtractor={(i) => String(i)}
          initialNumToRender={6}
          showsVerticalScrollIndicator={false}
          style={fill}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          refreshing={false}
          onRefresh={() => go(s, 1)}
          onScrollToIndexFailed={(a) => {
            if (a.index < indices.length) {
              list.current?.scrollToOffset({ offset: a.index * a.averageItemLength, animated: false });
            }
          }}
          ListHeaderComponent={
            start > 1 ? (
              <Button
                label="عرض السورة من بدايتها"
                icon="arrow-up"
                soft
                on={() => go(s, 1)}
                style={{ marginBottom: 12 }}
              />
            ) : s !== 1 && s !== 9 ? (
              <T weight="verse" align="center" size={24} color={c.gold} style={{ marginVertical: 10 }}>
                {db.value[0][0][0]}
              </T>
            ) : null
          }
          ListFooterComponent={
            <View style={[row, { gap: 10, paddingTop: 6 }]}>
              {s > 1 && (!limit || s > params.s) && (
                <Button soft style={fill} label="السورة السابقة" on={() => go(s - 1)} />
              )}
              {lastPage ? (
                <Button label="العودة إلى ختمتي" style={fill} on={() => nav.goBack()} />
              ) : (
                s < 114 && <Button style={fill} label="السورة التالية" on={() => go(s + 1)} />
              )}
            </View>
          }
          renderItem={({ item: i }) => {
            const a = db.value![s - 1][i - 1];
            const active = here && playing === i;
            const mode = extra === i && p.mode === 0 ? 1 : p.mode;
            return (
              <Panel
                style={{
                  marginBottom: 12,
                  padding: 15,
                  borderColor: active ? c.gold : c.line,
                  backgroundColor: active ? c.fill : c.card,
                }}
              >
                <View style={between}>
                  <View style={[row, { gap: 7 }]}>
                    <T color={c.gold} size={15} weight="semi">
                      {i}
                    </T>
                    <T size={12} color={c.dim}>
                      · جزء {a[5]} · ص {a[6]}
                    </T>
                  </View>
                  <View style={row}>
                    <Action
                      name={active && sound.playing ? 'pause' : 'play'}
                      label={`تشغيل الآية ${i}`}
                      dim={35}
                      size={17}
                      color={c.gold}
                      on={() => sound.play(s, i)}
                    />
                    <Save dim={34} item={verseMark(s, i, a[0])} />
                    <ShareIt dim={34} text={`${a[0]}\n${verseName(s, i)}`} />
                  </View>
                </View>
                <T
                  selectable
                  weight="verse"
                  size={p.font}
                  style={{ marginTop: 8, lineHeight: Math.round(p.font * 2.18) }}
                >
                  {a[0]}{' '}
                  <T weight="amiri" size={p.font - 4} color={c.gold}>
                    ﴿{arabic(i)}﴾
                  </T>
                </T>
                {mode > 0 && (
                  <View
                    style={{ borderColor: c.line, borderTopWidth: 1, marginTop: 12, paddingTop: 11, gap: 7 }}
                  >
                    <T color={c.gold} size={13} weight="semi">
                      {
                        [
                          '',
                          'التفسير الميسّر',
                          'تفسير الجلالين',
                          'Saheeh International',
                          'Muhammad Hamidullah',
                        ][mode]
                      }
                    </T>
                    <T
                      selectable
                      ltr={mode > 2}
                      align={mode > 2 ? 'left' : 'right'}
                      size={Math.max(16, p.font - 8)}
                      color={c.muted}
                      style={{ lineHeight: Math.max(30, (p.font - 8) * 1.8) }}
                    >
                      {String(a[mode])}
                    </T>
                  </View>
                )}
                {p.mode === 0 && (
                  <Tap
                    style={[row, { gap: 4, alignSelf: 'flex-end', marginTop: 6 }]}
                    on={() => more(extra === i ? 0 : i)}
                  >
                    <T color={c.gold} size={13}>
                      {extra === i ? 'إخفاء التفسير' : 'التفسير'}
                    </T>
                    <Icon color={c.gold} name={extra === i ? 'chevron-up' : 'chevron-down'} size={14} />
                  </Tap>
                )}
              </Panel>
            );
          }}
        />
      )}
      <Sheet
        open={!!sheet}
        close={() => show('')}
        title={sheet === 'jump' ? 'الانتقال إلى آية' : 'خيارات القراءة'}
      >
        {sheet === 'jump' ? (
          <>
            <Sub>
              سورة {info.title} · من 1 إلى {indices[indices.length - 1] || info.count}
            </Sub>
            <Field
              keyboardType="number-pad"
              placeholder="رقم الآية"
              value={target}
              onChangeText={type}
              onSubmitEditing={() => valid && go(s, t)}
            />
            <Button label="انتقال" disabled={!valid} on={() => go(s, t)} />
          </>
        ) : (
          <>
            <Panel style={{ padding: 2 }}>
              <Item
                title="حجم الخط"
                side={<Stepper value={p.font} min={19} max={38} on={(font) => patch({ font })} />}
              />
            </Panel>
            <Section>صوت القارئ</Section>
            <Panel style={{ padding: 2 }}>
              {reciters.map((title, i) => (
                <Item
                  key={title}
                  title={title}
                  side={
                    <Icon
                      name={p.reciter === i ? 'checkmark-circle' : 'ellipse-outline'}
                      color={p.reciter === i ? c.gold : c.dim}
                    />
                  }
                  on={() => {
                    patch({ reciter: i });
                    show('');
                    if (here && sound.track?.voice !== i) sound.play(s, playing, true, i);
                  }}
                />
              ))}
            </Panel>
            <Sub>التلاوة عبر الإنترنت أو من السور المنزّلة. زر التكرار في المشغّل يعيد الآية للحفظ.</Sub>
          </>
        )}
      </Sheet>
    </Page>
  );
}
