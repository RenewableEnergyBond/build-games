import type { Database } from "@rebond/shared/database";
/**
 * Server-side Supabase client — uses the service role key.
 *
 * This client bypasses RLS and has full access to the database.
 * It is used exclusively by server API routes (e.g. the role sync
 * webhook from the Envio indexer).
 *
 * NEVER expose the service role key to the client.
 *
 * @see ADR-003 for the sync architecture
 */
import { type SupabaseClient, createClient } from "@supabase/supabase-js";

let _client: SupabaseClient<Database> | null = null;

/**
 * Get the server-side Supabase client (singleton).
 *
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from runtime config.
 * Throws if either is missing — server routes that need Supabase must
 * have these configured.
 */
export function useSupabaseServiceClient(): SupabaseClient<Database> {
  if (_client) return _client;

  const config = useRuntimeConfig();
  const url = config.supabaseUrl as string;
  const serviceRoleKey = config.supabaseServiceRoleKey as string;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "[Supabase Server] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set. " +
        "See .env.example.",
    );
  }

  _client = createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return _client;
}
