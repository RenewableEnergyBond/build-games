// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { RoleManager } from "../src/RoleManager.sol";
import { DocumentAnchor } from "../src/DocumentAnchor.sol";
import { LifecycleEventLog } from "../src/LifecycleEventLog.sol";

/// @dev Full test suite for LifecycleEventLog — covers E02-03 and E02-04 acceptance criteria.
contract LifecycleEventLogTest is Test {
    RoleManager internal rm;
    DocumentAnchor internal da;
    LifecycleEventLog internal lel;

    address internal admin = makeAddr("admin");
    address internal issuer = makeAddr("issuer");
    address internal operator = makeAddr("operator");
    address internal viewer = makeAddr("viewer");
    address internal stranger = makeAddr("stranger");

    bytes32 internal projectId = keccak256("project-1");
    bytes32 internal docHash = keccak256("document-content");

    function setUp() public {
        rm = new RoleManager(admin);
        da = new DocumentAnchor(address(rm));
        lel = new LifecycleEventLog(address(rm), address(da));

        vm.startPrank(admin);
        rm.grantRole(rm.ISSUER_ROLE(), issuer);
        rm.grantRole(rm.OPERATOR_ROLE(), operator);
        rm.grantRole(rm.VIEWER_ROLE(), viewer);
        vm.stopPrank();
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    function test_constructor_setsReferences() public view {
        assertEq(address(lel.ROLE_MANAGER()), address(rm));
        assertEq(address(lel.DOCUMENT_ANCHOR()), address(da));
    }

    function test_constructor_revertsOnZeroRoleManager() public {
        vm.expectRevert("LifecycleEventLog: roleManager is zero address");
        new LifecycleEventLog(address(0), address(da));
    }

    function test_constructor_revertsOnZeroDocumentAnchor() public {
        vm.expectRevert("LifecycleEventLog: documentAnchor is zero address");
        new LifecycleEventLog(address(rm), address(0));
    }

    // -------------------------------------------------------------------------
    // recordEvent — happy paths
    // -------------------------------------------------------------------------

    function test_recordEvent_byIssuer() public {
        vm.warp(1_000_000);
        vm.prank(issuer);
        lel.recordEvent(
            projectId,
            LifecycleEventLog.EventType.ISSUANCE_COMPLETED,
            docHash,
            "Issuance finalized"
        );

        assertEq(lel.getEventCount(projectId), 1);

        (
            LifecycleEventLog.EventType eventType,
            bytes32 hash,
            string memory details,
            address actor,
            uint256 ts
        ) = lel.getEvent(projectId, 0);

        assertEq(uint8(eventType), uint8(LifecycleEventLog.EventType.ISSUANCE_COMPLETED));
        assertEq(hash, docHash);
        assertEq(details, "Issuance finalized");
        assertEq(actor, issuer);
        assertEq(ts, 1_000_000);
    }

    function test_recordEvent_byOperator() public {
        vm.prank(operator);
        lel.recordEvent(
            projectId,
            LifecycleEventLog.EventType.REPORT_PUBLISHED,
            docHash,
            "Q1 report"
        );

        assertEq(lel.getEventCount(projectId), 1);
    }

    function test_recordEvent_emitsEvent() public {
        vm.warp(2_000_000);
        vm.prank(issuer);

        vm.expectEmit(true, false, false, true);
        emit LifecycleEventLog.EventRecorded(
            projectId,
            LifecycleEventLog.EventType.COUPON_SCHEDULED,
            docHash,
            issuer,
            2_000_000
        );

        lel.recordEvent(
            projectId,
            LifecycleEventLog.EventType.COUPON_SCHEDULED,
            docHash,
            "Coupon Q1"
        );
    }

    function test_recordEvent_multipleEvents() public {
        vm.startPrank(issuer);
        lel.recordEvent(
            projectId, LifecycleEventLog.EventType.ISSUANCE_COMPLETED, docHash, "Event 1"
        );
        lel.recordEvent(
            projectId, LifecycleEventLog.EventType.REPORT_PUBLISHED, bytes32(0), "Event 2"
        );
        lel.recordEvent(
            projectId, LifecycleEventLog.EventType.MATURITY_REACHED, bytes32(0), "Event 3"
        );
        vm.stopPrank();

        assertEq(lel.getEventCount(projectId), 3);
    }

    function test_recordEvent_withZeroDocHash() public {
        vm.prank(issuer);
        lel.recordEvent(
            projectId,
            LifecycleEventLog.EventType.MATURITY_REACHED,
            bytes32(0),
            "Bond matured"
        );

        (, bytes32 hash,,,) = lel.getEvent(projectId, 0);
        assertEq(hash, bytes32(0));
    }

    // -------------------------------------------------------------------------
    // recordEvent — access control
    // -------------------------------------------------------------------------

    function test_recordEvent_revertsForViewer() public {
        vm.prank(viewer);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.recordEvent(
            projectId, LifecycleEventLog.EventType.REPORT_PUBLISHED, docHash, "Denied"
        );
    }

    function test_recordEvent_revertsForStranger() public {
        vm.prank(stranger);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.recordEvent(
            projectId, LifecycleEventLog.EventType.REPORT_PUBLISHED, docHash, "Denied"
        );
    }

    // -------------------------------------------------------------------------
    // anchorIssuancePackage — happy path
    // -------------------------------------------------------------------------

    function test_anchorIssuancePackage_byIssuer() public {
        vm.warp(3_000_000);

        bytes32[] memory hashes = new bytes32[](3);
        hashes[0] = keccak256("term-sheet");
        hashes[1] = keccak256("subscription-memo");
        hashes[2] = keccak256("closing-memo");

        vm.prank(issuer);
        lel.anchorIssuancePackage(projectId, hashes, "ISS-2026-001");

        // Check issuance package
        (bytes32[] memory storedHashes, string memory ref, address actor, uint256 ts) =
            lel.getIssuancePackage(projectId);

        assertEq(storedHashes.length, 3);
        assertEq(storedHashes[0], hashes[0]);
        assertEq(storedHashes[1], hashes[1]);
        assertEq(storedHashes[2], hashes[2]);
        assertEq(ref, "ISS-2026-001");
        assertEq(actor, issuer);
        assertEq(ts, 3_000_000);

        // Also records a PACKAGE_ANCHORED lifecycle event
        assertEq(lel.getEventCount(projectId), 1);
        (LifecycleEventLog.EventType eventType,,,,) = lel.getEvent(projectId, 0);
        assertEq(uint8(eventType), uint8(LifecycleEventLog.EventType.PACKAGE_ANCHORED));
    }

    function test_anchorIssuancePackage_emitsEvents() public {
        vm.warp(3_000_000);

        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("doc");

        vm.prank(issuer);

        vm.expectEmit(true, false, false, true);
        emit LifecycleEventLog.IssuancePackageAnchored(
            projectId, hashes, "REF-001", issuer, 3_000_000
        );

        lel.anchorIssuancePackage(projectId, hashes, "REF-001");
    }

    // -------------------------------------------------------------------------
    // anchorIssuancePackage — access control
    // -------------------------------------------------------------------------

    function test_anchorIssuancePackage_revertsForOperator() public {
        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("doc");

        vm.prank(operator);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.anchorIssuancePackage(projectId, hashes, "REF-001");
    }

    function test_anchorIssuancePackage_revertsForViewer() public {
        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("doc");

        vm.prank(viewer);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.anchorIssuancePackage(projectId, hashes, "REF-001");
    }

    function test_anchorIssuancePackage_revertsForStranger() public {
        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("doc");

        vm.prank(stranger);
        vm.expectRevert(LifecycleEventLog.Unauthorized.selector);
        lel.anchorIssuancePackage(projectId, hashes, "REF-001");
    }

    // -------------------------------------------------------------------------
    // anchorIssuancePackage — duplicate rejection
    // -------------------------------------------------------------------------

    function test_anchorIssuancePackage_revertsDuplicate() public {
        bytes32[] memory hashes = new bytes32[](1);
        hashes[0] = keccak256("doc");

        vm.prank(issuer);
        lel.anchorIssuancePackage(projectId, hashes, "REF-001");

        vm.prank(issuer);
        vm.expectRevert(
            abi.encodeWithSelector(LifecycleEventLog.PackageAlreadyAnchored.selector, projectId)
        );
        lel.anchorIssuancePackage(projectId, hashes, "REF-002");
    }

    // -------------------------------------------------------------------------
    // anchorIssuancePackage — empty hashes
    // -------------------------------------------------------------------------

    function test_anchorIssuancePackage_revertsEmptyDocHashes() public {
        bytes32[] memory hashes = new bytes32[](0);

        vm.prank(issuer);
        vm.expectRevert(LifecycleEventLog.EmptyDocHashes.selector);
        lel.anchorIssuancePackage(projectId, hashes, "REF-001");
    }

    // -------------------------------------------------------------------------
    // getEventCount — zero for unknown project
    // -------------------------------------------------------------------------

    function test_getEventCount_returnsZeroForUnknownProject() public view {
        assertEq(lel.getEventCount(keccak256("unknown")), 0);
    }

    // -------------------------------------------------------------------------
    // getIssuancePackage — non-existent
    // -------------------------------------------------------------------------

    function test_getIssuancePackage_returnsEmptyForNonExistent() public view {
        (bytes32[] memory hashes, string memory ref, address actor, uint256 ts) =
            lel.getIssuancePackage(keccak256("unknown"));

        assertEq(hashes.length, 0);
        assertEq(bytes(ref).length, 0);
        assertEq(actor, address(0));
        assertEq(ts, 0);
    }
}
