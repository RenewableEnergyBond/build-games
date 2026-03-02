/**
 * Avalanche chain configuration constants.
 * Used by both the frontend (wagmi/viem) and deploy scripts.
 */
export const CHAIN_CONFIG = {
  fuji: {
    chainId: 43_113,
    name: "Avalanche Fuji Testnet",
    rpcUrl: "https://api.avax-test.network/ext/bc/C/rpc",
    blockExplorerUrl: "https://testnet.snowtrace.io",
  },
  mainnet: {
    chainId: 43_114,
    name: "Avalanche C-Chain",
    rpcUrl: "https://api.avax.network/ext/bc/C/rpc",
    blockExplorerUrl: "https://snowtrace.io",
  },
} as const;
