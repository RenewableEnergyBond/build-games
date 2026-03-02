// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { RoleManager } from "./RoleManager.sol";

/// @title DocumentAnchor — On-chain document integrity proofs for Rebond
/// @notice Anchors keccak256 document hashes with a metadata URI per project.
/// @dev Only accounts with ISSUER_ROLE or OPERATOR_ROLE on the linked RoleManager
///      may anchor documents. Each (projectId, docHash) pair is unique.
contract DocumentAnchor {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @notice On-chain record for an anchored document.
    struct Anchor {
        string metadataURI;
        address actor;
        uint256 timestamp;
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @notice Reference to the shared RoleManager contract.
    RoleManager public immutable ROLE_MANAGER;

    /// @dev projectId => docHash => Anchor
    mapping(bytes32 => mapping(bytes32 => Anchor)) private _anchors;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when a document hash is anchored.
    event DocumentAnchored(
        bytes32 indexed projectId,
        bytes32 docHash,
        string metadataURI,
        address actor,
        uint256 timestamp
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when the caller lacks the required role.
    error Unauthorized();

    /// @notice Thrown when the same document hash has already been anchored for a project.
    error DuplicateAnchor(bytes32 projectId, bytes32 docHash);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /// @param roleManager_ Address of the deployed RoleManager contract.
    constructor(address roleManager_) {
        if (roleManager_ == address(0)) revert("DocumentAnchor: roleManager is zero address");
        ROLE_MANAGER = RoleManager(roleManager_);
    }

    // -------------------------------------------------------------------------
    // External — write
    // -------------------------------------------------------------------------

    /// @notice Anchor a document hash on-chain.
    /// @param projectId Unique identifier of the project (derived from Supabase UUID).
    /// @param docHash keccak256 hash of the document file.
    /// @param metadataURI IPFS CID or URI pointing to document metadata.
    function anchorDocument(
        bytes32 projectId,
        bytes32 docHash,
        string calldata metadataURI
    ) external {
        _checkIssuerOrOperator();

        if (_anchors[projectId][docHash].timestamp != 0) {
            revert DuplicateAnchor(projectId, docHash);
        }

        uint256 ts = block.timestamp;
        _anchors[projectId][docHash] = Anchor({
            metadataURI: metadataURI,
            actor: msg.sender,
            timestamp: ts
        });

        emit DocumentAnchored(projectId, docHash, metadataURI, msg.sender, ts);
    }

    // -------------------------------------------------------------------------
    // External — read
    // -------------------------------------------------------------------------

    /// @notice Retrieve the anchor record for a given project and document hash.
    /// @return metadataURI The metadata URI.
    /// @return actor The address that anchored the document.
    /// @return timestamp The block timestamp at anchoring time (0 if not anchored).
    function getAnchor(
        bytes32 projectId,
        bytes32 docHash
    ) external view returns (string memory metadataURI, address actor, uint256 timestamp) {
        Anchor storage a = _anchors[projectId][docHash];
        return (a.metadataURI, a.actor, a.timestamp);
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
}
