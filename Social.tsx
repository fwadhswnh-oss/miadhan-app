import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from '@react-navigation/native';
import { Post, useApp } from '../lib/store';
import { cloudConfig, heart, Heart, publish, readCommunity, remove, subscribe } from '../lib/cloud';
import { quoteOf, verseOf, verseName } from '../lib/library';
import {
  Action,
  between,
  Button,
  center,
  Empty,
  Feed,
  Field,
  fill,
  Flow,
  Icon,
  Item,
  Page,
  Panel,
  Picture,
  row,
  Section,
  ShareIt,
  Sheet,
  Sub,
  T,
  Tap,
  useNav,
  useParams,
} from '../components/UI';
const fail = 'تعذّر الاتصال بالمجتمع. تحقّق من الشبكة وإعدادات Supabase.';
function useForum() {
  const { p, patch, toast, day } = useApp();
  const settings = useMemo(() => cloudConfig(p.cloud), [p.cloud]);
  const [remote, sync] = useState<{ owner: string; posts: Post[]; hearts: Heart[] }>({
    owner: '',
    posts: [],
    hearts: [],
  });
  const [busy, wait] = useState(!!settings);
  const [error, warn] = useState(false);
  const load = useCallback(async () => {
    if (settings)
      try {
        const result = await readCommunity(settings);
        sync(result);
        warn(false);
      } catch {
        warn(true);
      } finally {
        wait(false);
      }
  }, [settings]);
  useFocusEffect(
    useCallback(() => {
      if (!settings) return;
      void load();
      let dispose: (() => void) | undefined;
      try {
        dispose = subscribe(settings, load);
      } catch {
        warn(true);
      }
      return () => dispose?.();
    }, [load, settings])
  );
  const v = verseOf(day),
    h = quoteOf(day);
  const base = { name: 'مِئذان', owner: 'app', created_at: '', parent: null };
  const prompts: Post[] = [
    {
      ...base,
      id: 'day-' + day,
      body: `﴿ ${v.t} ﴾\n${verseName(v.s, v.i)}\n\nما الذي تودّ تذكّره من هذه الآية اليوم؟`,
    },
    { ...base, id: 'q' + day, body: `«${h.title}»\n${h.src}\n\nحديث اليوم · HadeethEnc.com v1.8.0` },
    {
      ...base,
      id: 'reading-circle',
      body: 'حلقة القراءة\nأخبرنا إلى أين وصلت في وِردك من القرآن، وشاركنا آية أحببتها.',
    },
  ];
  const posts = [...(settings ? remote.posts : p.posts), ...prompts];
  const owner = settings ? remote.owner : 'local';
  function reaction(id: string) {
    const people = settings
      ? remote.hearts.filter((h) => h.post_id === id).map((h) => h.owner)
      : p.hearts.includes(id)
        ? ['local']
        : [];
    return { count: people.length, liked: people.includes(owner) };
  }
  async function like(id: string) {
    try {
      const { liked } = reaction(id);
      if (settings) {
        await heart(settings, id, liked);
        await load();
      } else patch({ hearts: liked ? p.hearts.filter((s) => s !== id) : [id, ...p.hearts] });
    } catch {
      toast(fail);
    }
  }
  async function write(name: string, body: string, parent: string | null) {
    const author = name.trim() || 'زائر مِئذان';
    if (settings) {
      await publish(settings, author, body, parent);
      await load();
    } else {
      const post: Post = {
        id: 'local' + Date.now(),
        owner,
        name: author,
        body,
        parent,
        created_at: new Date().toISOString(),
      };
      patch((old) => ({ posts: [post, ...old.posts] }));
    }
    if (name.trim()) patch({ name: name.trim() });
  }
  async function erase(id: string) {
    try {
      if (settings) {
        await remove(settings, id);
        await load();
      } else
        patch((old) => ({
          posts: old.posts.filter((s) => s.id !== id && s.parent !== id),
          hearts: old.hearts.filter((s) => s !== id),
        }));
      toast('حُذفت المشاركة');
      return true;
    } catch {
      toast(fail);
      return false;
    }
  }
  return { settings, busy, error, posts, load, owner, reaction, like, write, erase };
}
function PostCard({
  post,
  forum,
  thread = false,
}: {
  post: Post;
  forum: ReturnType<typeof useForum>;
  thread?: boolean;
}) {
  const nav = useNav();
  const { c } = useApp();
  const [confirm, show] = useState(false);
  const { liked, count } = forum.reaction(post.id);
  const comments = forum.posts.filter((p) => p.parent === post.id).length;
  const go = () => nav.navigate('Thread', { id: post.id, post });
  const app = post.owner === 'app';
  return (
    <Panel style={{ gap: 12 }}>
      <View style={[row, { gap: 10 }]}>
        <View style={[center, { height: 42, width: 42, borderRadius: 24, backgroundColor: c.card2 }]}>
          {app ? (
            <Picture name="mark" size={32} />
          ) : (
            <T size={21} weight="bold" color={c.mint}>
              {post.name.charAt(0)}
            </T>
          )}
        </View>
        <View style={fill}>
          <View style={[row, { gap: 5 }]}>
            <T weight="semi" size={16} numberOfLines={1} style={{ flexShrink: 1 }}>
              {post.name}
            </T>
            {app && <Icon name="checkmark-circle" color={c.gold} size={16} />}
          </View>
          <Sub>
            {app
              ? 'من فريق مِئذان'
              : new Date(post.created_at).toLocaleString('ar-JO', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
          </Sub>
        </View>
        {post.owner === forum.owner && (
          <Action name="trash-outline" size={18} label="حذف" color={c.dim} on={() => show(true)} />
        )}
      </View>
      <T
        selectable={thread}
        onPress={thread ? undefined : go}
        numberOfLines={thread ? undefined : 8}
        weight={app ? 'amiri' : 'regular'}
        size={app ? 20 : 16}
        style={{ lineHeight: app ? 34 : 29 }}
      >
        {post.body}
      </T>
      <View style={[row, { gap: 19, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }]}>
        <Tap label="إعجاب" on={() => forum.like(post.id)} style={[row, { gap: 6 }]}>
          <Icon name={liked ? 'heart' : 'heart-outline'} color={liked ? c.danger : c.muted} size={20} />
          <T size={13} color={c.muted}>
            {count || 'أعجبني'}
          </T>
        </Tap>
        {!thread && (
          <Tap label="تعليق" on={go} style={[row, { gap: 6 }]}>
            <Icon name="chatbubble-outline" color={c.muted} size={18} />
            <T size={13} color={c.muted}>
              {comments || 'تعليق'}
            </T>
          </Tap>
        )}
        <View style={fill} />
        <ShareIt text={post.body} dim={30} />
      </View>
      <Sheet open={confirm} close={() => show(false)} title="حذف المشاركة؟">
        <Sub>لا يمكن التراجع عن الحذف.</Sub>
        <Button
          label="حذف"
          on={async () => {
            show(false);
            if ((await forum.erase(post.id)) && thread && !post.parent) nav.goBack();
          }}
        />
        <Button soft label="إلغاء" on={() => show(false)} />
      </Sheet>
    </Panel>
  );
}
export function Community() {
  const nav = useNav();
  const { p, c } = useApp();
  const forum = useForum();
  return (
    <Page
      tab
      title="المجتمع"
      subtitle={forum.settings ? 'مجلس مِئذان' : 'مجلسي على هذا الجهاز'}
    >
      <Feed
        data={forum.posts.filter((x) => !x.parent)}
        keyExtractor={(r) => r.id}
        onReload={forum.load}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 14 }}>
            <Panel on={() => nav.navigate('Compose')} style={[row, { padding: 13, gap: 11 }]}>
              <Icon color={c.gold} name="create-outline" />
              <T size={15} style={fill} color={c.muted}>
                {p.name ? p.name + '، ' : ''}شارك دعاءً أو تأمّلًا…
              </T>
              <View style={[center, { width: 34, height: 34, backgroundColor: c.gold, borderRadius: 13 }]}>
                <Icon name="add" color={c.bg} size={23} />
              </View>
            </Panel>
            {forum.busy && <ActivityIndicator color={c.gold} />}
            {forum.error && <Button label="تعذّر الاتصال · إعادة المحاولة" soft on={forum.load} />}
          </View>
        }
        renderItem={({ item }) => <PostCard post={item} forum={forum} />}
      />
    </Page>
  );
}
export function Compose() {
  const nav = useNav();
  const params = useParams();
  const { c, p, toast } = useApp();
  const forum = useForum();
  const [name, edit] = useState(p.name);
  const [text, type] = useState<string>(params?.text || '');
  const [busy, wait] = useState(false);
  const [error, show] = useState('');
  async function send() {
    wait(true);
    show('');
    try {
      await forum.write(name, text.trim(), null);
      nav.goBack();
      toast(forum.settings ? 'تم النشر' : 'أُضيفت إلى مجلسك المحلي');
    } catch {
      show(fail);
    } finally {
      wait(false);
    }
  }
  return (
    <Page title="مشاركة جديدة" keyboard>
      <Flow>
        <Section>اسم العرض</Section>
        <Field value={name} onChangeText={edit} maxLength={40} placeholder="زائر مِئذان" />
        <Section>المشاركة</Section>
        <Field
          value={text}
          multiline
          maxLength={2400}
          onChangeText={type}
          style={{ minHeight: 185, textAlignVertical: 'top' }}
          placeholder="اكتب دعاءً أو تأمّلًا…"
          returnKeyType="default"
        />
        <View style={between}>
          <Sub>{forum.settings ? 'مرئية لأعضاء المجتمع' : 'مرئية على هذا الجهاز فقط'}</Sub>
          <Sub>{text.length} / 2400</Sub>
        </View>
        {!!error && <T color={c.danger}>{error}</T>}
        <Button
          label={forum.settings ? 'نشر المشاركة' : 'إضافة إلى مجلسي'}
          busy={busy}
          disabled={!text.trim() || text.length > 2400}
          on={send}
          icon="send-outline"
        />
        <Sub>احرص على صحة النقل وذكر المصدر، واحترم خصوصية الآخرين.</Sub>
      </Flow>
    </Page>
  );
}
export function Thread() {
  const { p, toast } = useApp();
  const params = useParams();
  const forum = useForum();
  const [text, type] = useState('');
  const [busy, wait] = useState(false);
  const post = forum.posts.find((t) => t.id === params.id) || params.post;
  async function send() {
    wait(true);
    try {
      await forum.write(p.name, text.trim(), params.id);
      type('');
      Keyboard.dismiss();
    } catch {
      toast(fail);
    } finally {
      wait(false);
    }
  }
  return (
    <Page title="التعليقات" keyboard>
      <Feed
        data={forum.posts.filter((t) => t.parent === params.id)}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <PostCard post={post} thread forum={forum} />
          </View>
        }
        ListEmptyComponent={<Empty icon="chatbubbles-outline" title="لا تعليقات بعد" desc="أضف أول تعليق" />}
        onReload={forum.load}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <PostCard post={item} forum={forum} thread />}
      />
      <View style={[row, { padding: 14, gap: 8 }]}>
        <Field
          value={text}
          style={fill}
          onChangeText={type}
          placeholder="أضف تعليقًا"
          maxLength={500}
          onSubmitEditing={() => text.trim() && send()}
        />
        <Button on={send} busy={busy} label="إرسال" disabled={!text.trim()} />
      </View>
    </Page>
  );
}
export function Connect() {
  const { p, patch, c, toast } = useApp();
  const config = cloudConfig(p.cloud);
  const [url, set] = useState(config?.url || '');
  const [key, type] = useState(config?.key || '');
  const [name, edit] = useState(p.name);
  const [busy, wait] = useState(false);
  const [error, show] = useState('');
  async function copySchema() {
    try {
      await Clipboard.setStringAsync(require('../assets/library/setup.json'));
      toast('تم نسخ أوامر إعداد قاعدة البيانات');
    } catch {
      show('تعذّر النسخ. استخدم ملف supabase/schema.sql المرفق.');
    }
  }
  async function link() {
    const settings = { url: url.trim().replace(/\/+$/, ''), key: key.trim() };
    if (
      !/^https:\/\/[a-z\d-]+\.supabase\.co$/i.test(settings.url) ||
      !/^(sb_publishable_|eyJ)/.test(settings.key)
    )
      return show('تأكّد من رابط المشروع والمفتاح العام publishable أو anon.');
    if (settings.key.startsWith('eyJ')) {
      try {
        if (JSON.parse(atob(settings.key.split('.')[1])).role !== 'anon') throw Error();
      } catch {
        return show('لأمان مشروعك لا تستخدم أي مفتاح سوى المفتاح العام.');
      }
    }
    show('');
    wait(true);
    try {
      await readCommunity(settings);
      patch({ cloud: settings, name: name.trim() });
      toast('تم الربط بنجاح');
    } catch {
      show('تعذّر الربط. تأكّد من إنشاء الجداول وتفعيل الدخول المجهول وصلاحية بيانات المشروع.');
    } finally {
      wait(false);
    }
  }
  return (
    <Page title="حساب المجتمع" keyboard>
      <Flow>
        <Panel style={{ padding: 2 }}>
          <Item
            title={config ? 'مشروع Supabase مُعدّ' : 'الوضع المحلي'}
            desc={
              config ? 'جلسة ضيف على هذا الجهاز' : 'تُحفظ المشاركات محليًا، ويمكنك مشاركتها عبر تطبيقاتك.'
            }
            icon={config ? 'cloud-done-outline' : 'phone-portrait-outline'}
          />
        </Panel>
        <Section>اسم العرض</Section>
        <View style={[row, { gap: 8 }]}>
          <Field value={name} placeholder="اسمك في المجلس" maxLength={40} onChangeText={edit} style={fill} />
          <Button
            label="حفظ"
            soft
            on={() => {
              patch({ name: name.trim() });
              toast('تم حفظ الاسم');
            }}
          />
        </View>
        <Section>إعداد مشروع Supabase</Section>
        <Sub>
          للمشرف: انسخ أوامر إنشاء الجداول وشغّلها مرة واحدة في محرّر SQL لمشروعك، ثم فعّل تسجيل الدخول
          المجهول في Authentication. استخدم نفس المشروع لأعضاء مجلسك.
        </Sub>
        <Button soft icon="code-slash-outline" on={copySchema} label="نسخ أوامر إنشاء الجداول" />
        <Field
          ltr
          value={url}
          onChangeText={set}
          keyboardType="url"
          placeholder="Project URL"
          autoCapitalize="none"
        />
        <Field
          ltr
          value={key}
          onChangeText={type}
          secureTextEntry
          placeholder="Publishable / anon key"
          autoCapitalize="none"
        />
        {!!error && (
          <T color={c.danger} size={14}>
            {error}
          </T>
        )}
        <Button label="اختبار وربط المشروع" on={link} icon="cloud-outline" busy={busy} />
        {p.cloud && (
          <Button
            label="إزالة الربط المخصّص"
            soft
            on={() => {
              patch({ cloud: null });
              set('');
              type('');
              show('');
            }}
          />
        )}
        <Sub>
          لا تضع مفتاح service_role أو مفتاحًا سريًا. يرسل الربط اسم العرض والمشاركات الجديدة والتفاعلات فقط
          إلى المشروع المحدد. لا تُرفع مشاركاتك المحلية تلقائيًا.
        </Sub>
      </Flow>
    </Page>
  );
}
