// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { BondFactory } from "../src/BondFactory.sol";
import { BondToken } from "../src/BondToken.sol";

/// @dev Full test suite for BondFactory — covers bond deployment, registry,
///      issuer engagement requirement, and enumeration.
contract BondFactoryTest is Test {
    BondFactory internal factory;

    address internal issuer = makeAddr("issuer");
    address internal otherIssuer = makeAddr("otherIssuer");

    BondToken.BondMetadata internal defaultMetadata = BondToken.BondMetadata({
        nominalValue: 1000,
        couponRate: 500,
        couponFrequency: 2,
        issuanceDate: 1_700_000_000,
        maturityDate: 1_800_000_000
    });

    function setUp() public {
        factory = new BondFactory();
    }

    // -------------------------------------------------------------------------
    // deployBond — happy paths
    // -------------------------------------------------------------------------

    function test_deployBond_createsToken() public {
        vm.prank(issuer);
        address tokenAddress =
            factory.deployBond("Test Bond", "TBOND", 1_000_000 ether, true, defaultMetadata);

        assertTrue(tokenAddress != address(0));
        assertEq(factory.getBondCount(), 1);
        assertEq(factory.getBondAtIndex(0), tokenAddress);
    }

    function test_deployBond_setsOwnerToMsgSender() public {
        vm.prank(issuer);
        address tokenAddress =
            factory.deployBond("Test Bond", "TBOND", 1_000_000 ether, true, defaultMetadata);

        BondToken token = BondToken(tokenAddress);
        assertEq(token.owner(), issuer);
    }

    function test_deployBond_setsTokenProperties() public {
        vm.prank(issuer);
        address tokenAddress =
            factory.deployBond("Green Bond 2025", "GB25", 500_000 ether, true, defaultMetadata);

        BondToken token = BondToken(tokenAddress);
        assertEq(token.name(), "Green Bond 2025");
        assertEq(token.symbol(), "GB25");
        assertEq(token.maxSupply(), 500_000 ether);
        assertTrue(token.issuerHasAcceptedTerms());
    }

    function test_deployBond_setsBondMetadata() public {
        vm.prank(issuer);
        address tokenAddress =
            factory.deployBond("Test Bond", "TBOND", 1_000_000 ether, true, defaultMetadata);

        BondToken token = BondToken(tokenAddress);
        (
            uint256 nominalValue,
            uint256 couponRate,
            uint256 couponFrequency,
            uint256 issuanceDate,
            uint256 maturityDate
        ) = token.bondMetadata();
        assertEq(nominalValue, 1000);
        assertEq(couponRate, 500);
        assertEq(couponFrequency, 2);
        assertEq(issuanceDate, 1_700_000_000);
        assertEq(maturityDate, 1_800_000_000);
    }

    function test_deployBond_emitsEvent() public {
        vm.warp(3_000_000);
        vm.prank(issuer);

        vm.expectEmit(false, true, false, true);
        // We can't predict the exact token address, so we use false for the first indexed param
        emit BondFactory.BondTokenDeployed(address(0), issuer, "Test Bond", "TBOND", 3_000_000);

        factory.deployBond("Test Bond", "TBOND", 1_000_000 ether, true, defaultMetadata);
    }

    // -------------------------------------------------------------------------
    // deployBond — issuer engagement
    // -------------------------------------------------------------------------

    function test_deployBond_revertsWithoutEngagement() public {
        vm.prank(issuer);
        vm.expectRevert(BondFactory.IssuerEngagementRequired.selector);
        factory.deployBond("Test Bond", "TBOND", 1_000_000 ether, false, defaultMetadata);
    }

    // -------------------------------------------------------------------------
    // Registry — enumeration
    // -------------------------------------------------------------------------

    function test_getBondCount_initiallyZero() public view {
        assertEq(factory.getBondCount(), 0);
    }

    function test_getBondCount_incrementsAfterDeploy() public {
        vm.startPrank(issuer);
        factory.deployBond("Bond A", "BA", 100 ether, true, defaultMetadata);
        factory.deployBond("Bond B", "BB", 200 ether, true, defaultMetadata);
        vm.stopPrank();

        assertEq(factory.getBondCount(), 2);
    }

    function test_getBondAtIndex_returnsCorrectAddress() public {
        vm.startPrank(issuer);
        address bond0 = factory.deployBond("Bond A", "BA", 100 ether, true, defaultMetadata);
        address bond1 = factory.deployBond("Bond B", "BB", 200 ether, true, defaultMetadata);
        vm.stopPrank();

        assertEq(factory.getBondAtIndex(0), bond0);
        assertEq(factory.getBondAtIndex(1), bond1);
    }

    function test_getBondAtIndex_revertsForOutOfBounds() public {
        vm.expectRevert();
        factory.getBondAtIndex(0);
    }

    // -------------------------------------------------------------------------
    // Registry — by issuer
    // -------------------------------------------------------------------------

    function test_getBondsByIssuer_returnsCorrectBonds() public {
        vm.prank(issuer);
        address bond0 = factory.deployBond("Bond A", "BA", 100 ether, true, defaultMetadata);

        vm.prank(otherIssuer);
        address bond1 = factory.deployBond("Bond B", "BB", 200 ether, true, defaultMetadata);

        vm.prank(issuer);
        address bond2 = factory.deployBond("Bond C", "BC", 300 ether, true, defaultMetadata);

        address[] memory issuerBonds = factory.getBondsByIssuer(issuer);
        assertEq(issuerBonds.length, 2);
        assertEq(issuerBonds[0], bond0);
        assertEq(issuerBonds[1], bond2);

        address[] memory otherBonds = factory.getBondsByIssuer(otherIssuer);
        assertEq(otherBonds.length, 1);
        assertEq(otherBonds[0], bond1);
    }

    function test_getBondsByIssuer_returnsEmptyForUnknownIssuer() public {
        address unknown = makeAddr("unknown");
        address[] memory bonds = factory.getBondsByIssuer(unknown);
        assertEq(bonds.length, 0);
    }

    // -------------------------------------------------------------------------
    // Multiple deployments — any wallet can deploy
    // -------------------------------------------------------------------------

    function test_deployBond_anyWalletCanDeploy() public {
        address alice = makeAddr("alice");
        address bob = makeAddr("bob");

        vm.prank(alice);
        address tokenAlice =
            factory.deployBond("Alice Bond", "ALICE", 100 ether, true, defaultMetadata);
        assertEq(BondToken(tokenAlice).owner(), alice);

        vm.prank(bob);
        address tokenBob =
            factory.deployBond("Bob Bond", "BOB", 200 ether, true, defaultMetadata);
        assertEq(BondToken(tokenBob).owner(), bob);

        assertEq(factory.getBondCount(), 2);
    }
}
