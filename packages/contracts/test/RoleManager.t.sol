// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { IAccessControl } from "@openzeppelin/contracts/access/IAccessControl.sol";
import { RoleManager } from "../src/RoleManager.sol";

/// @dev Full test suite for RoleManager — covers all E02-01 acceptance criteria.
contract RoleManagerTest is Test {
    RoleManager internal rm;

    address internal admin = makeAddr("admin");
    address internal issuer = makeAddr("issuer");
    address internal operator = makeAddr("operator");
    address internal viewer = makeAddr("viewer");
    address internal stranger = makeAddr("stranger");

    bytes32 internal issuerRole;
    bytes32 internal operatorRole;
    bytes32 internal viewerRole;
    bytes32 internal adminRole;

    function setUp() public {
        rm = new RoleManager(admin);

        // Cache role hashes to avoid consuming vm.prank on staticcalls
        issuerRole = rm.ISSUER_ROLE();
        operatorRole = rm.OPERATOR_ROLE();
        viewerRole = rm.VIEWER_ROLE();
        adminRole = rm.DEFAULT_ADMIN_ROLE();
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    function test_constructor_setsAdminRole() public view {
        assertTrue(rm.hasRole(adminRole, admin));
    }

    function test_constructor_revertsOnZeroAddress() public {
        vm.expectRevert("RoleManager: admin is zero address");
        new RoleManager(address(0));
    }

    // -------------------------------------------------------------------------
    // Role constants
    // -------------------------------------------------------------------------

    function test_roleConstants_areCorrect() public view {
        assertEq(issuerRole, keccak256("ISSUER_ROLE"));
        assertEq(operatorRole, keccak256("OPERATOR_ROLE"));
        assertEq(viewerRole, keccak256("VIEWER_ROLE"));
    }

    // -------------------------------------------------------------------------
    // Grant roles
    // -------------------------------------------------------------------------

    function test_grantIssuerRole() public {
        vm.prank(admin);
        rm.grantRole(issuerRole, issuer);

        assertTrue(rm.hasRole(issuerRole, issuer));
    }

    function test_grantOperatorRole() public {
        vm.prank(admin);
        rm.grantRole(operatorRole, operator);

        assertTrue(rm.hasRole(operatorRole, operator));
    }

    function test_grantViewerRole() public {
        vm.prank(admin);
        rm.grantRole(viewerRole, viewer);

        assertTrue(rm.hasRole(viewerRole, viewer));
    }

    function test_grantRole_emitsRoleGrantedEvent() public {
        vm.prank(admin);
        vm.expectEmit(true, true, true, true);
        emit IAccessControl.RoleGranted(issuerRole, issuer, admin);
        rm.grantRole(issuerRole, issuer);
    }

    function test_grantRole_revertsForNonAdmin() public {
        vm.prank(stranger);
        vm.expectRevert();
        rm.grantRole(issuerRole, issuer);
    }

    // -------------------------------------------------------------------------
    // Revoke roles
    // -------------------------------------------------------------------------

    function test_revokeRole() public {
        vm.startPrank(admin);
        rm.grantRole(issuerRole, issuer);
        rm.revokeRole(issuerRole, issuer);
        vm.stopPrank();

        assertFalse(rm.hasRole(issuerRole, issuer));
    }

    function test_revokeRole_emitsRoleRevokedEvent() public {
        vm.startPrank(admin);
        rm.grantRole(issuerRole, issuer);

        vm.expectEmit(true, true, true, true);
        emit IAccessControl.RoleRevoked(issuerRole, issuer, admin);
        rm.revokeRole(issuerRole, issuer);
        vm.stopPrank();
    }

    function test_revokeRole_revertsForNonAdmin() public {
        vm.prank(admin);
        rm.grantRole(issuerRole, issuer);

        vm.prank(stranger);
        vm.expectRevert();
        rm.revokeRole(issuerRole, issuer);
    }

    // -------------------------------------------------------------------------
    // Renounce role
    // -------------------------------------------------------------------------

    function test_renounceRole() public {
        vm.prank(admin);
        rm.grantRole(issuerRole, issuer);

        vm.prank(issuer);
        rm.renounceRole(issuerRole, issuer);

        assertFalse(rm.hasRole(issuerRole, issuer));
    }

    // -------------------------------------------------------------------------
    // Role membership — negative checks
    // -------------------------------------------------------------------------

    function test_strangerHasNoRoles() public view {
        assertFalse(rm.hasRole(issuerRole, stranger));
        assertFalse(rm.hasRole(operatorRole, stranger));
        assertFalse(rm.hasRole(viewerRole, stranger));
        assertFalse(rm.hasRole(adminRole, stranger));
    }
}
