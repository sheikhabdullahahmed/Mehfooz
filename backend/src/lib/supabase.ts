import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

function newClient(): SupabaseClient {
  const key = env.SUPABASE_SECRET_KEY;
  if (key.startsWith("sb_publishable_")) {
    throw new Error("SUPABASE_SECRET_KEY mein publishable key hai. Supabase Dashboard -> Project Settings -> API Keys se secret key (sb_secret_...) lagayein.");
  }
  return createClient(env.SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

let client: SupabaseClient | undefined;

// Secret key wala admin client: RLS bypass karta hai. Sirf backend mein use karein.
export function getSupabase(): SupabaseClient {
  client ??= newClient();
  return client;
}

// Password check karne ke liye har dafa naya client: login ke baad client us user ka ban jata hai,
// is liye shared admin client par kabhi login na karein.
export function newLoginClient(): SupabaseClient {
  return newClient();
}
