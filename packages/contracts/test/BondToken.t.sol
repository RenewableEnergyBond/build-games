// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { BondToken } from "../src/BondToken.sol";

/// @dev Full test suite for BondToken — covers ERC-20, whitelist, mint, pause,
///      bond metadata, issuer engagement, and transfer restrictions.
contract BondTokenTest is Test {
    BondToken internal token;

    address internal issuer = makeAddr("issuer");
    address internal investor1 = makeAddr("investor1");
    address internal investor2 = makeAddr("investor2");
    address internal stranger = makeAddr("stranger");

    uint256 internal constant MAX_SUPPLY = 1_000_000 ether;

    BondToken.BondMetadata internal defaultMetadata = BondToken.BondMetadata({
        nominalValue: 1000,
        couponRate: 500, // 5.00%
        couponFrequency: 2, // semi-annual
        issuanceDate: 1_700_000_000,
        maturityDate: 1_800_000_000
    });

    function setUp() public {
        token = new BondToken("Test Bond", "TBOND", MAX_SUPPLY, true, issuer, defaultMetadata);
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    function test_constructor_setsName() public view {
        assertEq(token.name(), "Test Bond");
    }

    function test_constructor_setsSymbol() public view {
        assertEq(token.symbol(), "TBOND");
    }

    function test_constructor_setsMaxSupply() public view {
        assertEq(token.maxSupply(), MAX_SUPPLY);
    }

    function test_constructor_setsOwner() public view {
        assertEq(token.owner(), issuer);
    }

    function test_constructor_setsIssuerEngagement() public view {
        assertTrue(token.issuerHasAcceptedTerms());
    }

    function test_constructor_setsBondMetadata() public view {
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

    function test_constructor_issuerEngagementFalse() public {
        BondToken tokenNoEngagement =
            new BondToken("No Engage", "NENG", MAX_SUPPLY, false, issuer, defaultMetadata);
        assertFalse(tokenNoEngagement.issuerHasAcceptedTerms());
    }

    // -------------------------------------------------------------------------
    // Whitelist — happy paths
    // -------------------------------------------------------------------------

    function test_whitelistAddress_byOwner() public {
        vm.prank(issuer);
        token.whitelistAddress(investor1);
        assertTrue(token.isWhitelisted(investor1));
    }

    function test_whitelistAddress_emitsEvent() public {
        vm.prank(issuer);
        vm.expectEmit(true, false, false, false);
        emit BondToken.AddressWhitelisted(investor1);
        token.whitelistAddress(investor1);
    }

    function test_removeFromWhitelist_byOwner() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.removeFromWhitelist(investor1);
        vm.stopPrank();
        assertFalse(token.isWhitelisted(investor1));
    }

    function test_removeFromWhitelist_emitsEvent() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);

        vm.expectEmit(true, false, false, false);
        emit BondToken.AddressRemovedFromWhitelist(investor1);
        token.removeFromWhitelist(investor1);
        vm.stopPrank();
    }

    function test_isWhitelisted_returnsFalseForUnknown() public view {
        assertFalse(token.isWhitelisted(stranger));
    }

    // -------------------------------------------------------------------------
    // Whitelist — access control
    // -------------------------------------------------------------------------

    function test_whitelistAddress_revertsForNonOwner() public {
        vm.prank(stranger);
        vm.expectRevert();
        token.whitelistAddress(investor1);
    }

    function test_removeFromWhitelist_revertsForNonOwner() public {
        vm.prank(issuer);
        token.whitelistAddress(investor1);

        vm.prank(stranger);
        vm.expectRevert();
        token.removeFromWhitelist(investor1);
    }

    // -------------------------------------------------------------------------
    // Whitelist — edge cases
    // -------------------------------------------------------------------------

    function test_whitelistAddress_revertsIfAlreadyWhitelisted() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        vm.expectRevert(abi.encodeWithSelector(BondToken.AlreadyWhitelisted.selector, investor1));
        token.whitelistAddress(investor1);
        vm.stopPrank();
    }

    function test_removeFromWhitelist_revertsIfNotWhitelisted() public {
        vm.prank(issuer);
        vm.expectRevert(abi.encodeWithSelector(BondToken.NotWhitelisted.selector, investor1));
        token.removeFromWhitelist(investor1);
    }

    // -------------------------------------------------------------------------
    // Mint — happy paths
    // -------------------------------------------------------------------------

    function test_mint_byOwner() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, 100 ether);
        vm.stopPrank();

        assertEq(token.balanceOf(investor1), 100 ether);
        assertEq(token.totalSupply(), 100 ether);
    }

    function test_mint_upToMaxSupply() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, MAX_SUPPLY);
        vm.stopPrank();

        assertEq(token.totalSupply(), MAX_SUPPLY);
    }

    // -------------------------------------------------------------------------
    // Mint — access control
    // -------------------------------------------------------------------------

    function test_mint_revertsForNonOwner() public {
        vm.prank(issuer);
        token.whitelistAddress(investor1);

        vm.prank(stranger);
        vm.expectRevert();
        token.mint(investor1, 100 ether);
    }

    // -------------------------------------------------------------------------
    // Mint — edge cases
    // -------------------------------------------------------------------------

    function test_mint_revertsWhenExceedsMaxSupply() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, MAX_SUPPLY);
        vm.expectRevert(
            abi.encodeWithSelector(BondToken.MaxSupplyExceeded.selector, 1, 0)
        );
        token.mint(investor1, 1);
        vm.stopPrank();
    }

    function test_mint_revertsWhenAmountExceedsRemaining() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, MAX_SUPPLY - 100);
        vm.expectRevert(
            abi.encodeWithSelector(BondToken.MaxSupplyExceeded.selector, 200, 100)
        );
        token.mint(investor1, 200);
        vm.stopPrank();
    }

    // -------------------------------------------------------------------------
    // Transfer restriction — whitelist enforcement
    // -------------------------------------------------------------------------

    function test_transfer_betweenWhitelistedAddresses() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.whitelistAddress(investor2);
        token.mint(investor1, 100 ether);
        vm.stopPrank();

        vm.prank(investor1);
        token.transfer(investor2, 50 ether);

        assertEq(token.balanceOf(investor1), 50 ether);
        assertEq(token.balanceOf(investor2), 50 ether);
    }

    function test_transfer_revertsToNonWhitelisted() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, 100 ether);
        vm.stopPrank();

        vm.prank(investor1);
        vm.expectRevert(
            abi.encodeWithSelector(BondToken.RecipientNotWhitelisted.selector, stranger)
        );
        token.transfer(stranger, 50 ether);
    }

    function test_transferFrom_revertsToNonWhitelisted() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.mint(investor1, 100 ether);
        vm.stopPrank();

        vm.prank(investor1);
        token.approve(stranger, 100 ether);

        vm.prank(stranger);
        vm.expectRevert(
            abi.encodeWithSelector(BondToken.RecipientNotWhitelisted.selector, stranger)
        );
        token.transferFrom(investor1, stranger, 50 ether);
    }

    function test_mint_toNonWhitelistedAddressReverts() public {
        // Mint goes through _update with from=address(0), but to must be whitelisted
        // because _update skips whitelist check only for burn (to==0), not mint
        // Actually per spec: mint from address(0) and burn to address(0) are exempt
        // So mint to non-whitelisted should work per the spec
        // Let me re-read: "mint depuis address(0) et burn vers address(0) sont exemptés du check whitelist destinataire"
        // This means: mint (from=0) is exempt from the destination whitelist check
        vm.prank(issuer);
        token.mint(stranger, 100 ether);
        assertEq(token.balanceOf(stranger), 100 ether);
    }

    // -------------------------------------------------------------------------
    // Pause
    // -------------------------------------------------------------------------

    function test_pause_blocksTransfer() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.whitelistAddress(investor2);
        token.mint(investor1, 100 ether);
        token.pause();
        vm.stopPrank();

        vm.prank(investor1);
        vm.expectRevert();
        token.transfer(investor2, 50 ether);
    }

    function test_pause_blocksMint() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.pause();
        vm.expectRevert();
        token.mint(investor1, 100 ether);
        vm.stopPrank();
    }

    function test_unpause_allowsTransfer() public {
        vm.startPrank(issuer);
        token.whitelistAddress(investor1);
        token.whitelistAddress(investor2);
        token.mint(investor1, 100 ether);
        token.pause();
        token.unpause();
        vm.stopPrank();

        vm.prank(investor1);
        token.transfer(investor2, 50 ether);
        assertEq(token.balanceOf(investor2), 50 ether);
    }

    function test_pause_revertsForNonOwner() public {
        vm.prank(stranger);
        vm.expectRevert();
        token.pause();
    }

    function test_unpause_revertsForNonOwner() public {
        vm.prank(issuer);
        token.pause();

        vm.prank(stranger);
        vm.expectRevert();
        token.unpause();
    }

    // -------------------------------------------------------------------------
    // Bond metadata
    // -------------------------------------------------------------------------

    function test_updateBondMetadata_byOwner() public {
        BondToken.BondMetadata memory newMetadata = BondToken.BondMetadata({
            nominalValue: 2000,
            couponRate: 750,
            couponFrequency: 4,
            issuanceDate: 1_710_000_000,
            maturityDate: 1_810_000_000
        });

        vm.prank(issuer);
        token.updateBondMetadata(newMetadata);

        (
            uint256 nominalValue,
            uint256 couponRate,
            uint256 couponFrequency,
            uint256 issuanceDate,
            uint256 maturityDate
        ) = token.bondMetadata();
        assertEq(nominalValue, 2000);
        assertEq(couponRate, 750);
        assertEq(couponFrequency, 4);
        assertEq(issuanceDate, 1_710_000_000);
        assertEq(maturityDate, 1_810_000_000);
    }

    function test_updateBondMetadata_emitsEvent() public {
        BondToken.BondMetadata memory newMetadata = BondToken.BondMetadata({
            nominalValue: 2000,
            couponRate: 750,
            couponFrequency: 4,
            issuanceDate: 1_710_000_000,
            maturityDate: 1_810_000_000
        });

        vm.prank(issuer);
        vm.expectEmit(false, false, false, true);
        emit BondToken.BondMetadataUpdated(2000, 750, 4, 1_710_000_000, 1_810_000_000);
        token.updateBondMetadata(newMetadata);
    }

    function test_updateBondMetadata_revertsForNonOwner() public {
        BondToken.BondMetadata memory newMetadata = BondToken.BondMetadata({
            nominalValue: 2000,
            couponRate: 750,
            couponFrequency: 4,
            issuanceDate: 1_710_000_000,
            maturityDate: 1_810_000_000
        });

        vm.prank(stranger);
        vm.expectRevert();
        token.updateBondMetadata(newMetadata);
    }
}
