// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @dev Minimal interface to check token ownership (ERC-173 / OpenZeppelin Ownable).
interface IOwnable {
    function owner() external view returns (address);
}

/// @title ReportingAnchor — On-chain integrity anchoring for bond reporting documents
/// @notice Stores keccak256 hash + metadata URI per (tokenAddress, docHash) pair.
/// @dev Only the owner of the referenced BondToken contract may anchor reports.
///      Anchored data is publicly readable for transparency and verification.
contract ReportingAnchor {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @notice Stored record for a single anchored report.
    struct AnchorEntry {
        string metadataURI;
        address actor;
        uint256 timestamp;
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @dev (tokenAddress, docHash) => anchor entry
    mapping(address => mapping(bytes32 => AnchorEntry)) private _anchors;

    /// @dev tokenAddress => array of doc hashes (for enumeration)
    mapping(address => bytes32[]) private _docHashes;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when a report is anchored.
    event ReportAnchored(
        address indexed tokenAddress,
        bytes32 docHash,
        string metadataURI,
        address actor,
        uint256 timestamp
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when the caller is not the owner of the token contract.
    error Unauthorized();

    /// @notice Thrown when a (tokenAddress, docHash) pair already exists.
    error DuplicateAnchor(address tokenAddress, bytes32 docHash);

    // -------------------------------------------------------------------------
    // External — write
    // -------------------------------------------------------------------------

    /// @notice Anchor a report document hash for a bond token.
    /// @param tokenAddress Address of the BondToken contract.
    /// @param docHash keccak256 hash of the report document.
    /// @param metadataURI URI pointing to structured metadata (e.g. IPFS CID).
    function anchorReport(
        address tokenAddress,
        bytes32 docHash,
        string calldata metadataURI
    ) external {
        if (IOwnable(tokenAddress).owner() != msg.sender) revert Unauthorized();
        if (_anchors[tokenAddress][docHash].timestamp != 0) {
            revert DuplicateAnchor(tokenAddress, docHash);
        }

        uint256 ts = block.timestamp;
        _anchors[tokenAddress][docHash] =
            AnchorEntry({ metadataURI: metadataURI, actor: msg.sender, timestamp: ts });
        _docHashes[tokenAddress].push(docHash);

        emit ReportAnchored(tokenAddress, docHash, metadataURI, msg.sender, ts);
    }

    // -------------------------------------------------------------------------
    // External — read
    // -------------------------------------------------------------------------

    /// @notice Returns the anchor data for a (tokenAddress, docHash) pair.
    /// @param tokenAddress Address of the BondToken contract.
    /// @param docHash keccak256 hash of the report document.
    /// @return metadataURI The metadata URI.
    /// @return actor The address that anchored the report.
    /// @return timestamp The block timestamp when the report was anchored.
    function getAnchor(
        address tokenAddress,
        bytes32 docHash
    ) external view returns (string memory metadataURI, address actor, uint256 timestamp) {
        AnchorEntry storage entry = _anchors[tokenAddress][docHash];
        return (entry.metadataURI, entry.actor, entry.timestamp);
    }

    /// @notice Returns the total number of anchored reports for a bond token.
    /// @param tokenAddress Address of the BondToken contract.
    function getAnchorCount(address tokenAddress) external view returns (uint256) {
        return _docHashes[tokenAddress].length;
    }
}
