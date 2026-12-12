import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, Text, TextInput, ScrollView, KeyboardAvoidingView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { Store, useApp } from './lib/store';
import { AudioProvider, PlayerDock } from './components/Audio';
import { Icon, T, row } from './components/UI';
import { TabGlyph } from './components/Glyphs';
import { Reminders } from './lib/reminders';
import Home from './screens/Home';
import { Schedule, LocationPicker, Calculation, Alerts } from './screens/Prayer';
import { Quran, Reader } from './screens/Quran';
import { Adhkar, Duas, DhikrReader, Ahadith, Hadith, Favorites } from './screens/Library';
import { More, Settings, About, Zakat, Tasbih, Qibla, Progress } from './screens/Tools';
import { Assistant } from './screens/Assistant';
import { Community, Compose, Thread } from './screens/Social';
import { Downloads, Offline, WebWelcome } from './screens/Offline';
import { Khatma } from './screens/Khatma';
import { installWeb } from './lib/install';
import { authClient } from './lib/cloud';
import type { Session } from '@supabase/supabase-js';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const ref = createNavigationContainerRef<Record<string, object | undefined>>();
const labels: Record<string, string> = {
  Home: 'الرئيسية',
  Quran: 'القرآن',
  Adhkar: 'الأذكار',
  Community: 'المجتمع',
  More: 'المزيد',
};
const scenes = {
  Schedule,
  LocationPicker,
  Calculation,
  Alerts,
  Reader,
  Duas,
  DhikrReader,
  Ahadith,
  Hadith,
  Favorites,
  Settings,
  About,
  Zakat,
  Tasbih,
  Qibla,
  Progress,
  Assistant,
  Compose,
  Thread,
  Downloads,
  Offline,
  Khatma,
};

function Bar({ state, navigation }: BottomTabBarProps) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.nav, paddingBottom: Math.max(6, insets.bottom) }}>
      <PlayerDock />
      <View style={[row, { height: 68, borderTopWidth: 1, borderColor: c.line }]}>
        {state.routes.map((route, i) => {
          const active = state.index === i;
          const color = active ? c.gold : c.dim;
          return (
            <Pressable
              key={route.key}
              role="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={labels[route.name]}
              onPress={() => {
                const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!active && !e.defaultPrevented) navigation.navigate(route.name);
              }}
              style={({ pressed }) => ({
                flex: 1,
                height: '100%',
                opacity: pressed ? 0.64 : 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                paddingTop: 5,
              })}
            >
              {active && (
                <>
                  <LinearGradient
                    colors={[c.gold + '1a', c.gold + '00']}
                    style={[StyleSheet.absoluteFill, { left: 5, right: 5 }]}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      top: -1,
                      width: 32,
                      height: 3,
                      borderRadius: 8,
                      backgroundColor: color,
                    }}
                  />
                </>
              )}
              <TabGlyph name={route.name} active={active} color={color} />
              <T weight={active ? 'bold' : 'medium'} size={12} color={color}>
                {labels[route.name]}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
function Dashboard() {
  const { c } = useApp();
  return (
    <Tabs.Navigator
      tabBar={(props) => <Bar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.bg },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="Home" component={Home} />
      <Tabs.Screen name="Quran" component={Quran} />
      <Tabs.Screen name="Adhkar" component={Adhkar} />
      <Tabs.Screen name="Community" component={Community} />
      <Tabs.Screen name="More" component={More} />
    </Tabs.Navigator>
  );
}
function Shell() {
  const { c, notice } = useApp();
  const theme = c.dark ? DarkTheme : DefaultTheme;
  const [depth, setDepth] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function pop() {
      if (ref.isReady() && (ref.getRootState()?.index ?? 0) > 0) ref.goBack();
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) pop();
    };
    window.addEventListener('popstate', pop);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('popstate', pop);
      window.removeEventListener('keydown', esc);
    };
  }, []);
  return (
    <AudioProvider>
      <Reminders />
      {Platform.OS === 'web' && <WebWelcome />}
      <StatusBar style={c.dark || ref.current?.getCurrentRoute()?.name === 'Home' ? 'light' : 'dark'} />
      <NavigationContainer
        ref={ref}
        direction="ltr"
        documentTitle={{ formatter: (_, route) => `${labels[route?.name || ''] || 'رفيق العبادة'} | مِئذان` }}
        onStateChange={(state) => {
          if (Platform.OS === 'web' && state) {
            if (state.index > depth) window.history.pushState({ page: state.index }, '');
            setDepth(state.index);
          }
        }}
        theme={{
          ...theme,
          colors: {
            ...theme.colors,
            primary: c.gold,
            background: c.bg,
            card: c.card,
            text: c.text,
            border: c.line,
          },
        }}
      >
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_left',
            gestureDirection: 'horizontal',
            contentStyle: { backgroundColor: c.bg },
          }}
        >
          <Stack.Screen name="Dashboard" component={Dashboard} />
          {Object.entries(scenes).map(([key, component]) => (
            <Stack.Screen
              key={key}
              name={key}
              component={component}
              options={
                ['Compose', 'LocationPicker'].includes(key)
                  ? { animation: 'slide_from_bottom', presentation: 'modal' }
                  : {}
              }
            />
          ))}
        </Stack.Navigator>
      </NavigationContainer>
      {!!notice && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', bottom: 92, zIndex: 100, left: 16, right: 16, alignItems: 'center' }}
        >
          <View
            style={[
              row,
              {
                gap: 8,
                borderRadius: 18,
                paddingVertical: 12,
                paddingHorizontal: 19,
                maxWidth: '100%',
                backgroundColor: '#273859',
                borderWidth: 1,
                borderColor: '#425477',
              },
            ]}
          >
            <Icon name="information-circle-outline" color="#ffdb98" size={19} />
            <T size={14} color="white" style={{ flexShrink: 1 }}>
              {notice}
            </T>
          </View>
        </View>
      )}
    </AudioProvider>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const auth = authClient();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<'signin' | 'signup' | 'code'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!auth) { setChecking(false); return; }
    let alive = true;
    auth.auth.getSession().then(({ data }) => {
      if (alive) { setSession(data.session); setChecking(false); }
    }).catch(() => { if (alive) setChecking(false); });
    const { data: { subscription } } = auth.auth.onAuthStateChange((_event, next) => {
      if (alive) setSession(next);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [auth]);
  async function run(action: 'signin' | 'signup' | 'sendcode' | 'verify' | 'upgrade') {
    if (!auth) return;
    setBusy(true); setNotice('');
    try {
      const mail = email.trim().toLowerCase();
      if (!mail || !mail.includes('@')) throw new Error('أدخل بريداً إلكترونياً صحيحاً.');
      let error: { message: string } | null = null;
      if (action === 'signin') {
        if (password.length < 6) throw new Error('أدخل كلمة المرور (6 أحرف على الأقل).');
        ({ error } = await auth.auth.signInWithPassword({ email: mail, password }));
      } else if (action === 'signup') {
        if (password.length < 8) throw new Error('اجعل كلمة المرور 8 أحرف على الأقل.');
        const result = await auth.auth.signUp({ email: mail, password });
        error = result.error;
        if (!error && !result.data.session) setNotice('أُنشئ الحساب. افتح بريدك وأكّد عنوان البريد ثم سجّل الدخول.');
      } else if (action === 'sendcode') {
        const result = await auth.auth.signInWithOtp({ email: mail, options: { shouldCreateUser: true } });
        error = result.error;
        if (!error) { setMode('code'); setNotice('أرسلنا رمز تحقق إلى بريدك الإلكتروني.'); }
      } else if (action === 'verify') {
        if (!code.trim()) throw new Error('أدخل رمز التحقق المرسل إلى بريدك.');
        const result = await auth.auth.verifyOtp({ email: mail, token: code.trim(), type: 'email' });
        error = result.error;
      } else if (action === 'upgrade') {
        if (password.length < 8) throw new Error('اجعل كلمة المرور 8 أحرف على الأقل.');
        const result = await auth.auth.updateUser({ email: mail, password });
        error = result.error;
        if (!error) setNotice('أُرسل رابط تأكيد إلى بريدك لربط حساب الضيف بحساب دائم.');
      }
      if (error) throw new Error(error.message);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'تعذّر إكمال العملية. تحقق من الاتصال وحاول مجدداً.');
    } finally { setBusy(false); }
  }
  if (checking) return <ActivityIndicator style={{ flex: 1 }} color="#f5c97e" />;
  if (!auth) return <View style={authStyles.center}><Text style={authStyles.title}>تعذّر تهيئة تسجيل الدخول</Text><Text style={authStyles.copy}>تحقّق من إعدادات اتصال Supabase في بيئة النشر.</Text></View>;
  // Existing anonymous sessions are not treated as permanent accounts; the user can upgrade them below.
  if (session?.user && !session.user.is_anonymous) return <>{children}</>;
  const anonymous = !!session?.user?.is_anonymous;
  return (
    <KeyboardAvoidingView style={authStyles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={authStyles.content} keyboardShouldPersistTaps="handled">
        <View style={authStyles.logo}><Text style={authStyles.logoText}>مِئذان</Text></View>
        <Text style={authStyles.title}>{anonymous ? 'حوّل حساب الضيف إلى حساب دائم' : 'مرحباً بك في مِئذان'}</Text>
        <Text style={authStyles.copy}>سجّل الدخول أو أنشئ حساباً لحفظ بياناتك ومزامنتها بأمان عبر Supabase.</Text>
        <View style={authStyles.tabs}>
          <Text onPress={() => {setMode('signin');setNotice('');}} style={[authStyles.tab, mode === 'signin' && authStyles.activeTab]}>دخول</Text>
          <Text onPress={() => {setMode('signup');setNotice('');}} style={[authStyles.tab, mode === 'signup' && authStyles.activeTab]}>حساب جديد</Text>
          <Text onPress={() => {setMode('code');setNotice('');}} style={[authStyles.tab, mode === 'code' && authStyles.activeTab]}>رمز بالبريد</Text>
        </View>
        <TextInput value={email} onChangeText={setEmail} placeholder="البريد الإلكتروني" placeholderTextColor="#8999b7" autoCapitalize="none" keyboardType="email-address" style={authStyles.input} textAlign="right" />
        {mode !== 'code' && <TextInput value={password} onChangeText={setPassword} placeholder="كلمة المرور" placeholderTextColor="#8999b7" secureTextEntry style={authStyles.input} textAlign="right" />}
        {mode === 'code' && <TextInput value={code} onChangeText={setCode} placeholder="رمز التحقق" placeholderTextColor="#8999b7" keyboardType="number-pad" style={authStyles.input} textAlign="center" />}
        <Pressable disabled={busy} onPress={() => void run(anonymous ? 'upgrade' : mode === 'signin' ? 'signin' : mode === 'signup' ? 'signup' : 'verify')} style={authStyles.primary}>
          {busy ? <ActivityIndicator color="#111a2b" /> : <Text style={authStyles.primaryText}>{anonymous ? 'ربط الحساب بالبريد وكلمة المرور' : mode === 'signin' ? 'تسجيل الدخول' : mode === 'signup' ? 'إنشاء حساب' : 'تأكيد الرمز'}</Text>}
        </Pressable>
        {mode === 'code' && <Pressable disabled={busy} onPress={() => void run('sendcode')} style={authStyles.secondary}><Text style={authStyles.secondaryText}>إرسال رمز جديد</Text></Pressable>}
        {!!notice && <Text style={authStyles.notice}>{notice}</Text>}
        <Text style={authStyles.foot}>تسجيل الدخول مشفّر ومدار بواسطة Supabase Auth. لا تشارك كلمة مرورك مع أي شخص.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const authStyles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0b1326' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 15 },
  center: { flex: 1, backgroundColor: '#0b1326', alignItems: 'center', justifyContent: 'center', padding: 25, gap: 12 },
  logo: { alignSelf: 'center', width: 92, height: 92, borderRadius: 28, backgroundColor: '#192742', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#5c4b35' },
  logoText: { color: '#f5c97e', fontSize: 22, fontWeight: '800' },
  title: { color: '#f5f7ff', fontSize: 25, fontWeight: '800', textAlign: 'center' },
  copy: { color: '#acbad3', fontSize: 14, lineHeight: 25, textAlign: 'center' },
  tabs: { flexDirection: 'row', gap: 7, marginTop: 8 },
  tab: { flex: 1, textAlign: 'center', color: '#acbad3', paddingVertical: 12, borderRadius: 13, backgroundColor: '#131f37', overflow: 'hidden' },
  activeTab: { color: '#f5c97e', backgroundColor: '#342e2b', fontWeight: '700' },
  input: { backgroundColor: '#111e36', borderColor: '#273651', borderWidth: 1, borderRadius: 14, color: '#f5f7ff', paddingHorizontal: 15, paddingVertical: 14, fontSize: 16 },
  primary: { backgroundColor: '#f5c97e', borderRadius: 15, minHeight: 51, justifyContent: 'center', alignItems: 'center', marginTop: 5 },
  primaryText: { color: '#17233b', fontSize: 16, fontWeight: '800' },
  secondary: { padding: 12, alignItems: 'center' },
  secondaryText: { color: '#f5c97e', fontWeight: '700' },
  notice: { color: '#f5c97e', textAlign: 'center', lineHeight: 24 },
  foot: { color: '#8999b7', textAlign: 'center', fontSize: 12, lineHeight: 21, marginTop: 8 },
});

export default function App() {
  const [loaded, error] = useFonts({
    ...Ionicons.font,
    Plex: require('@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf'),
    Medium: require('@expo-google-fonts/ibm-plex-sans-arabic/500Medium/IBMPlexSansArabic_500Medium.ttf'),
    Semi: require('@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf'),
    Bold: require('@expo-google-fonts/ibm-plex-sans-arabic/700Bold/IBMPlexSansArabic_700Bold.ttf'),
    Amiri: require('@expo-google-fonts/amiri/400Regular/Amiri_400Regular.ttf'),
    Uthman: require('./assets/art/hafs.ttf'),
  });
  useEffect(() => {
    if (Platform.OS === 'web') {
      document.documentElement.lang = 'ar';
      installWeb();
      const style = document.createElement('style');
      style.textContent =
        'html,body,#root{height:100%;background:#070e1d;overscroll-behavior:none;} *{scrollbar-width:none;-webkit-tap-highlight-color:transparent} ::-webkit-scrollbar{display:none} input:focus,textarea:focus{outline:none} input::placeholder,textarea::placeholder{opacity:1} [role=button]:focus-visible,[role=tab]:focus-visible{outline:2px solid #e5bb7a;outline-offset:-3px}';
      document.head.appendChild(style);
      return () => style.remove();
    }
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#070e1d', alignItems: 'center' }}>
      <LinearGradient colors={['#132445', '#091429', '#060d1a']} style={StyleSheet.absoluteFill} />
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: Platform.OS === 'web' ? 520 : 760,
          backgroundColor: '#0b1326',
          direction: 'ltr',
          overflow: 'hidden',
          ...Platform.select({ web: { boxShadow: '0 0 85px rgba(0,0,0,0.48)' } }),
        }}
      >
        <SafeAreaProvider>
          {loaded || error ? (
            <Store>
              <AuthGate>
                <Shell />
              </AuthGate>
            </Store>
          ) : (
            <ActivityIndicator color="#ffd58d" style={{ flex: 1 }} />
          )}
        </SafeAreaProvider>
      </View>
    </View>
  );
}
