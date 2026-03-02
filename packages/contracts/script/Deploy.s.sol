// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { RoleManager } from "../src/RoleManager.sol";
import { DocumentAnchor } from "../src/DocumentAnchor.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @notice Deployment script for Avalanche C-Chain (Fuji / Mainnet).
/// @dev Usage:
///   forge script script/Deploy.s.sol \
///     --rpc-url $AVALANCHE_RPC_URL \
///     --broadcast \
///     --verify
///
/// Deploys all three core contracts in dependency order:
///   1. RoleManager (admin = deployer)
///   2. DocumentAnchor (references RoleManager)
///   3. LifecycleEventLog (references RoleManager + DocumentAnchor)
///
/// After deployment, log addresses for `packages/shared/deployments/addresses.json`.
contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        vm.startBroadcast(deployerKey);

        // 1. RoleManager — deployer gets DEFAULT_ADMIN_ROLE
        RoleManager roleManager = new RoleManager(deployer);
        console.log("RoleManager deployed at:", address(roleManager));

        // 2. DocumentAnchor
        DocumentAnchor documentAnchor = new DocumentAnchor(address(roleManager));
        console.log("DocumentAnchor deployed at:", address(documentAnchor));

        // 3. LifecycleEventLog
        LifecycleEventLog lifecycleEventLog =
            new LifecycleEventLog(address(roleManager), address(documentAnchor));
        console.log("LifecycleEventLog deployed at:", address(lifecycleEventLog));

        vm.stopBroadcast();
    }
}
