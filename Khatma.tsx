import React, { useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../lib/store';
import { gregorian } from '../lib/astronomy';
import { quota, pages } from '../lib/plan';
import { digits, verseName } from '../lib/library';
import {
  between,
  Button,
  Chips,
  Field,
  Flow,
  Heading,
  Icon,
  Item,
  Page,
  Panel,
  Pattern,
  Picture,
  row,
  Section,
  ShareIt,
  Sheet,
  Sub,
  T,
  useNav,
} from '../components/UI';
export function Khatma() {
  const { p, c, day, patch, toast } = useApp();
  const { plan } = p;
  const nav = useNav();
  const [duration, choose] = useState(30);
  const [text, type] = useState('1');
  const [sheet, show] = useState('');
  const first = +digits(text);
  const valid = Number.isInteger(first) && first >= 1 && first <= 604;
  const lengths = [7, 15, 30, 60, 90];
  if (!plan)
    return (
      <Page title="ختمتي" keyboard>
        <Flow>
          <Panel style={{ alignItems: 'center', gap: 11, padding: 26 }}>
            <Pattern />
            <Picture name="read" size={88} />
            <T weight="bold" size={22}>
              وِرد على قدر وقتك
            </T>
            <T align="center" color={c.muted} style={{ lineHeight: 25 }}>
              حدّد مدّة الختمة وصفحة البداية. تتوزّع الصفحات المتبقّية كل يوم حسب ما أنجزته وموعد الختم.
            </T>
          </Panel>
          <Section>مدّة الختمة بالأيام</Section>
          <Chips
            labels={lengths.map(String)}
            index={lengths.indexOf(duration)}
            on={(i) => choose(lengths[i])}
          />
          <Section>صفحة البداية · من 1 إلى 604</Section>
          <Field value={text} keyboardType="number-pad" maxLength={3} onChangeText={type} selectTextOnFocus />
          {valid ? (
            <Panel style={{ padding: 2 }}>
              <Item
                icon="calendar-outline"
                title={`موعد الختم: ${gregorian(day + duration - 1)}`}
                desc={`وِرد اليوم من صفحة ${first} إلى صفحة ${first + Math.ceil((605 - first) / duration) - 1}`}
              />
            </Panel>
          ) : (
            <T size={14} color={c.danger}>
              اختر رقم صفحة بين 1 و604.
            </T>
          )}
          <Button
            label="بدء الختمة"
            icon="book-outline"
            disabled={!valid}
            on={() => {
              patch({ plan: { first, next: first, start: day, duration, lastCheck: -1, lastFrom: first } });
              toast('بارك الله لك في وِردك');
            }}
          />
        </Flow>
      </Page>
    );
  const { days, from, to, deadline, checked, complete, done, total, percent } = quota(plan, day);
  const message = `ختمتي في مِئذان · ${plan.duration} يومًا\n${complete ? 'أتممت وِرد الختمة بحمد الله' : `وِرد ${gregorian(day)}: من صفحة ${from} إلى صفحة ${to}`}\nأنجزت ${done} من ${total} صفحة.`;
  function finish() {
    show('');
    if (!plan) return;
    if (sheet === 'reset') {
      patch({ plan: null });
      type('1');
      return;
    }
    if (checked) {
      patch({ plan: { ...plan, next: plan.lastFrom, lastCheck: -1 } });
      toast('أُعيد فتح وِرد اليوم');
      return;
    }
    patch({ plan: { ...plan, next: to + 1, lastCheck: day, lastFrom: from } });
    toast(to === 604 ? 'هنيئًا لك، تقبّل الله منك' : 'اكتمل وِرد اليوم');
  }
  return (
    <Page title="ختمتي" subtitle={`خطة ${plan.duration} يومًا`} side={<ShareIt text={message} />}>
      <Flow>
        <LinearGradient
          colors={['#213960', '#17334a']}
          style={{ borderRadius: 23, padding: 21, gap: 12, overflow: 'hidden' }}
        >
          <Pattern />
          <View style={between}>
            <T color="white" weight="bold" size={22}>
              {complete ? 'اكتملت الختمة' : 'تقدّم الختمة'}
            </T>
            <T weight="bold" color="#ffdb9a" size={23} ltr>
              {percent}%
            </T>
          </View>
          <View style={{ height: 8, borderRadius: 4, alignItems: 'flex-end', backgroundColor: '#ffffff29' }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: '#61dcca', width: `${percent}%` }} />
          </View>
          <T color="#d3e2f7">
            {done} من {total} صفحة
          </T>
        </LinearGradient>
        {(!complete || checked) && (
          <Panel style={{ gap: 13 }}>
            <View style={between}>
              <Heading title={checked ? 'وِرد اليوم مكتمل' : 'وِرد اليوم'} />
              <Icon name={checked ? 'checkmark-circle' : 'book-outline'} color={checked ? c.mint : c.gold} />
            </View>
            <T weight="semi" size={18}>
              من صفحة {from} إلى صفحة {to}
            </T>
            <Sub>بداية الوِرد: {verseName(...pages[from - 1])}</Sub>
            <Button
              label={checked ? 'مراجعة الوِرد' : 'قراءة الوِرد'}
              icon="book-outline"
              on={() => nav.navigate('Reader', { s: pages[from - 1][0], i: pages[from - 1][1], limit: to })}
            />
            <Button
              label={checked ? 'التراجع عن الإتمام' : 'تسجيل إتمام الوِرد'}
              icon={checked ? 'arrow-undo-outline' : 'checkmark-circle-outline'}
              on={() => show('finish')}
              soft
            />
          </Panel>
        )}
        <Panel style={{ padding: 3 }}>
          <Item
            icon="calendar-outline"
            title={`موعد الختم: ${gregorian(deadline)}`}
            desc={
              complete
                ? 'تقبّل الله تلاوتك'
                : deadline < day
                  ? 'تجاوزت الموعد. يمكنك إكمال ما تبقّى في أي وقت.'
                  : `متبقّي ${days} من الأيام شاملة اليوم`
            }
          />
        </Panel>
        <Sub>يُسجّل الإتمام باختيارك فقط. إذا فاتك يوم، تُوزّع صفحاته على الأيام الباقية تلقائيًا.</Sub>
        <View style={row}>
          <Button
            soft
            label={complete ? 'بدء خطة جديدة' : 'إلغاء الخطة'}
            icon="refresh-outline"
            on={() => show('reset')}
          />
        </View>
        <Sheet
          open={!!sheet}
          title={
            sheet === 'reset'
              ? 'إنهاء الخطة الحالية؟'
              : checked
                ? 'إعادة فتح الوِرد؟'
                : 'هل أتممت وِرد اليوم؟'
          }
          close={() => show('')}
        >
          <Sub>
            {sheet === 'reset'
              ? 'سيُحذف تقدّم الخطة دون التأثير في المحفوظات وآخر قراءة.'
              : `من الصفحة ${from} حتى نهاية الصفحة ${to}.`}
          </Sub>
          <Button label="تأكيد" on={finish} />
          <Button soft label="رجوع" on={() => show('')} />
        </Sheet>
      </Flow>
    </Page>
  );
}
