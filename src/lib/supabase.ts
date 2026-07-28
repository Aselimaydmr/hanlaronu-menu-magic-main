import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const env = import.meta.env;

const supabaseUrl = env.VITE_SUPABASE_URL;
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

export function getSupabaseConfigError() {
  const missing = [
    !supabaseUrl ? "VITE_SUPABASE_URL" : null,
    !supabaseAnonKey ? "VITE_SUPABASE_ANON_KEY" : null,
  ].filter(Boolean);

  if (missing.length === 0) return null;
  return `Supabase baglantisi icin ${missing.join(", ")} environment variable degeri gerekli.`;
}

export function hasSupabaseConfig() {
  return getSupabaseConfigError() === null;
}

function createBrowserClient() {
  const configError = getSupabaseConfigError();
  if (configError) {
    throw new Error(configError);
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let client: SupabaseClient | null = null;

export function getSupabaseClient() {
  if (!client) client = createBrowserClient();
  return client;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop, receiver) {
    return Reflect.get(getSupabaseClient(), prop, receiver);
  },
});
