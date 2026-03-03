// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @dev Minimal mock implementing the IOwnable interface expected by LifecycleEventLog.
contract MockBondToken {
    address public owner;

    constructor(address owner_) {
        owner = owner_;
    }
}

/// @dev Full test suite for LifecycleEventLog — covers lifecycle event recording
///      with ownership-based access control (only token owner can record events).
contract LifecycleEventLogTest is Test {
    LifecycleEventLog internal lel;

    address internal issuer = makeAddr("issuer");
    address internal stranger = makeAddr("stranger");

    MockBondToken internal bondToken;
    bytes32 internal docHash = keccak256("document-content");

    function setUp() public {
        lel = new LifecycleEventLog();
        bondToken = new MockBondToken(issuer);
    }

    // -------------------------------------------------------------------------
    // recordEvent — happy paths
    // -------------------------------------------------------------------------

    function test_recordEvent_byTokenOwner() public {
        vm.warp(1_000_000);
        vm.prank(issuer);
        lel.recordEvent(
            address(bondToken),
            LifecycleEventLog.EventType.ISSUANCE_COMPLETED,
            docHash,
            "Issuance finalized"
        );

        assertEq(lel.getEventCount(address(bondToken)), 1);

        (
            LifecycleEventLog.EventType eventType,
            bytes32 hash,
            string memory details,
            address actor,
            uint256 ts
        ) = lel.getEvent(address(bondToken), 0);

        assertEq(uint8(eventType), uint8(LifecycleEventLog.EventType.ISSUANCE_COMPLETED));
        assertEq(hash, docHash);
        assertEq(details, "Issuance finalized");
        assertEq(actor, issuer);
        assertEq(ts, 1_000_000);
    }

    function test_recordEvent_emitsEvent() public {
        vm.warp(2_000_000);
        vm.prank(issuer);

        vm.expectEmit(true, false, false, true);
        emit LifecycleEventLog.EventRecorded(
            address(bondToken),
            LifecycleEventLog.EventType.COUPON_SCHEDULED,
            docHash,
            issuer,
            2_000_000
        );

        lel.recordEvent(
            address(bondToken),
            LifecycleEventLog.EventType.COUPON_SCHEDULED,
            docHash,
            "Coupon Q1"
        );
    }

    function test_recordEvent_multipleEvents() public {
        vm.startPrank(issuer);
        lel.recordEvent(
            address(bondToken), LifecycleEventLog.EventType.ISSUANCE_COMPLETED, docHash, "Event 1"
        );
        lel.recordEvent(
            address(bondToken), LifecycleEventLog.EventType.REPORT_PUBLISHED, bytes32(0), "Event 2"
        );
        lel.recordEvent(
            address(bondToken), LifecycleEventLog.EventType.MATURITY_REACHED, bytes32(0), "Event 3"
        );
        vm.stopPrank();

        assertEq(lel.getEventCount(address(bondToken)), 3);
    }

    function test_recordEvent_withZeroDocHash() public {
        vm.prank(issuer);
        lel.recordEvent(
            address(bondToken),
            LifecycleEventLog.EventType.MATURITY_REACHED,
            bytes32(0),
            "Bond matured"
        );

        (, bytes32 hash,,,) = lel.getEvent(address(bondToken), 0);
        assertEq(hash, bytes32(0));
    }

    // -------------------------------------------------------------------------
    // recordEvent — access control
    // -------------------------------------------------------------------------

    function test_recordEvent_revertsForNonOwner() public {
        vm.prank(stranger);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.recordEvent(
            address(bondToken), LifecycleEventLog.EventType.REPORT_PUBLISHED, docHash, "Denied"
        );
    }

    function test_recordEvent_differentTokensDifferentOwners() public {
        address otherIssuer = makeAddr("other-issuer");
        MockBondToken otherToken = new MockBondToken(otherIssuer);

        // otherIssuer can record on otherToken
        vm.prank(otherIssuer);
        lel.recordEvent(
            address(otherToken),
            LifecycleEventLog.EventType.ISSUANCE_COMPLETED,
            bytes32(0),
            "Other bond issued"
        );
        assertEq(lel.getEventCount(address(otherToken)), 1);

        // otherIssuer cannot record on bondToken (owned by issuer)
        vm.prank(otherIssuer);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.recordEvent(
            address(bondToken), LifecycleEventLog.EventType.REPORT_PUBLISHED, bytes32(0), "Denied"
        );
    }

    // -------------------------------------------------------------------------
    // getEventCount — zero for unknown token
    // -------------------------------------------------------------------------

    function test_getEventCount_returnsZeroForUnknownToken() public {
        address unknown = makeAddr("unknown");
        assertEq(lel.getEventCount(unknown), 0);
    }
}
