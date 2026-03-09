// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { BondFactory } from "../src/BondFactory.sol";
import { BondToken } from "../src/BondToken.sol";
import { ReportingAnchor } from "../src/ReportingAnchor.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @notice Seeds demo data for the Avalanche Build Games 2026 walkthrough video.
/// @dev Usage (after Deploy.s.sol):
///
///   forge script script/Seed.s.sol \
///     --rpc-url $AVALANCHE_RPC_URL \
///     --broadcast
///
/// Prerequisites:
///   - Platform contracts deployed (set env vars below).
///   - DEPLOYER_PRIVATE_KEY set — this wallet becomes issuer for both bonds.
///
/// Environment variables:
///   DEPLOYER_PRIVATE_KEY    — issuer wallet private key
///   BOND_FACTORY_ADDRESS    — deployed BondFactory address
///   REPORTING_ANCHOR_ADDRESS — deployed ReportingAnchor address
///   LIFECYCLE_EVENT_LOG_ADDRESS — deployed LifecycleEventLog address
///
/// See seed/demo-dataset.json for the human-readable dataset documentation.
contract Seed is Script {
    // -------------------------------------------------------------------------
    // Demo investor addresses (replace with real Fuji wallets before seeding)
    // -------------------------------------------------------------------------

    address constant INVESTOR_1 = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8; // Institutional Fund Alpha / Sovereign Wealth Fund Nordic
    address constant INVESTOR_2 = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC; // Pension Fund Europa
    address constant INVESTOR_3 = 0x90F79bf6EB2c4f870365E785982E1f101E93b906; // Green Investment Partners
    address constant INVESTOR_4 = 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65; // Infrastructure Capital LLC

    function run() external {
        // ---------------------------------------------------------------------
        // Read environment
        // ---------------------------------------------------------------------

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address bondFactoryAddr = vm.envAddress("BOND_FACTORY_ADDRESS");
        address reportingAnchorAddr = vm.envAddress("REPORTING_ANCHOR_ADDRESS");
        address lifecycleEventLogAddr = vm.envAddress("LIFECYCLE_EVENT_LOG_ADDRESS");

        BondFactory bondFactory = BondFactory(bondFactoryAddr);
        ReportingAnchor reportingAnchor = ReportingAnchor(reportingAnchorAddr);
        LifecycleEventLog lifecycleEventLog = LifecycleEventLog(lifecycleEventLogAddr);

        vm.startBroadcast(deployerKey);

        // =====================================================================
        // BOND 1 — Rebond Green Energy 2028 (RGEN28)
        // =====================================================================

        console.log("--- Bond 1: Rebond Green Energy 2028 ---");

        address bond1Addr = bondFactory.deployBond(
            "Rebond Green Energy 2028",
            "RGEN28",
            1_000_000 ether, // maxSupply: 1,000,000 tokens (18 decimals)
            true, // issuerEngagement
            BondToken.BondMetadata({
                nominalValue: 10_000, // €100.00 (euro cents)
                couponRate: 450, // 4.50% (basis points)
                couponFrequency: 2, // Semi-annual
                issuanceDate: 1_736_899_200, // 2026-01-15
                maturityDate: 1_831_507_200 // 2028-01-15
            })
        );
        console.log("  BondToken deployed at:", bond1Addr);

        BondToken bond1 = BondToken(bond1Addr);

        // --- Whitelist investors ---
        bond1.whitelistAddress(INVESTOR_1); // Institutional Fund Alpha
        bond1.whitelistAddress(INVESTOR_2); // Pension Fund Europa
        bond1.whitelistAddress(INVESTOR_3); // Green Investment Partners
        console.log("  3 investors whitelisted");

        // --- Mint tokens ---
        bond1.mint(INVESTOR_1, 250_000 ether); // 250,000 tokens
        bond1.mint(INVESTOR_2, 150_000 ether); // 150,000 tokens
        bond1.mint(INVESTOR_3, 100_000 ether); // 100,000 tokens
        console.log("  500,000 tokens minted to 3 investors");

        // --- Anchor reports ---
        reportingAnchor.anchorReport(
            bond1Addr,
            0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809,
            "ipfs://bafkreidemo_green_energy_esg_q4_2025"
        );
        console.log("  Report anchored: ESG Impact Report Q4 2025");

        reportingAnchor.anchorReport(
            bond1Addr,
            0x2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a,
            "ipfs://bafkreidemo_green_energy_financial_q4_2025"
        );
        console.log("  Report anchored: Financial Performance Report Q4 2025");

        // --- Lifecycle events ---
        lifecycleEventLog.recordEvent(
            bond1Addr,
            LifecycleEventLog.EventType.ISSUANCE_COMPLETED,
            bytes32(0),
            "Green Energy Bond 2028 -- issuance completed on Avalanche C-Chain. 1,000,000 tokens authorized."
        );

        lifecycleEventLog.recordEvent(
            bond1Addr,
            LifecycleEventLog.EventType.COUPON_SCHEDULED,
            bytes32(0),
            "Semi-annual coupon payment scheduled - 4.50% p.a. - next payment date: 2026-07-15."
        );

        lifecycleEventLog.recordEvent(
            bond1Addr,
            LifecycleEventLog.EventType.REPORT_PUBLISHED,
            0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809,
            "ESG Impact Report Q4 2025 published and anchored on-chain."
        );
        console.log("  3 lifecycle events recorded");

        // =====================================================================
        // BOND 2 — Rebond Infrastructure 2030 (RINF30)
        // =====================================================================

        console.log("--- Bond 2: Rebond Infrastructure 2030 ---");

        address bond2Addr = bondFactory.deployBond(
            "Rebond Infrastructure 2030",
            "RINF30",
            5_000_000 ether, // maxSupply: 5,000,000 tokens (18 decimals)
            true, // issuerEngagement
            BondToken.BondMetadata({
                nominalValue: 100_000, // €1,000.00 (euro cents)
                couponRate: 375, // 3.75% (basis points)
                couponFrequency: 4, // Quarterly
                issuanceDate: 1_740_787_200, // 2026-03-01
                maturityDate: 1_898_150_400 // 2030-03-01
            })
        );
        console.log("  BondToken deployed at:", bond2Addr);

        BondToken bond2 = BondToken(bond2Addr);

        // --- Whitelist investors ---
        bond2.whitelistAddress(INVESTOR_1); // Sovereign Wealth Fund Nordic
        bond2.whitelistAddress(INVESTOR_4); // Infrastructure Capital LLC
        console.log("  2 investors whitelisted");

        // --- Mint tokens ---
        bond2.mint(INVESTOR_1, 1_000_000 ether); // 1,000,000 tokens
        bond2.mint(INVESTOR_4, 500_000 ether); // 500,000 tokens
        console.log("  1,500,000 tokens minted to 2 investors");

        // --- Anchor report ---
        reportingAnchor.anchorReport(
            bond2Addr,
            0x3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b,
            "ipfs://bafkreidemo_infra_status_q1_2026"
        );
        console.log("  Report anchored: Infrastructure Project Status Report Q1 2026");

        // --- Lifecycle events ---
        lifecycleEventLog.recordEvent(
            bond2Addr,
            LifecycleEventLog.EventType.ISSUANCE_COMPLETED,
            bytes32(0),
            "Infrastructure Bond 2030 -- issuance completed. 5,000,000 tokens authorized, quarterly coupon at 3.75%."
        );

        lifecycleEventLog.recordEvent(
            bond2Addr,
            LifecycleEventLog.EventType.PAYMENT_CONFIRMED,
            bytes32(0),
            "First quarterly coupon payment confirmed - Q1 2026 - 3.75% p.a. pro-rata."
        );
        console.log("  2 lifecycle events recorded");

        vm.stopBroadcast();

        // =====================================================================
        // Summary
        // =====================================================================

        console.log("");
        console.log("=== SEED COMPLETE ===");
        console.log("Bonds deployed:          2");
        console.log("  Bond 1 (RGEN28):      ", bond1Addr);
        console.log("  Bond 2 (RINF30):      ", bond2Addr);
        console.log("Investors whitelisted:   4 unique addresses");
        console.log("Tokens minted:           2,000,000 total");
        console.log("Reports anchored:        3");
        console.log("Lifecycle events:        5");
        console.log("");
        console.log(
            "Update packages/shared/deployments/addresses.json with new platform contract addresses."
        );
        console.log(
            "Bond token addresses are registered in BondFactory on-chain (no manual update needed)."
        );
    }
}
