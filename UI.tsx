import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  FlatListProps,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
  StyleProp,
} from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useApp, Saved } from '../lib/store';
import { PlayerDock } from './Audio';
export const row: ViewStyle = { flexDirection: 'row-reverse', alignItems: 'center', direction: 'ltr' };
export const between: ViewStyle = { ...row, justifyContent: 'space-between' };
export const center: ViewStyle = { alignItems: 'center', justifyContent: 'center' };
export const fill: ViewStyle = { flex: 1 };
export const useNav = () => useNavigation<any>();
export const useParams = () => useRoute<any>().params;
export const art = {
  qibla: require('../assets/art/qibla.png'),
  tasbih: require('../assets/art/tasbih.png'),
  dua: require('../assets/art/dua.png'),
  ai: require('../assets/art/ai.png'),
  books: require('../assets/art/books.png'),
  read: require('../assets/art/read.png'),
  sun: require('../assets/art/sun.png'),
  moon: require('../assets/art/moon.png'),
  sky: require('../assets/art/twilight.jpg'),
  pattern: require('../assets/art/arabesque.png'),
  mark: require('../assets/art/mark.png'),
  word: require('../assets/art/word.png'),
};
export type IName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, color, size = 22 }: { name: IName; color?: string; size?: number }) {
  const { c } = useApp();
  return <Ionicons name={name} color={color || c.text} size={size} selectable={false} />;
}
const fonts = {
  regular: 'Plex',
  medium: 'Medium',
  semi: 'Semi',
  bold: 'Bold',
  verse: 'Uthman',
  amiri: 'Amiri',
};
export function T({
  size = 15,
  color,
  weight = 'regular',
  align = 'right',
  ltr = false,
  style,
  children,
  ...props
}: TextProps & {
  size?: number;
  color?: string;
  weight?: keyof typeof fonts;
  align?: 'center' | 'left' | 'right';
  ltr?: boolean;
}) {
  const { c } = useApp();
  const arabic = weight === 'amiri' || weight === 'verse';
  const dir = ltr ? 'ltr' : 'rtl';
  return (
    <Text
      {...props}
      maxFontSizeMultiplier={1.26}
      style={[
        {
          fontFamily: fonts[weight],
          color: color || c.text,
          fontSize: size,
          lineHeight: Math.ceil(size * (arabic ? 2.02 : 1.5)),
          writingDirection: dir,
          direction: dir,
          textAlign: align,
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Picture({ name, size = 46 }: { name: keyof typeof art; size?: number }) {
  return <Image source={art[name]} contentFit="contain" style={{ width: size, height: size }} />;
}
export function Pattern({ opacity = 0.19 }: { opacity?: number }) {
  return (
    <Image
      source={art.pattern}
      contentFit="fill"
      style={[StyleSheet.absoluteFill, { opacity }]}
      pointerEvents="none"
    />
  );
}
export function Tap({
  on,
  children,
  style,
  disabled,
  label,
  hit = 0,
}: {
  on?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  label?: string;
  hit?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={hit}
      disabled={disabled || !on}
      accessibilityLabel={label}
      onPress={on}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.67, transform: [{ scale: 0.982 }] },
        disabled && { opacity: 0.45 },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Action({
  name,
  on,
  color,
  label,
  filled = false,
  size = 22,
  dim = 39,
}: {
  name: IName;
  on: () => void;
  color?: string;
  label: string;
  filled?: boolean;
  size?: number;
  dim?: number;
}) {
  const { c } = useApp();
  return (
    <Tap
      on={on}
      label={label}
      style={{
        ...center,
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        backgroundColor: filled ? c.card2 : 'transparent',
      }}
      hit={2}
    >
      <Icon name={name} size={size} color={color} />
    </Tap>
  );
}
export function Button({
  label,
  on,
  icon,
  soft = false,
  disabled,
  busy,
  style,
}: {
  label: string;
  on: () => void;
  icon?: IName;
  soft?: boolean;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useApp();
  const color = soft ? c.gold : c.dark ? '#18223a' : '#fff';
  return (
    <Tap
      style={[
        row,
        center,
        {
          borderRadius: 15,
          minHeight: 48,
          paddingHorizontal: 15,
          paddingVertical: 10,
          backgroundColor: soft ? c.fill : c.gold,
          gap: 8,
        },
        style,
      ]}
      disabled={disabled || busy}
      on={on}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : icon ? (
        <Icon name={icon} size={20} color={color} />
      ) : null}
      <T weight="semi" size={15} color={color} align="center">
        {label}
      </T>
    </Tap>
  );
}
export function Panel({
  children,
  on,
  style,
}: {
  children: React.ReactNode;
  on?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useApp();
  const s: StyleProp<ViewStyle> = [
    {
      padding: 16,
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
    },
    style,
  ];
  return on ? (
    <Tap on={on} style={s}>
      {children}
    </Tap>
  ) : (
    <View style={s}>{children}</View>
  );
}
export function Sub({ children, style }: { children: React.ReactNode; style?: TextProps['style'] }) {
  const { c } = useApp();
  return (
    <T color={c.muted} size={13} style={style}>
      {children}
    </T>
  );
}
export function Item({
  title,
  desc,
  icon,
  on,
  side,
  thumb,
  color,
  style,
}: {
  title: string;
  desc?: string;
  icon?: IName;
  on?: () => void;
  side?: React.ReactNode;
  thumb?: React.ReactNode;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useApp();
  const s = [row, { gap: 12, minHeight: 62, paddingHorizontal: 14, paddingVertical: 11 }, style];
  const content = (
    <>
      {thumb ||
        (!!icon && (
          <View style={[center, { backgroundColor: c.card2, width: 39, height: 39, borderRadius: 13 }]}>
            <Icon name={icon!} size={21} color={color || c.gold} />
          </View>
        ))}
      <View style={fill}>
        <T weight="semi" size={15}>
          {title}
        </T>
        {!!desc && <Sub>{desc}</Sub>}
      </View>
      {side || (on && <Icon name="chevron-back" color={c.dim} size={17} />)}
    </>
  );
  return on ? (
    <Tap on={on} style={s}>
      {content}
    </Tap>
  ) : (
    <View style={s}>{content}</View>
  );
}
export function Toggle({ value, on, label }: { value: boolean; on: (v: boolean) => void; label: string }) {
  const { c } = useApp();
  return (
    <Switch
      {...(Platform.OS === 'web' ? { activeThumbColor: '#ffe2a8' } : {})}
      accessibilityLabel={label}
      value={value}
      onValueChange={on}
      thumbColor={value ? '#ffe2a8' : '#cbd5e1'}
      trackColor={{ false: c.sky, true: '#a77a35' }}
    />
  );
}
export function Heading({ title, action, on }: { title: string; action?: string; on?: () => void }) {
  const { c } = useApp();
  return (
    <View style={[between, { minHeight: 32 }]}>
      <T weight="bold" size={19}>
        {title}
      </T>
      {!!on && (
        <Tap on={on} style={[row, { gap: 4 }]} hit={8}>
          <T color={c.gold} weight="medium" size={13}>
            {action || 'عرض الكل'}
          </T>
          <Icon name="chevron-back" size={15} color={c.gold} />
        </Tap>
      )}
    </View>
  );
}
export function Section({ children }: { children: React.ReactNode }) {
  const { c } = useApp();
  return (
    <T weight="semi" size={14} color={c.gold} style={{ marginTop: 8, marginHorizontal: 3 }}>
      {children}
    </T>
  );
}
export function Rule() {
  const { c } = useApp();
  return <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 14 }} />;
}
export function Page({
  children,
  title,
  subtitle,
  side,
  tab = false,
  noHead = false,
  keyboard = false,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  side?: React.ReactNode;
  tab?: boolean;
  noHead?: boolean;
  keyboard?: boolean;
}) {
  const nav = useNav(),
    { c } = useApp();
  return (
    <SafeAreaView
      edges={tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor: c.bg, direction: 'ltr' }}
    >
      {!noHead && (
        <View
          style={[
            row,
            { paddingHorizontal: tab ? 19 : 12, gap: 10, minHeight: tab ? 78 : 67, paddingVertical: 10 },
          ]}
        >
          {!tab && <Action name="chevron-forward" filled label="رجوع" on={() => nav.goBack()} />}
          <View style={fill}>
            <T weight="bold" size={tab ? 26 : 20} numberOfLines={1}>
              {title}
            </T>
            {!!subtitle && <Sub>{subtitle}</Sub>}
          </View>
          {side}
        </View>
      )}
      <KeyboardAvoidingView
        style={fill}
        enabled={keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      >
        {children}
      </KeyboardAvoidingView>
      {!tab && <PlayerDock />}
    </SafeAreaView>
  );
}
export function Feed<A>({
  onReload,
  contentContainerStyle,
  ...props
}: FlatListProps<A> & { onReload?: () => Promise<unknown> | void }) {
  const { c } = useApp();
  const [refreshing, set] = useState(false);
  const [revision, bump] = useState(0);
  return (
    <FlatList<A>
      style={{ flex: 1 }}
      extraData={revision}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      refreshing={refreshing}
      onRefresh={async () => {
        set(true);
        try {
          await onReload?.();
          bump((i) => i + 1);
        } finally {
          setTimeout(() => set(false), 350);
        }
      }}
      ItemSeparatorComponent={Gap}
      contentContainerStyle={[
        { paddingHorizontal: 17, paddingTop: 6, paddingBottom: 30, flexGrow: 1, backgroundColor: c.bg },
        contentContainerStyle,
      ]}
      {...props}
    />
  );
}
function Gap() {
  return <View style={{ height: 11 }} />;
}
export function Flow({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Feed
      data={[1]}
      keyExtractor={() => 'content'}
      renderItem={() => <View style={[{ gap: 12 }, style]}>{children}</View>}
      initialNumToRender={1}
    />
  );
}
export function Field({ ltr = false, style, ...props }: TextInputProps & { ltr?: boolean }) {
  const { c } = useApp();
  return (
    <TextInput
      returnKeyType="done"
      autoCorrect={false}
      placeholderTextColor={c.dim}
      selectionColor={c.gold}
      maxFontSizeMultiplier={1.24}
      {...props}
      style={[
        {
          color: c.text,
          fontSize: 15,
          minWidth: 0,
          textAlign: ltr ? 'left' : 'right',
          fontFamily: 'Plex',
          direction: ltr ? 'ltr' : 'rtl',
          writingDirection: ltr ? 'ltr' : 'rtl',
          borderRadius: 15,
          paddingVertical: 11,
          paddingHorizontal: 14,
          minHeight: 47,
          backgroundColor: c.input,
          borderWidth: 1,
          borderColor: c.line,
        },
        style,
      ]}
    />
  );
}
export function Search({ value, set, hint }: { value: string; set: (s: string) => void; hint: string }) {
  const { c } = useApp();
  return (
    <View
      style={[
        row,
        {
          backgroundColor: c.input,
          borderWidth: 1,
          borderColor: c.line,
          borderRadius: 15,
          paddingRight: 14,
          paddingLeft: 5,
        },
      ]}
    >
      <Icon name="search-outline" color={c.dim} size={20} />
      <Field
        value={value}
        placeholder={hint}
        onChangeText={set}
        style={{ flex: 1, borderWidth: 0, paddingHorizontal: 10, backgroundColor: 'transparent' }}
        returnKeyType="search"
      />
      {!!value && <Action name="close-circle" on={() => set('')} label="مسح البحث" color={c.dim} size={18} />}
    </View>
  );
}
export function Chips({
  labels,
  index,
  on,
  compact = false,
}: {
  labels: string[];
  index: number;
  on: (i: number) => void;
  compact?: boolean;
}) {
  const { c } = useApp();
  return (
    <View style={[row, { gap: 6, flexWrap: 'wrap' }]}>
      {labels.map((text, i) => (
        <Tap
          key={text}
          on={() => on(i)}
          style={[
            center,
            {
              borderRadius: 13,
              borderWidth: 1,
              borderColor: i === index ? c.gold + '77' : c.line,
              backgroundColor: i === index ? c.fill : c.card,
              paddingHorizontal: compact ? 7 : 13,
              minHeight: compact ? 36 : 39,
              flexGrow: 1,
              paddingVertical: 6,
            },
          ]}
        >
          <T
            weight={i === index ? 'semi' : 'medium'}
            color={i === index ? c.gold : c.muted}
            size={compact ? 12 : 14}
          >
            {text}
          </T>
        </Tap>
      ))}
    </View>
  );
}
export function Empty({
  title = 'لا توجد نتائج',
  desc = 'جرّب البحث بكلمة أخرى',
  icon = 'search-outline',
}: {
  title?: string;
  desc?: string;
  icon?: IName;
}) {
  const { c } = useApp();
  return (
    <View style={[center, { padding: 30, gap: 7, flex: 1 }]}>
      <Icon name={icon} color={c.dim} size={38} />
      <T align="center" size={17} weight="semi">
        {title}
      </T>
      <T size={14} align="center" color={c.muted}>
        {desc}
      </T>
    </View>
  );
}
export function Waiting({ failed, retry }: { failed: boolean; retry: () => void }) {
  const { c } = useApp();
  return (
    <View style={[fill, center, { padding: 20, gap: 12 }]}>
      {failed ? (
        <>
          <Icon name="cloud-offline-outline" size={32} />
          <T>تعذّر فتح المكتبة، تحقّق من الاتصال.</T>
          <Button on={retry} icon="refresh" label="إعادة المحاولة" />
        </>
      ) : (
        <ActivityIndicator color={c.gold} size="large" />
      )}
    </View>
  );
}
export function Sheet({
  open,
  close,
  title,
  children,
}: {
  open: boolean;
  close: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} animationType="fade" transparent onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: '#020714aa',
          justifyContent: 'flex-end',
          alignItems: 'center',
          direction: 'ltr',
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="إغلاق" onPress={close} />
        <View
          style={{
            width: '100%',
            maxWidth: 520,
            maxHeight: '90%',
            backgroundColor: c.bg,
            borderColor: c.line,
            borderWidth: 1,
            padding: 19,
            paddingBottom: Math.max(22, insets.bottom + 12),
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            gap: 14,
          }}
        >
          <View style={between}>
            <T size={20} weight="bold">
              {title}
            </T>
            <Action name="close" label="إغلاق" filled on={close} />
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Save({ item, color, dim }: { item: Saved; color?: string; dim?: number }) {
  const { c, p, toggle } = useApp();
  const saved = p.marks.some((r) => r.id === item.id);
  return (
    <Action
      name={saved ? 'bookmark' : 'bookmark-outline'}
      color={saved ? c.gold : color || c.muted}
      label={saved ? 'إزالة من المحفوظات' : 'حفظ'}
      dim={dim}
      size={20}
      on={() => toggle(item)}
    />
  );
}
export function ShareIt({ text, color, dim }: { text: string; color?: string; dim?: number }) {
  const nav = useNav(),
    { c, toast } = useApp();
  const [open, show] = useState(false);
  const close = () => show(false);
  async function copy() {
    try {
      await Clipboard.setStringAsync(text);
      toast('تم نسخ النص');
    } catch {
      toast('لم يسمح الجهاز بالنسخ');
    }
    close();
  }
  async function share() {
    close();
    try {
      if (Platform.OS === 'web') await navigator.share({ text });
      else await Share.share({ message: text });
    } catch {}
  }
  return (
    <>
      <Action
        name="share-social-outline"
        color={color || c.muted}
        label="مشاركة"
        dim={dim}
        size={21}
        on={() => show(true)}
      />
      {open && (
        <Sheet title="مشاركة" open close={close}>
          <Panel style={{ padding: 2 }}>
            <Item title="نسخ النص" icon="copy-outline" on={copy} />
            <Rule />
            <Item
              title="نشر في المجتمع"
              icon="people-outline"
              on={() => {
                close();
                nav.navigate('Compose', { text });
              }}
            />
            {(Platform.OS !== 'web' || !!navigator.share) && (
              <>
                <Rule />
                <Item title="مشاركة عبر التطبيقات" icon="share-outline" on={share} />
              </>
            )}
          </Panel>
          <T selectable numberOfLines={5} color={c.muted}>
            {text}
          </T>
        </Sheet>
      )}
    </>
  );
}
export function Stepper({
  value,
  on,
  min,
  max,
  unit = '',
  step = 1,
}: {
  value: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
  on: (v: number) => void;
}) {
  const { c } = useApp();
  return (
    <View style={[row, { gap: 8 }]}>
      <Action
        name="add"
        size={17}
        label="زيادة"
        dim={32}
        color={c.gold}
        filled
        on={() => on(Math.min(max, value + step))}
      />
      <T ltr align="center" size={16} weight="semi" style={{ minWidth: 32 }}>
        {value}
        {unit}
      </T>
      <Action
        name="remove"
        size={17}
        label="إنقاص"
        dim={32}
        color={c.gold}
        filled
        on={() => on(Math.max(min, value - step))}
      />
    </View>
  );
}
