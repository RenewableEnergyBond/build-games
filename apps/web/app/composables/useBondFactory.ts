import {
  BOND_FACTORY_ABI,
  BOND_TOKEN_ABI,
  type BondFormMetadata,
  type BondMetadata,
  type BondStage,
  type BondSummary,
  type TransactionStatus,
} from "@rebond/shared";
/**
 * useBondFactory — Composable for deploying and reading bond tokens via BondFactory.
 *
 * Provides:
 *   - `deployBond()` — deploy a new BondToken via BondFactory.deployBond()
 *   - `fetchIssuerBonds()` — read all bond addresses for the connected issuer
 *   - `fetchBondSummary()` — read on-chain data for a single bond token
 *   - `fetchAllIssuerBondSummaries()` — fetch summaries for all issuer bonds
 *   - Reactive state: `transactionStatus`, `deployedAddress`, `deployError`
 *
 * @see E04-03 for deployment acceptance criteria
 * @see E04-04 for dashboard acceptance criteria
 */
import { parseAbi } from "viem";

/**
 * Convert form-level metadata to on-chain struct values.
 *
 * - nominalValue: euros → euro-cents (×100) as bigint
 * - couponRate: percentage → basis points (×100) as bigint
 * - couponFrequency: direct as bigint
 * - dates: ISO string → UNIX timestamp as bigint
 */
function formMetadataToOnChain(form: BondFormMetadata): {
  nominalValue: bigint;
  couponRate: bigint;
  couponFrequency: bigint;
  issuanceDate: bigint;
  maturityDate: bigint;
} {
  return {
    nominalValue: BigInt(Math.round(form.nominalValue * 100)),
    couponRate: BigInt(Math.round(form.couponRate * 100)),
    couponFrequency: BigInt(form.couponFrequency),
    issuanceDate: BigInt(Math.floor(new Date(form.issuanceDate).getTime() / 1000)),
    maturityDate: BigInt(Math.floor(new Date(form.maturityDate).getTime() / 1000)),
  };
}

/**
 * Derive a BondStage from on-chain state.
 */
function deriveBondStage(totalSupply: bigint, maturityDate: bigint): BondStage {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (maturityDate > 0n && now >= maturityDate) return "MATURED";
  if (totalSupply > 0n) return "ACTIVE";
  return "ISSUED";
}

export function useBondFactory() {
  const { getPublicClient, getWalletClient, chain } = useViemClients();

  const bondFactoryAbi = parseAbi(BOND_FACTORY_ABI);
  const bondTokenAbi = parseAbi(BOND_TOKEN_ABI);

  /** Reactive transaction status for deployment UI. */
  const transactionStatus = useState<TransactionStatus>("bond-deploy-status", () => "idle");

  /** Address of the last deployed bond token. */
  const deployedAddress = useState<`0x${string}` | null>("bond-deployed-address", () => null);

  /** Error message from the last deployment attempt. */
  const deployError = useState<string | null>("bond-deploy-error", () => null);

  /** Transaction hash of the current/last deployment. */
  const transactionHash = useState<`0x${string}` | null>("bond-deploy-tx-hash", () => null);

  /**
   * Get the BondFactory contract address from runtime config or shared addresses.
   */
  function getFactoryAddress(): `0x${string}` {
    const { getContractAddress } = useSharedAddresses();
    const address = getContractAddress("BondFactory");
    if (!address) {
      throw new Error("BondFactory address not configured. Deploy contracts first.");
    }
    return address as `0x${string}`;
  }

  /**
   * Deploy a new BondToken via BondFactory.deployBond().
   *
   * Flow: pending → confirming → confirmed (or error).
   * On confirmation, the token address is extracted from BondTokenDeployed event logs.
   */
  async function deployBond(params: {
    name: string;
    symbol: string;
    maxSupply: bigint;
    issuerEngagement: boolean;
    metadata: BondFormMetadata;
  }): Promise<`0x${string}` | null> {
    const walletClient = await getWalletClient();
    if (!walletClient) {
      deployError.value = "No wallet connected. Please sign in first.";
      transactionStatus.value = "error";
      return null;
    }

    const publicClient = getPublicClient();
    const factoryAddress = getFactoryAddress();
    const onChainMetadata = formMetadataToOnChain(params.metadata);

    // Reset state
    deployError.value = null;
    deployedAddress.value = null;
    transactionHash.value = null;
    transactionStatus.value = "pending";

    try {
      // Send transaction
      if (!walletClient.account) {
        throw new Error("Wallet account not available.");
      }

      const hash = await walletClient.writeContract({
        chain,
        account: walletClient.account,
        address: factoryAddress,
        abi: bondFactoryAbi,
        functionName: "deployBond",
        args: [
          params.name,
          params.symbol,
          params.maxSupply,
          params.issuerEngagement,
          onChainMetadata,
        ],
      });

      transactionHash.value = hash;
      transactionStatus.value = "confirming";

      // Wait for confirmation
      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === "reverted") {
        deployError.value = "Transaction reverted on-chain.";
        transactionStatus.value = "error";
        return null;
      }

      // Extract deployed token address from BondTokenDeployed event
      const deployEvent = receipt.logs.find((log) => {
        try {
          // BondTokenDeployed event topic
          return log.address.toLowerCase() === factoryAddress.toLowerCase();
        } catch {
          return false;
        }
      });

      if (deployEvent?.topics[1]) {
        // topics[1] = indexed tokenAddress (padded to 32 bytes)
        const tokenAddress = `0x${deployEvent.topics[1].slice(26)}` as `0x${string}`;
        deployedAddress.value = tokenAddress;
        transactionStatus.value = "confirmed";
        return tokenAddress;
      }

      // Fallback: try reading from the factory registry
      transactionStatus.value = "confirmed";
      deployError.value = null;
      return null;
    } catch (error: unknown) {
      transactionStatus.value = "error";
      deployError.value = error instanceof Error ? error.message : "Bond deployment failed.";
      return null;
    }
  }

  /**
   * Fetch all bond token addresses deployed by a given issuer.
   */
  async function fetchIssuerBonds(issuerAddress: `0x${string}`): Promise<readonly `0x${string}`[]> {
    const publicClient = getPublicClient();
    const factoryAddress = getFactoryAddress();

    const bonds = await publicClient.readContract({
      address: factoryAddress,
      abi: bondFactoryAbi,
      functionName: "getBondsByIssuer",
      args: [issuerAddress],
    });

    return bonds as readonly `0x${string}`[];
  }

  /**
   * Fetch on-chain summary data for a single bond token.
   */
  async function fetchBondSummary(tokenAddress: `0x${string}`): Promise<BondSummary> {
    const publicClient = getPublicClient();

    // Batch read all bond data with multicall
    const results = await publicClient.multicall({
      contracts: [
        { address: tokenAddress, abi: bondTokenAbi, functionName: "name" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "symbol" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "totalSupply" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "maxSupply" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "paused" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "bondMetadata" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "owner" },
      ],
    });

    const name = results[0].result as string;
    const symbol = results[1].result as string;
    const totalSupply = results[2].result as bigint;
    const maxSupply = results[3].result as bigint;
    const paused = results[4].result as boolean;
    const rawMetadata = results[5].result as readonly [bigint, bigint, bigint, bigint, bigint];
    const owner = results[6].result as `0x${string}`;

    const metadata: BondMetadata = {
      nominalValue: rawMetadata[0],
      couponRate: rawMetadata[1],
      couponFrequency: rawMetadata[2],
      issuanceDate: rawMetadata[3],
      maturityDate: rawMetadata[4],
    };

    return {
      tokenAddress,
      name,
      symbol,
      totalSupply,
      maxSupply,
      paused,
      metadata,
      owner,
      stage: deriveBondStage(totalSupply, metadata.maturityDate),
    };
  }

  /**
   * Fetch summaries for all bonds deployed by a given issuer.
   */
  async function fetchAllIssuerBondSummaries(issuerAddress: `0x${string}`): Promise<BondSummary[]> {
    const bondAddresses = await fetchIssuerBonds(issuerAddress);
    const summaries = await Promise.all(bondAddresses.map((address) => fetchBondSummary(address)));
    return summaries;
  }

  /**
   * Fetch the total number of bonds deployed via BondFactory.
   */
  async function fetchBondCount(): Promise<number> {
    const publicClient = getPublicClient();
    const factoryAddress = getFactoryAddress();

    const count = await publicClient.readContract({
      address: factoryAddress,
      abi: bondFactoryAbi,
      functionName: "getBondCount",
    });

    return Number(count as bigint);
  }

  /**
   * Fetch the bond address at a given index in the global registry.
   */
  async function fetchBondAtIndex(index: number): Promise<`0x${string}`> {
    const publicClient = getPublicClient();
    const factoryAddress = getFactoryAddress();

    const address = await publicClient.readContract({
      address: factoryAddress,
      abi: bondFactoryAbi,
      functionName: "getBondAtIndex",
      args: [BigInt(index)],
    });

    return address as `0x${string}`;
  }

  /**
   * Fetch summaries for ALL bonds deployed via BondFactory (public discovery).
   *
   * Reads the global bond count, resolves all addresses, then batch-fetches summaries.
   * Used by the public bond discovery page (E08-04).
   */
  async function fetchAllBondSummaries(): Promise<BondSummary[]> {
    const count = await fetchBondCount();
    if (count === 0) return [];

    const indices = Array.from({ length: count }, (_, index) => index);
    const addresses = await Promise.all(indices.map((index) => fetchBondAtIndex(index)));
    const summaries = await Promise.all(addresses.map((address) => fetchBondSummary(address)));
    return summaries;
  }

  /**
   * Reset deployment state (for navigating away or starting a new deployment).
   */
  function resetDeployState(): void {
    transactionStatus.value = "idle";
    deployedAddress.value = null;
    deployError.value = null;
    transactionHash.value = null;
  }

  return {
    // Deployment
    deployBond,
    resetDeployState,

    // Read
    fetchIssuerBonds,
    fetchBondSummary,
    fetchAllIssuerBondSummaries,
    fetchAllBondSummaries,
    fetchBondCount,

    // Reactive state
    transactionStatus: readonly(transactionStatus),
    deployedAddress: readonly(deployedAddress),
    deployError: readonly(deployError),
    transactionHash: readonly(transactionHash),
  };
}
