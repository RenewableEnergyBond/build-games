import type { Database } from "@rebond/shared/database";
/**
 * Supabase client-side plugin — E03-02 Role Mirroring.
 *
 * Initializes the Supabase JS client with the anonymous key for
 * public reads (e.g. querying user_roles). This plugin runs only
 * in the browser (`.client.ts` suffix) since role queries depend
 * on the authenticated user's wallet address from Privy.
 *
 * The anonymous key can only read data allowed by RLS policies.
 * Write operations (role sync) go through server API routes that
 * use the service role key.
 *
 * @see supabase/migrations/20260302000000_user_roles.sql — RLS policies
 * @see ADR-003 for role mirroring rationale
 */
import { type SupabaseClient, createClient } from "@supabase/supabase-js";

export default defineNuxtPlugin({
  name: "supabase",
  enforce: "pre",

  setup() {
    const config = useRuntimeConfig();
    const supabaseUrl = config.public.supabaseUrl as string;
    const supabaseAnonKey = config.public.supabaseAnonKey as string;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn(
        "[Supabase] NUXT_PUBLIC_SUPABASE_URL or NUXT_PUBLIC_SUPABASE_ANON_KEY is not set. " +
          "Role mirroring will not work. See .env.example.",
      );
      return {
        provide: { supabase: null as SupabaseClient<Database> | null },
      };
    }

    const client = createClient<Database>(supabaseUrl, supabaseAnonKey);

    return { provide: { supabase: client } };
  },
});
