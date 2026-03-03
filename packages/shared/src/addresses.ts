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
    BondFactory: "",
    ReportingAnchor: "",
    LifecycleEventLog: "",
  },
  mainnet: {
    BondFactory: "",
    ReportingAnchor: "",
    LifecycleEventLog: "",
  },
};

/**
 * Get a deployed contract address for the given network.
 * Returns `null` if the contract has not been deployed yet.
 */
export function getContractAddress(network: NetworkName, contract: ContractName): string | null {
  const addr = DEPLOYED_ADDRESSES[network][contract];
  return addr.length > 0 ? addr : null;
}
