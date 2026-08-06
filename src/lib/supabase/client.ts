import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/lib/types";

import { supabaseEnv } from "./env";

/** Supabase client for Client Components. Safe to call repeatedly — it memoises. */
export function createClient() {
  const { url, anonKey } = supabaseEnv();
  return createBrowserClient<Database>(url, anonKey);
}
