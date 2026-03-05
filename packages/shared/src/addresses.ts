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
    BondFactory: "0x41B847aa6018c08146C9370C06ce6fA66d49bddE",
    ReportingAnchor: "0x8b0f9e53f8C5934494d37Db886E944456bD1288C",
    LifecycleEventLog: "0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032",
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
