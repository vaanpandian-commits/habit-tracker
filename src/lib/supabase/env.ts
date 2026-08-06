/**
 * Reading the two public env vars in one place, so a missing variable fails
 * with a sentence that tells you what to do instead of `undefined is not a
 * valid URL` three frames deep inside supabase-js.
 */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    const missing = [
      !url && "NEXT_PUBLIC_SUPABASE_URL",
      !anonKey && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    ]
      .filter(Boolean)
      .join(" and ");

    throw new Error(
      `Missing ${missing}. Copy .env.example to .env.local and fill in your ` +
        `Supabase project's URL and anon key (Dashboard → Project Settings → API Keys). ` +
        `On Vercel, set them under Settings → Environment Variables and redeploy.`,
    );
  }

  return { url, anonKey };
}
