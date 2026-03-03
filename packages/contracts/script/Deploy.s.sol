// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @notice Deployment script for Avalanche C-Chain (Fuji / Mainnet).
/// @dev Usage:
///   forge script script/Deploy.s.sol \
///     --rpc-url $AVALANCHE_RPC_URL \
///     --broadcast \
///     --verify
///
/// Deploys platform contracts:
///   1. LifecycleEventLog (permissionless — auth via BondToken.owner())
///
/// BondToken instances are deployed per-issuance via BondFactory (not in this script).
/// BondFactory and ReportingAnchor will be added when implemented.
///
/// After deployment, log addresses for `packages/shared/deployments/addresses.json`.
contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(deployerKey);

        // 1. LifecycleEventLog — no constructor args, auth is per-token ownership
        LifecycleEventLog lifecycleEventLog = new LifecycleEventLog();
        console.log("LifecycleEventLog deployed at:", address(lifecycleEventLog));

        vm.stopBroadcast();
    }
}
