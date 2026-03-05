/**
 * useInvestorLabels — Local label storage for investor addresses.
 *
 * Labels are stored in localStorage keyed by `rebond:labels:${tokenAddress}`.
 * This keeps labels issuer-local (not on-chain) — each browser/issuer maintains
 * their own label mapping independently.
 *
 * @see E05-01 for optional label requirement
 */

/** Internal storage key prefix. */
const STORAGE_PREFIX = "rebond:labels:";

/**
 * Build the full localStorage key for a given token address.
 */
function storageKey(tokenAddress: `0x${string}`): string {
  return `${STORAGE_PREFIX}${tokenAddress.toLowerCase()}`;
}

/**
 * Composable for managing investor address labels for a specific bond token.
 */
export function useInvestorLabels(tokenAddress: Ref<`0x${string}`>) {
  /** Reactive map of address → label. */
  const labels = ref<Record<string, string>>({});

  /**
   * Load labels from localStorage.
   */
  function loadLabels(): void {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey(tokenAddress.value));
      labels.value = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      labels.value = {};
    }
  }

  /**
   * Persist labels to localStorage.
   */
  function saveLabels(): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(storageKey(tokenAddress.value), JSON.stringify(labels.value));
  }

  /**
   * Set a label for an investor address.
   * Pass an empty string to remove the label.
   */
  function setLabel(address: `0x${string}`, label: string): void {
    const key = address.toLowerCase();
    if (label.trim().length === 0) {
      const updated = { ...labels.value };
      delete updated[key];
      labels.value = updated;
    } else {
      labels.value = { ...labels.value, [key]: label.trim() };
    }
    saveLabels();
  }

  /**
   * Get the label for an investor address, or undefined.
   */
  function getLabel(address: `0x${string}`): string | undefined {
    return labels.value[address.toLowerCase()];
  }

  // Reload when token address changes
  watch(tokenAddress, () => loadLabels(), { immediate: true });

  // Load on mount (SSR-safe)
  onMounted(() => loadLabels());

  return {
    /** Reactive map: lowercased address → label string. */
    labels: readonly(labels),
    /** Set or remove a label for an address. */
    setLabel,
    /** Get the label for an address. */
    getLabel,
  };
}
