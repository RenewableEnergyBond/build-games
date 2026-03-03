/**
 * Privy client-side plugin — E03-01 Authentication Flow.
 *
 * Initializes the Privy headless JS SDK as a Nuxt client-side plugin.
 * This plugin runs only in the browser (`.client.ts` suffix) because:
 *   - Privy requires DOM access for its embedded wallet iframe
 *   - LocalStorage is used for session persistence
 *   - The SDK is not SSR-compatible
 *
 * The initialized Privy instance is provided via `$privy` for the `useAuth`
 * composable to consume. Application code should never access `$privy` directly.
 *
 * @see ADR-003 for the rationale behind choosing Privy over Dynamic.xyz
 * @see https://docs.privy.io/guide/headless/setup
 */
import Privy, { LocalStorage } from "@privy-io/js-sdk-core";
import { avalancheFuji, avalanche } from "@privy-io/chains";

export default defineNuxtPlugin({
  name: "privy",
  enforce: "pre",

  async setup() {
    const config = useRuntimeConfig();
    const appId = config.public.privyAppId as string;

    if (!appId) {
      console.warn(
        "[Privy] NUXT_PUBLIC_PRIVY_APP_ID is not set. " +
          "Authentication will not work. See .env.example.",
      );
      return { provide: { privy: null as InstanceType<typeof Privy> | null } };
    }

    const chainId = Number(config.public.chainId);
    const chain = chainId === 43_114 ? avalanche : avalancheFuji;

    const privy = new Privy({
      appId,
      storage: new LocalStorage(),
      supportedChains: [chain],
    });

    /**
     * Mount the embedded wallet iframe.
     *
     * Privy's embedded wallet requires an invisible iframe to handle key
     * operations securely (iframe-signer + TEE model, see ADR-003).
     * We create it once and wire up postMessage communication.
     */
    const iframe = document.createElement("iframe");
    iframe.src = privy.embeddedWallet.getURL();
    iframe.style.display = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.setAttribute("id", "privy-embedded-wallet");
    document.body.appendChild(iframe);

    /**
     * Wire up the message poster so the SDK can communicate with the iframe.
     * The EmbeddedWalletMessagePoster interface requires both postMessage and reload.
     */
    iframe.addEventListener("load", () => {
      if (iframe.contentWindow) {
        privy.setMessagePoster({
          postMessage: (
            message: unknown,
            targetOrigin: string,
            transfer?: Transferable,
          ) => {
            iframe.contentWindow?.postMessage(message, targetOrigin);
          },
          reload: () => {
            iframe.src = privy.embeddedWallet.getURL();
          },
        });
      }
    });

    /**
     * Listen for messages from the iframe and forward to the SDK.
     */
    window.addEventListener("message", (event: MessageEvent) => {
      if (event.source === iframe.contentWindow && event.data) {
        privy.embeddedWallet.onMessage(event.data);
      }
    });

    /**
     * Initialize the SDK — resolves session from storage if a previous
     * login exists, making `privy.getAccessToken()` return a token immediately.
     */
    await privy.initialize();

    return { provide: { privy: privy as InstanceType<typeof Privy> | null } };
  },
});
