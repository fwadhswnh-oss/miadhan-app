import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { State, Post } from './store';
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export function cloudConfig(local: State['cloud']): State['cloud'] {
  // The deployed app is pinned to its build-time Supabase project.
  // A legacy local override is used only when no environment config exists.
  if (url && key) return { url, key };
  return local;
}
type Config = NonNullable<State['cloud']>;
export function authClient() {
  const settings = cloudConfig(null);
  return settings ? client(settings) : null;
}

const clients = new Map<string, SupabaseClient>();
function client(settings: Config) {
  const uid = settings.url + settings.key;
  if (!clients.has(uid)) {
    const storage =
      Platform.OS === 'web'
        ? AsyncStorage
        : {
            getItem: (k: string) => SecureStore.getItemAsync(k),
            setItem: (k: string, v: string) => SecureStore.setItemAsync(k, v),
            removeItem: (k: string) => SecureStore.deleteItemAsync(k),
          };
    clients.set(
      uid,
      createClient(settings.url, settings.key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage },
      })
    );
  }
  return clients.get(uid)!;
}
const opens = new Map<string, Promise<{ db: SupabaseClient; owner: string }>>();
export async function connect(settings: Config) {
  const uid = settings.url + settings.key;
  if (!opens.has(uid))
    opens.set(
      uid,
      (async () => {
        const db = client(settings);
        const { data } = await db.auth.getSession();
        let owner = data.session?.user.id;
        if (!owner) {
          const result = await db.auth.signInAnonymously();
          if (result.error) throw result.error;
          owner = result.data.user?.id;
        }
        if (!owner) throw Error('Auth');
        return { db, owner };
      })()
    );
  try {
    return await opens.get(uid)!;
  } catch (error) {
    opens.delete(uid);
    throw error;
  }
}
export type Heart = { owner: string; post_id: string };
export async function readCommunity(settings: Config) {
  const { db, owner } = await connect(settings);
  const [posts, hearts] = await Promise.all([
    db.from('miethan_posts').select('*').order('created_at', { ascending: false }).limit(500),
    db.from('miethan_hearts').select('*').limit(1000),
  ]);
  if (posts.error || hearts.error) throw posts.error || hearts.error;
  return { owner, posts: posts.data as Post[], hearts: hearts.data as Heart[] };
}
export async function publish(settings: Config, name: string, body: string, parent: string | null) {
  const { db, owner } = await connect(settings);
  const { error } = await db.from('miethan_posts').insert({ owner, name, body, parent });
  if (error) throw error;
}
export async function remove(settings: Config, id: string) {
  const { db, owner } = await connect(settings);
  const { error } = await db.from('miethan_posts').delete().eq('id', id).eq('owner', owner);
  if (error) throw error;
}
export async function heart(settings: Config, id: string, liked: boolean) {
  const { db, owner } = await connect(settings);
  const { error } = liked
    ? await db.from('miethan_hearts').delete().eq('post_id', id).eq('owner', owner)
    : await db.from('miethan_hearts').insert({ post_id: id, owner });
  if (error) throw error;
}
export function subscribe(settings: Config, callback: () => void) {
  const db = client(settings);
  const channel = db
    .channel('majlis-' + Date.now() + '-' + Math.random())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'miethan_posts' }, callback)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'miethan_hearts' }, callback)
    .subscribe();
  return () => {
    void db.removeChannel(channel);
  };
}
