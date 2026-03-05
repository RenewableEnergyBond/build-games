/**
 * useSharedAddresses — Resolve deployed contract addresses for the active chain.
 *
 * Reads from @rebond/shared DEPLOYED_ADDRESSES and falls back to runtime config
 * environment variables for local development / CI overrides.
 */
import {
  DEPLOYED_ADDRESSES,
  CHAIN_ID,
  type NetworkName,
  type ContractName,
} from "@rebond/shared";

export function useSharedAddresses() {
  const config = useRuntimeConfig();
  const chainId = Number(config.public.chainId);

  const network: NetworkName = chainId === CHAIN_ID.MAINNET ? "mainnet" : "fuji";

  /**
   * Get a deployed contract address for the active network.
   * Returns null if not yet deployed.
   */
  function getContractAddress(contract: ContractName): string | null {
    const address = DEPLOYED_ADDRESSES[network][contract];
    return address && address.length > 0 ? address : null;
  }

  return {
    network,
    getContractAddress,
  };
}
