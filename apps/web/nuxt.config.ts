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

  nitro: {
    preset: "cloudflare-pages",
  },

  /**
   * Runtime configuration — populated from environment variables.
   * See .env.example for required values.
   */
  runtimeConfig: {
    /** Cloudflare R2 — server-side only. */
    r2AccountId: "",
    r2AccessKeyId: "",
    r2SecretAccessKey: "",
    r2BucketName: "rebond-reports",

    /** Pinata IPFS — server-side only. */
    pinataJwt: "",

    public: {
      /** Privy App ID from https://dashboard.privy.io */
      privyAppId: "",
      /** Active chain ID — 43113 (Fuji) or 43114 (Mainnet) */
      chainId: 43_113,
    },
  },

  compatibilityDate: "2025-01-15",

  typescript: {
    strict: true,
    typeCheck: "build",
  },
});
