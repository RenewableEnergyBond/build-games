// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { BondFactory } from "../src/BondFactory.sol";
import { ReportingAnchor } from "../src/ReportingAnchor.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @notice Deployment script for Avalanche C-Chain (Fuji / Mainnet).
/// @dev Usage:
///   forge script script/Deploy.s.sol \
///     --rpc-url $AVALANCHE_RPC_URL \
///     --broadcast \
///     --verify
///
/// Deploys platform contracts:
///   1. BondFactory (deploys BondToken instances — no constructor args)
///   2. ReportingAnchor (report integrity anchoring — no constructor args)
///   3. LifecycleEventLog (lifecycle event audit trail — no constructor args)
///
/// BondToken instances are deployed per-issuance via BondFactory (not in this script).
///
/// After deployment, log addresses for `packages/shared/deployments/addresses.json`.
contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(deployerKey);

        // 1. BondFactory — deploys BondToken instances, maintains registry
        BondFactory bondFactory = new BondFactory();
        console.log("BondFactory deployed at:", address(bondFactory));

        // 2. ReportingAnchor — report hash + metadata URI anchoring
        ReportingAnchor reportingAnchor = new ReportingAnchor();
        console.log("ReportingAnchor deployed at:", address(reportingAnchor));

        // 3. LifecycleEventLog — typed lifecycle events per token
        LifecycleEventLog lifecycleEventLog = new LifecycleEventLog();
        console.log("LifecycleEventLog deployed at:", address(lifecycleEventLog));

        vm.stopBroadcast();
    }
}
