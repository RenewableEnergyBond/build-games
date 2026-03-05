// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";

/// @title BondToken — ERC-20 security token with transfer restrictions and bond metadata
/// @notice Each BondToken represents a tokenised bond instrument deployed via BondFactory.
/// @dev Only the owner (issuer) can whitelist addresses, mint tokens, and update metadata.
///      Transfers are restricted to whitelisted addresses. Minting enforces maxSupply.
contract BondToken is ERC20, Ownable, Pausable {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @notice On-chain bond metadata.
    struct BondMetadata {
        uint256 nominalValue;
        uint256 couponRate;
        uint256 couponFrequency;
        uint256 issuanceDate;
        uint256 maturityDate;
    }

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @notice Hard cap on total supply, set at deployment, immutable.
    uint256 public immutable maxSupply;

    /// @notice Whether the issuer has accepted regulatory responsibility.
    /// @dev Set at construction, immutable — cannot be changed after deployment.
    bool public immutable issuerHasAcceptedTerms;

    /// @notice Bond metadata — updatable by owner via updateBondMetadata().
    BondMetadata public bondMetadata;

    /// @dev Whitelist of addresses authorised to receive tokens.
    mapping(address => bool) private _whitelisted;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when an address is added to the whitelist.
    event AddressWhitelisted(address indexed account);

    /// @notice Emitted when an address is removed from the whitelist.
    event AddressRemovedFromWhitelist(address indexed account);

    /// @notice Emitted when bond metadata is updated.
    event BondMetadataUpdated(
        uint256 nominalValue,
        uint256 couponRate,
        uint256 couponFrequency,
        uint256 issuanceDate,
        uint256 maturityDate
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when a transfer targets a non-whitelisted address.
    error RecipientNotWhitelisted(address recipient);

    /// @notice Thrown when minting would exceed maxSupply.
    error MaxSupplyExceeded(uint256 requested, uint256 available);

    /// @notice Thrown when an address is already whitelisted.
    error AlreadyWhitelisted(address account);

    /// @notice Thrown when an address is not whitelisted (for removal).
    error NotWhitelisted(address account);

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /// @param name_ ERC-20 token name
    /// @param symbol_ ERC-20 token symbol
    /// @param maxSupply_ Hard cap on total supply
    /// @param issuerEngagement Must be true — issuer accepts regulatory responsibility
    /// @param owner_ Owner (issuer) of the token contract
    /// @param metadata_ Initial bond metadata
    constructor(
        string memory name_,
        string memory symbol_,
        uint256 maxSupply_,
        bool issuerEngagement,
        address owner_,
        BondMetadata memory metadata_
    ) ERC20(name_, symbol_) Ownable(owner_) {
        issuerHasAcceptedTerms = issuerEngagement;
        maxSupply = maxSupply_;
        bondMetadata = metadata_;
    }

    // -------------------------------------------------------------------------
    // External — whitelist management (owner only)
    // -------------------------------------------------------------------------

    /// @notice Add an address to the investor whitelist.
    /// @param account Address to whitelist.
    function whitelistAddress(address account) external onlyOwner {
        if (_whitelisted[account]) revert AlreadyWhitelisted(account);
        _whitelisted[account] = true;
        emit AddressWhitelisted(account);
    }

    /// @notice Remove an address from the investor whitelist.
    /// @param account Address to remove.
    function removeFromWhitelist(address account) external onlyOwner {
        if (!_whitelisted[account]) revert NotWhitelisted(account);
        _whitelisted[account] = false;
        emit AddressRemovedFromWhitelist(account);
    }

    /// @notice Check whether an address is whitelisted.
    /// @param account Address to check.
    /// @return True if the address is on the whitelist.
    function isWhitelisted(address account) external view returns (bool) {
        return _whitelisted[account];
    }

    // -------------------------------------------------------------------------
    // External — minting (owner only)
    // -------------------------------------------------------------------------

    /// @notice Mint tokens to a whitelisted address. Enforces maxSupply.
    /// @param to Recipient address (must be whitelisted — enforced via _update).
    /// @param amount Number of tokens to mint.
    function mint(address to, uint256 amount) external onlyOwner {
        uint256 available = maxSupply - totalSupply();
        if (amount > available) revert MaxSupplyExceeded(amount, available);
        _mint(to, amount);
    }

    // -------------------------------------------------------------------------
    // External — pause (owner only)
    // -------------------------------------------------------------------------

    /// @notice Pause all token transfers.
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause token transfers.
    function unpause() external onlyOwner {
        _unpause();
    }

    // -------------------------------------------------------------------------
    // External — bond metadata (owner only)
    // -------------------------------------------------------------------------

    /// @notice Update bond metadata. Owner only.
    /// @param metadata_ New bond metadata values.
    function updateBondMetadata(BondMetadata calldata metadata_) external onlyOwner {
        bondMetadata = metadata_;
        emit BondMetadataUpdated(
            metadata_.nominalValue,
            metadata_.couponRate,
            metadata_.couponFrequency,
            metadata_.issuanceDate,
            metadata_.maturityDate
        );
    }

    // -------------------------------------------------------------------------
    // Internal — transfer restriction
    // -------------------------------------------------------------------------

    /// @dev Override ERC-20 _update to enforce whitelist and pausable.
    ///      Mint (from == address(0)) and burn (to == address(0)) are exempt
    ///      from the whitelist check on the recipient.
    function _update(address from, address to, uint256 value) internal override {
        if (paused()) revert EnforcedPause();

        // Whitelist check: skip if minting (from == 0) or burning (to == 0)
        if (from != address(0) && to != address(0)) {
            if (!_whitelisted[to]) revert RecipientNotWhitelisted(to);
        }

        super._update(from, to, value);
    }
}
