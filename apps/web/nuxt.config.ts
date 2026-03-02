// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ["@nuxt/ui"],

  devtools: {
    enabled: true,
  },

  css: ["~/assets/css/main.css"],

  routeRules: {
    "/": { prerender: true },
  },

  /**
   * Runtime configuration — populated from environment variables.
   * See .env.example for required values.
   */
  runtimeConfig: {
    /** Server-only: Supabase service role key (never exposed to client) */
    supabaseUrl: "",
    supabaseServiceRoleKey: "",
    /** Server-only: Shared secret for Envio webhook authentication */
    syncWebhookSecret: "",

    public: {
      /** Privy App ID from https://dashboard.privy.io */
      privyAppId: "",
      /** Active chain ID — 43113 (Fuji) or 43114 (Mainnet) */
      chainId: 43_113,
      /** Supabase project URL (public, safe for client-side) */
      supabaseUrl: "",
      /** Supabase anonymous key (public, RLS-enforced) */
      supabaseAnonKey: "",
    },
  },

  compatibilityDate: "2025-01-15",

  typescript: {
    strict: true,
    typeCheck: "build",
  },
});
