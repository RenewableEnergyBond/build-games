// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { RoleManager } from "./RoleManager.sol";
import { DocumentAnchor } from "./DocumentAnchor.sol";

/// @title LifecycleEventLog — On-chain audit trail for Rebond project milestones
/// @notice Records typed lifecycle events and supports issuance package anchoring.
/// @dev Only accounts with ISSUER_ROLE or OPERATOR_ROLE may record events.
///      Issuance package anchoring is restricted to ISSUER_ROLE only.
contract LifecycleEventLog {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @notice Lifecycle event types matching the domain model.
    enum EventType {
        ISSUANCE_COMPLETED,
        PACKAGE_ANCHORED,
        REPORT_PUBLISHED,
        COUPON_SCHEDULED,
        PAYMENT_CONFIRMED,
        MATURITY_REACHED
    }

    /// @notice Stored record for a single lifecycle event.
    struct LifecycleEntry {
        EventType eventType;
        bytes32 docHash;
        string details;
        address actor;
        uint256 timestamp;
    }

    /// @notice Stored record for an issuance package.
    struct IssuancePackage {
        bytes32[] docHashes;
        string issuanceRef;
        address actor;
        uint256 timestamp;
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @notice Reference to the shared RoleManager contract.
    RoleManager public immutable ROLE_MANAGER;

    /// @notice Reference to the DocumentAnchor contract (used by issuance package).
    DocumentAnchor public immutable DOCUMENT_ANCHOR;

    /// @dev projectId => array of lifecycle entries
    mapping(bytes32 => LifecycleEntry[]) private _events;

    /// @dev projectId => IssuancePackage
    mapping(bytes32 => IssuancePackage) private _issuancePackages;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when a lifecycle event is recorded.
    event EventRecorded(
        bytes32 indexed projectId,
        EventType eventType,
        bytes32 docHash,
        address actor,
        uint256 timestamp
    );

    /// @notice Emitted when an issuance package is anchored.
    event IssuancePackageAnchored(
        bytes32 indexed projectId,
        bytes32[] docHashes,
        string issuanceRef,
        address actor,
        uint256 timestamp
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when the caller lacks the required role.
    error Unauthorized();

    /// @notice Thrown when an issuance package has already been anchored for a project.
    error PackageAlreadyAnchored(bytes32 projectId);

    /// @notice Thrown when the docHashes array is empty.
    error EmptyDocHashes();

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /// @param roleManager_ Address of the deployed RoleManager contract.
    /// @param documentAnchor_ Address of the deployed DocumentAnchor contract.
    constructor(address roleManager_, address documentAnchor_) {
        if (roleManager_ == address(0)) revert("LifecycleEventLog: roleManager is zero address");
        if (documentAnchor_ == address(0)) {
            revert("LifecycleEventLog: documentAnchor is zero address");
        }
        ROLE_MANAGER = RoleManager(roleManager_);
        DOCUMENT_ANCHOR = DocumentAnchor(documentAnchor_);
    }

    // -------------------------------------------------------------------------
    // External — write
    // -------------------------------------------------------------------------

    /// @notice Record a typed lifecycle event for a project.
    /// @param projectId Unique identifier of the project.
    /// @param eventType The lifecycle event type.
    /// @param docHash Optional document hash (pass bytes32(0) if none).
    /// @param details Free-text details about the event.
    function recordEvent(
        bytes32 projectId,
        EventType eventType,
        bytes32 docHash,
        string calldata details
    ) external {
        _checkIssuerOrOperator();

        uint256 ts = block.timestamp;
        _events[projectId].push(
            LifecycleEntry({
                eventType: eventType,
                docHash: docHash,
                details: details,
                actor: msg.sender,
                timestamp: ts
            })
        );

        emit EventRecorded(projectId, eventType, docHash, msg.sender, ts);
    }

    /// @notice Anchor an issuance closing package — groups multiple document hashes
    ///         as a permanent issuance proof. Restricted to ISSUER_ROLE.
    /// @param projectId Unique identifier of the project.
    /// @param docHashes Array of document hashes included in the issuance package.
    /// @param issuanceRef Off-chain reference identifier for the issuance.
    function anchorIssuancePackage(
        bytes32 projectId,
        bytes32[] calldata docHashes,
        string calldata issuanceRef
    ) external {
        _checkIssuer();

        if (docHashes.length == 0) revert EmptyDocHashes();
        if (_issuancePackages[projectId].timestamp != 0) {
            revert PackageAlreadyAnchored(projectId);
        }

        uint256 ts = block.timestamp;

        _issuancePackages[projectId] = IssuancePackage({
            docHashes: docHashes,
            issuanceRef: issuanceRef,
            actor: msg.sender,
            timestamp: ts
        });

        emit IssuancePackageAnchored(projectId, docHashes, issuanceRef, msg.sender, ts);

        // Also record a PACKAGE_ANCHORED lifecycle event
        _events[projectId].push(
            LifecycleEntry({
                eventType: EventType.PACKAGE_ANCHORED,
                docHash: bytes32(0),
                details: issuanceRef,
                actor: msg.sender,
                timestamp: ts
            })
        );

        emit EventRecorded(
            projectId, EventType.PACKAGE_ANCHORED, bytes32(0), msg.sender, ts
        );
    }

    // -------------------------------------------------------------------------
    // External — read
    // -------------------------------------------------------------------------

    /// @notice Returns the total number of lifecycle events recorded for a project.
    function getEventCount(bytes32 projectId) external view returns (uint256) {
        return _events[projectId].length;
    }

    /// @notice Returns a specific lifecycle event by index.
    function getEvent(
        bytes32 projectId,
        uint256 index
    )
        external
        view
        returns (EventType eventType, bytes32 docHash, string memory details, address actor, uint256 timestamp)
    {
        LifecycleEntry storage entry = _events[projectId][index];
        return (entry.eventType, entry.docHash, entry.details, entry.actor, entry.timestamp);
    }

    /// @notice Returns the issuance package for a project.
    /// @return docHashes The document hashes in the package.
    /// @return issuanceRef The off-chain issuance reference.
    /// @return actor The address that anchored the package.
    /// @return timestamp The block timestamp (0 if no package exists).
    function getIssuancePackage(bytes32 projectId)
        external
        view
        returns (bytes32[] memory docHashes, string memory issuanceRef, address actor, uint256 timestamp)
    {
        IssuancePackage storage pkg = _issuancePackages[projectId];
        return (pkg.docHashes, pkg.issuanceRef, pkg.actor, pkg.timestamp);
    }

    // -------------------------------------------------------------------------
    // Internal
    // -------------------------------------------------------------------------

    /// @dev Reverts if the caller has neither ISSUER_ROLE nor OPERATOR_ROLE.
    function _checkIssuerOrOperator() internal view {
        if (
            !ROLE_MANAGER.hasRole(ROLE_MANAGER.ISSUER_ROLE(), msg.sender)
                && !ROLE_MANAGER.hasRole(ROLE_MANAGER.OPERATOR_ROLE(), msg.sender)
        ) {
            revert Unauthorized();
        }
    }

    /// @dev Reverts if the caller does not have ISSUER_ROLE.
    function _checkIssuer() internal view {
        if (!ROLE_MANAGER.hasRole(ROLE_MANAGER.ISSUER_ROLE(), msg.sender)) {
            revert Unauthorized();
        }
    }
}
