import { isSupabaseConfigured, supabase } from './supabaseClient.js';

export async function getAccessToken() {
  if (!isSupabaseConfigured || !supabase) return '';
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

export async function loadUserProfile(user) {
  if (!user || !supabase) return { user: null, displayName: '' };
  const metaName = String(user.user_metadata?.display_name || '').trim();
  try {
    const { data } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();

    const displayName = (data?.display_name || metaName || '').trim();
    if (!data && metaName) {
      await supabase
        .from('profiles')
        .upsert({ id: user.id, display_name: metaName, updated_at: new Date().toISOString() });
    }
    return { user, displayName };
  } catch {
    return { user, displayName: metaName };
  }
}

export async function getCurrentAuthState() {
  if (!isSupabaseConfigured || !supabase) return { user: null, displayName: '' };
  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user || null;
    if (!user) return { user: null, displayName: '' };
    return loadUserProfile(user);
  } catch {
    return { user: null, displayName: '' };
  }
}

export function subscribeAuth(callback) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (_event, session) => {
    const user = session?.user || null;
    if (!user) {
      callback({ user: null, displayName: '' });
      return;
    }
    const next = await loadUserProfile(user);
    callback(next);
  });
  return () => subscription?.unsubscribe();
}

export async function signInWithEmail(email, password) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim(),
    password: String(password || ''),
  });
  if (error) throw new Error(error.message || 'No se pudo iniciar sesión.');
  return loadUserProfile(data.user);
}

export async function signUpWithEmail(email, password, displayName) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const cleanName = String(displayName || '').trim().slice(0, 20);
  const { data, error } = await supabase.auth.signUp({
    email: String(email || '').trim(),
    password: String(password || ''),
    options: {
      data: {
        display_name: cleanName,
      },
    },
  });
  if (error) throw new Error(error.message || 'No se pudo crear la cuenta.');

  if (data.session && data.user && cleanName) {
    await saveDisplayName(data.user.id, cleanName);
  }

  return {
    user: data.user || null,
    needsEmailConfirmation: !data.session,
    displayName: cleanName,
  };
}

export async function saveDisplayName(userId, displayName) {
  if (!supabase || !userId) return '';
  const cleanName = String(displayName || '').trim().slice(0, 20);
  const { error } = await supabase.from('profiles').upsert({
    id: userId,
    display_name: cleanName,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message || 'No se pudo guardar tu apodo.');
  return cleanName;
}

export async function signOutUser() {
  if (!supabase) return;
  await supabase.auth.signOut();
}
