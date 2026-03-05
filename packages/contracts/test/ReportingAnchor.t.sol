// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { ReportingAnchor } from "../src/ReportingAnchor.sol";

/// @dev Minimal mock implementing the IOwnable interface expected by ReportingAnchor.
contract MockBondToken {
    address public owner;

    constructor(address owner_) {
        owner = owner_;
    }
}

/// @dev Full test suite for ReportingAnchor — covers report anchoring,
///      duplicate rejection, access control, and enumeration.
contract ReportingAnchorTest is Test {
    ReportingAnchor internal anchor;

    address internal issuer = makeAddr("issuer");
    address internal stranger = makeAddr("stranger");

    MockBondToken internal bondToken;
    bytes32 internal docHash = keccak256("report-document");
    string internal metadataURI = "ipfs://QmTest123";

    function setUp() public {
        anchor = new ReportingAnchor();
        bondToken = new MockBondToken(issuer);
    }

    // -------------------------------------------------------------------------
    // anchorReport — happy paths
    // -------------------------------------------------------------------------

    function test_anchorReport_byTokenOwner() public {
        vm.warp(1_000_000);
        vm.prank(issuer);
        anchor.anchorReport(address(bondToken), docHash, metadataURI);

        (string memory uri, address actor, uint256 ts) =
            anchor.getAnchor(address(bondToken), docHash);
        assertEq(uri, metadataURI);
        assertEq(actor, issuer);
        assertEq(ts, 1_000_000);
    }

    function test_anchorReport_emitsEvent() public {
        vm.warp(2_000_000);
        vm.prank(issuer);

        vm.expectEmit(true, false, false, true);
        emit ReportingAnchor.ReportAnchored(
            address(bondToken), docHash, metadataURI, issuer, 2_000_000
        );

        anchor.anchorReport(address(bondToken), docHash, metadataURI);
    }

    function test_anchorReport_incrementsCount() public {
        vm.startPrank(issuer);
        anchor.anchorReport(address(bondToken), keccak256("doc1"), "uri1");
        anchor.anchorReport(address(bondToken), keccak256("doc2"), "uri2");
        anchor.anchorReport(address(bondToken), keccak256("doc3"), "uri3");
        vm.stopPrank();

        assertEq(anchor.getAnchorCount(address(bondToken)), 3);
    }

    // -------------------------------------------------------------------------
    // anchorReport — access control
    // -------------------------------------------------------------------------

    function test_anchorReport_revertsForNonOwner() public {
        vm.prank(stranger);
        vm.expectRevert(ReportingAnchor.Unauthorized.selector);
        anchor.anchorReport(address(bondToken), docHash, metadataURI);
    }

    function test_anchorReport_differentTokensDifferentOwners() public {
        address otherIssuer = makeAddr("other-issuer");
        MockBondToken otherToken = new MockBondToken(otherIssuer);

        // otherIssuer can anchor on otherToken
        vm.prank(otherIssuer);
        anchor.anchorReport(address(otherToken), docHash, metadataURI);
        assertEq(anchor.getAnchorCount(address(otherToken)), 1);

        // otherIssuer cannot anchor on bondToken (owned by issuer)
        vm.prank(otherIssuer);
        vm.expectRevert(ReportingAnchor.Unauthorized.selector);
        anchor.anchorReport(address(bondToken), docHash, metadataURI);
    }

    // -------------------------------------------------------------------------
    // anchorReport — duplicate rejection
    // -------------------------------------------------------------------------

    function test_anchorReport_revertsDuplicate() public {
        vm.startPrank(issuer);
        anchor.anchorReport(address(bondToken), docHash, metadataURI);

        vm.expectRevert(
            abi.encodeWithSelector(
                ReportingAnchor.DuplicateAnchor.selector, address(bondToken), docHash
            )
        );
        anchor.anchorReport(address(bondToken), docHash, "ipfs://other");
        vm.stopPrank();
    }

    function test_anchorReport_sameHashDifferentTokenAllowed() public {
        MockBondToken otherToken = new MockBondToken(issuer);

        vm.startPrank(issuer);
        anchor.anchorReport(address(bondToken), docHash, metadataURI);
        // Same docHash on a different token is allowed
        anchor.anchorReport(address(otherToken), docHash, metadataURI);
        vm.stopPrank();

        assertEq(anchor.getAnchorCount(address(bondToken)), 1);
        assertEq(anchor.getAnchorCount(address(otherToken)), 1);
    }

    // -------------------------------------------------------------------------
    // getAnchor — read
    // -------------------------------------------------------------------------

    function test_getAnchor_returnsZeroForUnknown() public view {
        (string memory uri, address actor, uint256 ts) =
            anchor.getAnchor(address(bondToken), docHash);
        assertEq(bytes(uri).length, 0);
        assertEq(actor, address(0));
        assertEq(ts, 0);
    }

    // -------------------------------------------------------------------------
    // getAnchorCount — zero for unknown token
    // -------------------------------------------------------------------------

    function test_getAnchorCount_returnsZeroForUnknownToken() public {
        address unknown = makeAddr("unknown");
        assertEq(anchor.getAnchorCount(unknown), 0);
    }
}
