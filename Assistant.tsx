import React, { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, View } from 'react-native';
import { useApp } from '../lib/store';
import { openSaved } from '../lib/library';
import { answer, answerOpenSource, Response, skill } from '../lib/maani';
import {
  Action,
  between,
  Button,
  Chips,
  center,
  Field,
  fill,
  Icon,
  Page,
  Panel,
  Pattern,
  Picture,
  row,
  Sheet,
  Sub,
  T,
  Tap,
  useNav,
  useParams,
} from '../components/UI';
const suggestions = [
  'آيات عن الصبر',
  'حديث عن بر الوالدين',
  'دعاء فكّ الكرب',
  'متى الصلاة القادمة؟',
  'ما اتجاه القبلة؟',
];
type Message = Response & { mine?: boolean };
export function Assistant() {
  const { p, c, day, patch } = useApp();
  const nav = useNav();
  const args = useParams();
  const [messages, set] = useState<Message[]>([]);
  const [text, type] = useState('');
  const [busy, wait] = useState(false);
  const [config, toggle] = useState(!!args?.settings);
  const [url, edit] = useState(p.ollama);\n  const [openUrl, editOpenUrl] = useState(p.localAiEndpoint);\n  const [openModel, editOpenModel] = useState(p.localAiModel || 'Qwen3-1.7B');\n  const [engine, setEngine] = useState(p.localAiEndpoint ? 1 : 0);
  const [problem, warn] = useState('');
  const list = useRef<FlatList<Message>>(null);
  async function ask(q: string) {
    if (busy || !q.trim()) return;
    type('');
    Keyboard.dismiss();
    wait(true);
    set((v) => [...v, { mine: true, body: q.trim(), links: [] }]);
    setTimeout(() => list.current?.scrollToEnd(), 60);
    try {
      const result = skill(q, p, day) || (await answer(q, p.ollama));
      set((v) => [...v, result]);
    } catch {
      set((v) => [
        ...v,
        { body: 'تعذّر فتح محرك البحث الآن. تحقّق من اتصالك وأعد إرسال السؤال.', links: [] },
      ]);
    } finally {
      wait(false);
      setTimeout(() => list.current?.scrollToEnd(), 160);
    }
  }
  function save() {
    const endpoint = url.trim().replace(/\/+$/, '');
    if (
      endpoint &&
      !/^https:\/\/[\w.:-]+$/.test(endpoint) &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(endpoint)
    ) {
      warn('استخدم عنوان خادم آمنًا يبدأ بـ https://');
      return;
    }
    patch({ ollama: endpoint });
    toggle(false);
    warn('');
  }
  return (
    <Page
      keyboard
      title="مساعد مِئذان"
      subtitle={engine === 1 ? 'ذكاء اصطناعي مفتوح المصدر · llama.cpp' : p.ollama ? 'Qwen 2.5 · مدعوم بمكتبة مِئذان' : 'معاني · بحث دلالي محلي'}
      side={
        <View style={row}>
          {!busy && !!messages.length && (
            <Action on={() => set([])} name="create-outline" label="جلسة جديدة" />
          )}
          <Action name="options-outline" label="إعدادات المساعد" filled on={() => toggle(true)} />
        </View>
      }
    >
      <FlatList
        data={messages}
        ref={list}
        keyExtractor={(_, i) => String(i)}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={fill}
        refreshing={false}
        onRefresh={() => Keyboard.dismiss()}
        contentContainerStyle={{ paddingHorizontal: 17, paddingBottom: 15, gap: 15, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={{ gap: 17, paddingTop: 12 }}>
            <Panel style={{ alignItems: 'center', gap: 9, paddingVertical: 25 }}>
              <Pattern />
              <Picture name="ai" size={66} />
              <T size={21} weight="bold">
                عمّ تبحث اليوم؟
              </T>
              <T size={15} color={c.muted} align="center" style={{ lineHeight: 25 }}>
                ابحث بالمعنى في القرآن والحديث والدعاء، أو اسأل عن الصلاة والقبلة.
              </T>
            </Panel>
            <Sub>جرّب سؤالًا</Sub>
            <View style={[row, { gap: 9, flexWrap: 'wrap' }]}>
              {suggestions.map((q) => (
                <Tap
                  key={q}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 10,
                    borderRadius: 15,
                    backgroundColor: c.card2,
                  }}
                  on={() => ask(q)}
                >
                  <T size={14} color={c.text}>
                    {q}
                  </T>
                </Tap>
              ))}
            </View>
          </View>
        }
        ListFooterComponent={
          busy ? (
            <View style={[row, { gap: 10 }]}>
              <ActivityIndicator color={c.gold} />
              <Sub>أبحث في المصادر…</Sub>
            </View>
          ) : null
        }
        renderItem={({ item: m }) =>
          m.mine ? (
            <View
              style={{
                alignSelf: 'flex-end',
                maxWidth: '87%',
                borderRadius: 19,
                borderBottomRightRadius: 4,
                backgroundColor: c.fill,
                padding: 14,
              }}
            >
              <T color={c.gold}>{m.body}</T>
            </View>
          ) : (
            <View style={{ gap: 9 }}>
              <View style={[row, { gap: 8 }]}>
                <Picture name="ai" size={29} />
                <T weight="semi">مساعد مِئذان</T>
              </View>
              <T selectable size={16} style={{ lineHeight: 29 }}>
                {m.body}
              </T>
              {m.links.map((link) => (
                <Panel key={link.id} on={() => openSaved(nav, link.id)}>
                  <View style={between}>
                    <T color={c.gold} weight="semi" size={14} style={fill} numberOfLines={2}>
                      {link.title}
                    </T>
                    <Icon name="chevron-back" size={16} color={c.dim} />
                  </View>
                  <T
                    numberOfLines={4}
                    weight={link.id[0] === 'q' ? 'verse' : 'amiri'}
                    size={19}
                    style={{ lineHeight: 34, marginTop: 7 }}
                  >
                    {link.body}
                  </T>
                </Panel>
              ))}
              {m.to && <Button label={m.action!} on={() => nav.navigate(m.to)} soft />}
            </View>
          )
        }
      />
      <View style={{ paddingHorizontal: 16, paddingBottom: 13, paddingTop: 7, gap: 6 }}>
        <View style={[row, { gap: 9 }]}>
          <Field
            placeholder="اكتب سؤالك…"
            value={text}
            onChangeText={type}
            returnKeyType="send"
            onSubmitEditing={() => ask(text)}
            maxLength={350}
            style={fill}
          />
          <Tap
            disabled={busy || !text.trim()}
            label="إرسال"
            on={() => ask(text)}
            style={[center, { backgroundColor: c.gold, height: 47, width: 48, borderRadius: 15 }]}
          >
            <Icon name="arrow-up" color={c.bg} size={25} />
          </Tap>
        </View>
        <T color={c.dim} align="center" size={12}>
          للبحث والاستدلال لا للإفتاء. راجع النصوص في مصادرها.
        </T>
      </View>
      <Sheet title="المحرك الذكي" open={config} close={() => toggle(false)}>
        <T weight="semi" color={c.gold}>
          معاني · مفتوح المصدر
        </T>
        <Sub>
          يبحث النموذج المحلي بالعربية والإنجليزية باستخدام التحليل الدلالي الكامن LSA. لا تُرسل أسئلتك إلى
          خادم في هذا الوضع.
        </Sub>
        <T weight="semi">ربط اختياري بخادم Ollama</T>
        <Sub>
          لتلخيص المراجع بنموذج Qwen 2.5:3b، ضع عنوان خادمك الذي يشغّل النموذج. بعد الحفظ، سيُرسل السؤال
          والنصوص ذات الصلة إلى هذا العنوان.
        </Sub>
        <Field
          ltr
          autoCapitalize="none"
          keyboardType="url"
          value={url}
          onChangeText={edit}
          placeholder="https://"
        />
        {!!problem && <T color={c.danger}>{problem}</T>}
        <Button label="حفظ" on={save} />
        <Button
          soft
          label="البحث المحلي فقط"
          on={() => {
            patch({ ollama: '' });
            edit('');
          }}
        />
        <Sub>محرك ثانٍ مستقل ومفتوح المصدر بالكامل: llama.cpp مع نموذج أوزانه مفتوحة مثل Qwen3-1.7B (Apache 2.0). يعمل على خادمك أو جهازك، ولا يحتاج مفتاح API مدفوعًا.</Sub>
        <T weight="semi">عنوان خادم llama.cpp</T>
        <Field
          ltr
          autoCapitalize="none"
          keyboardType="url"
          value={openUrl}
          onChangeText={editOpenUrl}
          placeholder="http://192.168.1.10:8080"
        />
        <T weight="semi">اسم النموذج المحمّل على الخادم</T>
        <Field
          ltr
          autoCapitalize="none"
          value={openModel}
          onChangeText={editOpenModel}
          placeholder="Qwen3-1.7B"
        />
        <Sub>شغّل llama-server مع نموذج GGUF متوافق، واسمح بعنوان موقع مِئذان ضمن CORS. لا تضع الخادم على الإنترنت العام دون حماية.</Sub>
        <Button
          label="حفظ إعداد الذكاء المفتوح"
          on={() => {
            patch({ localAiEndpoint: openUrl.trim().replace(/\\/+$/, ''), localAiModel: openModel.trim() || 'Qwen3-1.7B' });
            setEngine(1);
            toggle(false);
            warn('');
          }}
        />
      </Sheet>
    </Page>
  );
}
