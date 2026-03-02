// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { AccessControl } from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title RoleManager — On-chain role registry for Rebond
/// @notice Manages ISSUER, OPERATOR, and VIEWER roles using OpenZeppelin AccessControl.
/// @dev The deployer receives DEFAULT_ADMIN_ROLE and can grant/revoke all other roles.
///      Role changes emit auditable events (RoleGranted / RoleRevoked from AccessControl).
contract RoleManager is AccessControl {
    /// @notice Role identifier for issuers — can anchor documents, record lifecycle events,
    ///         and anchor issuance packages.
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    /// @notice Role identifier for operators — can anchor documents and record operational
    ///         lifecycle events (reports, coupons, payments).
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    /// @notice Role identifier for viewers — read-only access enforced off-chain.
    ///         Defined on-chain for role-mirroring to Supabase via Envio indexer.
    bytes32 public constant VIEWER_ROLE = keccak256("VIEWER_ROLE");

    /// @param admin Address that will receive DEFAULT_ADMIN_ROLE (typically the deployer).
    constructor(address admin) {
        if (admin == address(0)) revert("RoleManager: admin is zero address");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }
}
