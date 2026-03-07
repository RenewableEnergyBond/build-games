// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @dev Minimal interface to check token ownership (ERC-173 / OpenZeppelin Ownable).
interface IOwnable {
    function owner() external view returns (address);
}

/// @title LifecycleEventLog — On-chain audit trail for Rebond bond token milestones
/// @notice Records typed lifecycle events keyed by token address.
/// @dev Only the owner of the referenced BondToken contract may record events.
///      Events are publicly readable for transparency.
contract LifecycleEventLog {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @notice Lifecycle event types matching the domain model.
    enum EventType {
        ISSUANCE_COMPLETED,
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

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @dev tokenAddress => array of lifecycle entries
    mapping(address => LifecycleEntry[]) private _events;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when a lifecycle event is recorded.
    event EventRecorded(
        address indexed tokenAddress,
        EventType eventType,
        bytes32 docHash,
        address actor,
        uint256 timestamp
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when the caller is not the owner of the token contract.
    error Unauthorized();

    // -------------------------------------------------------------------------
    // External — write
    // -------------------------------------------------------------------------

    /// @notice Record a typed lifecycle event for a bond token.
    /// @param tokenAddress Address of the BondToken contract.
    /// @param eventType The lifecycle event type.
    /// @param docHash Optional document hash (pass bytes32(0) if none).
    /// @param details Free-text details about the event.
    function recordEvent(
        address tokenAddress,
        EventType eventType,
        bytes32 docHash,
        string calldata details
    ) external {
        if (IOwnable(tokenAddress).owner() != msg.sender) revert Unauthorized();

        uint256 ts = block.timestamp;
        _events[tokenAddress].push(
            LifecycleEntry({
                eventType: eventType,
                docHash: docHash,
                details: details,
                actor: msg.sender,
                timestamp: ts
            })
        );

        emit EventRecorded(tokenAddress, eventType, docHash, msg.sender, ts);
    }

    // -------------------------------------------------------------------------
    // External — read
    // -------------------------------------------------------------------------

    /// @notice Returns the total number of lifecycle events recorded for a bond token.
    function getEventCount(address tokenAddress) external view returns (uint256) {
        return _events[tokenAddress].length;
    }

    /// @notice Returns a specific lifecycle event by index.
    function getEvent(address tokenAddress, uint256 index)
        external
        view
        returns (
            EventType eventType,
            bytes32 docHash,
            string memory details,
            address actor,
            uint256 timestamp
        )
    {
        LifecycleEntry storage entry = _events[tokenAddress][index];
        return (entry.eventType, entry.docHash, entry.details, entry.actor, entry.timestamp);
    }
}
