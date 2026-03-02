// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { Placeholder } from "../src/Placeholder.sol";

/// @notice Deployment script for Avalanche C-Chain (Fuji / Mainnet).
/// @dev Usage:
///   forge script script/Deploy.s.sol \
///     --rpc-url $AVALANCHE_RPC_URL \
///     --broadcast \
///     --verify
///
/// Replace Placeholder with real contracts in E02-05.
contract Deploy is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(deployerKey);

        Placeholder placeholder = new Placeholder();
        console.log("Placeholder deployed at:", address(placeholder));

        vm.stopBroadcast();
    }
}
