// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { RoleManager } from "../src/RoleManager.sol";
import { DocumentAnchor } from "../src/DocumentAnchor.sol";

/// @dev Full test suite for DocumentAnchor — covers all E02-02 acceptance criteria.
contract DocumentAnchorTest is Test {
    RoleManager internal rm;
    DocumentAnchor internal da;

    address internal admin = makeAddr("admin");
    address internal issuer = makeAddr("issuer");
    address internal operator = makeAddr("operator");
    address internal viewer = makeAddr("viewer");
    address internal stranger = makeAddr("stranger");

    bytes32 internal projectId = keccak256("project-1");
    bytes32 internal docHash = keccak256("document-content");
    string internal metadataURI = "ipfs://QmTest123";

    function setUp() public {
        rm = new RoleManager(admin);
        da = new DocumentAnchor(address(rm));

        vm.startPrank(admin);
        rm.grantRole(rm.ISSUER_ROLE(), issuer);
        rm.grantRole(rm.OPERATOR_ROLE(), operator);
        rm.grantRole(rm.VIEWER_ROLE(), viewer);
        vm.stopPrank();
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    function test_constructor_setsRoleManager() public view {
        assertEq(address(da.ROLE_MANAGER()), address(rm));
    }

    function test_constructor_revertsOnZeroAddress() public {
        vm.expectRevert("DocumentAnchor: roleManager is zero address");
        new DocumentAnchor(address(0));
    }

    // -------------------------------------------------------------------------
    // anchorDocument — happy paths
    // -------------------------------------------------------------------------

    function test_anchorDocument_byIssuer() public {
        vm.prank(issuer);
        da.anchorDocument(projectId, docHash, metadataURI);

        (string memory uri, address actor, uint256 ts) = da.getAnchor(projectId, docHash);
        assertEq(uri, metadataURI);
        assertEq(actor, issuer);
        assertGt(ts, 0);
    }

    function test_anchorDocument_byOperator() public {
        vm.prank(operator);
        da.anchorDocument(projectId, docHash, metadataURI);

        (string memory uri, address actor, uint256 ts) = da.getAnchor(projectId, docHash);
        assertEq(uri, metadataURI);
        assertEq(actor, operator);
        assertGt(ts, 0);
    }

    function test_anchorDocument_emitsEvent() public {
        vm.warp(1_000_000);
        vm.prank(issuer);

        vm.expectEmit(true, false, false, true);
        emit DocumentAnchor.DocumentAnchored(projectId, docHash, metadataURI, issuer, 1_000_000);

        da.anchorDocument(projectId, docHash, metadataURI);
    }

    function test_anchorDocument_differentProjects_samehash() public {
        bytes32 project2 = keccak256("project-2");

        vm.prank(issuer);
        da.anchorDocument(projectId, docHash, metadataURI);

        vm.prank(issuer);
        da.anchorDocument(project2, docHash, "ipfs://QmOther");

        (, address actor1,) = da.getAnchor(projectId, docHash);
        (, address actor2,) = da.getAnchor(project2, docHash);
        assertEq(actor1, issuer);
        assertEq(actor2, issuer);
    }

    // -------------------------------------------------------------------------
    // anchorDocument — access control
    // -------------------------------------------------------------------------

    function test_anchorDocument_revertsForViewer() public {
        vm.prank(viewer);
        vm.expectRevert(DocumentAnchor.Unauthorized.selector);
        da.anchorDocument(projectId, docHash, metadataURI);
    }

    function test_anchorDocument_revertsForStranger() public {
        vm.prank(stranger);
        vm.expectRevert(DocumentAnchor.Unauthorized.selector);
        da.anchorDocument(projectId, docHash, metadataURI);
    }

    // -------------------------------------------------------------------------
    // anchorDocument — duplicate rejection
    // -------------------------------------------------------------------------

    function test_anchorDocument_revertsDuplicate() public {
        vm.prank(issuer);
        da.anchorDocument(projectId, docHash, metadataURI);

        vm.prank(issuer);
        vm.expectRevert(
            abi.encodeWithSelector(DocumentAnchor.DuplicateAnchor.selector, projectId, docHash)
        );
        da.anchorDocument(projectId, docHash, "ipfs://QmDuplicate");
    }

    // -------------------------------------------------------------------------
    // getAnchor — non-existent
    // -------------------------------------------------------------------------

    function test_getAnchor_returnsZeroForNonExistent() public view {
        (string memory uri, address actor, uint256 ts) =
            da.getAnchor(projectId, keccak256("non-existent"));
        assertEq(bytes(uri).length, 0);
        assertEq(actor, address(0));
        assertEq(ts, 0);
    }
}
