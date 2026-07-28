import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

function createServerSupabaseClient() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const missing = [
      !supabaseUrl ? "VITE_SUPABASE_URL" : null,
      !supabaseAnonKey ? "VITE_SUPABASE_ANON_KEY" : null,
    ].filter(Boolean);
    throw new Error(`Supabase baglantisi icin ${missing.join(", ")} environment variable degeri gerekli.`);
  }

  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

let serverClient: ReturnType<typeof createServerSupabaseClient> | undefined;

// Backward-compatible export for older server functions. It uses the anon key and respects RLS.
export const supabaseAdmin = new Proxy({} as ReturnType<typeof createServerSupabaseClient>, {
  get(_, prop, receiver) {
    if (!serverClient) serverClient = createServerSupabaseClient();
    return Reflect.get(serverClient, prop, receiver);
  },
});
