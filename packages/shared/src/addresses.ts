/**
 * Deployed contract addresses per network.
 *
 * Updated after each deployment via deploy scripts.
 * Keep in sync with `deployments/addresses.json`.
 *
 * @see packages/contracts/script/Deploy.s.sol
 */

export type NetworkName = "fuji" | "mainnet";
export type ContractName = "BondFactory" | "ReportingAnchor" | "LifecycleEventLog";

/**
 * Registry of deployed contract addresses.
 * Empty string = not yet deployed on that network.
 */
export const DEPLOYED_ADDRESSES: Record<NetworkName, Record<ContractName, string>> = {
  fuji: {
    BondFactory: "0x16dB2a8a55BD7625c0bb86ECfe59E9E8359dD9D3",
    ReportingAnchor: "0x260d65c466981B9B1C53fc024d26F21986D12479",
    LifecycleEventLog: "0xc22233068cC5f8EA83ff78E05acfF41334507C66",
  },
  mainnet: {
    BondFactory: "",
    ReportingAnchor: "",
    LifecycleEventLog: "",
  },
};

/**
 * Block number at which the platform contracts were deployed.
 *
 * Used as the lower bound for `eth_getLogs` queries so we never scan
 * blocks that predate the platform. Every BondToken is created by the
 * BondFactory, so this block is always a valid starting point.
 *
 * Value `0n` means "not yet deployed" (falls back to scanning from genesis).
 */
export const DEPLOYMENT_BLOCK: Record<NetworkName, bigint> = {
  fuji: 52_532_615n,
  mainnet: 0n,
};

/**
 * Get a deployed contract address for the given network.
 * Returns `null` if the contract has not been deployed yet.
 */
export function getContractAddress(network: NetworkName, contract: ContractName): string | null {
  const addr = DEPLOYED_ADDRESSES[network][contract];
  return addr.length > 0 ? addr : null;
}
