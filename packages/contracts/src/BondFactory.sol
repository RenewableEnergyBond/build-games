// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { BondToken } from "./BondToken.sol";

/// @title BondFactory — Deploys and registers BondToken instances for issuers
/// @notice Any wallet can deploy a bond token. The deployer becomes the owner (issuer).
/// @dev Requires issuerEngagement == true — the issuer must accept regulatory responsibility.
contract BondFactory {
    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    /// @dev All deployed bond token addresses (global registry).
    address[] private _allBonds;

    /// @dev issuer address => array of bond token addresses deployed by this issuer.
    mapping(address => address[]) private _bondsByIssuer;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted when a new BondToken is deployed.
    event BondTokenDeployed(
        address indexed tokenAddress,
        address indexed issuer,
        string name,
        string symbol,
        uint256 timestamp
    );

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    /// @notice Thrown when the issuer has not accepted regulatory responsibility.
    error IssuerEngagementRequired();

    // -------------------------------------------------------------------------
    // External — write
    // -------------------------------------------------------------------------

    /// @notice Deploy a new BondToken. The caller becomes the token owner (issuer).
    /// @param name_ ERC-20 token name
    /// @param symbol_ ERC-20 token symbol
    /// @param maxSupply_ Hard cap on total supply
    /// @param issuerEngagement Must be true — reverts otherwise
    /// @param metadata_ Initial bond metadata (nominalValue, couponRate, couponFrequency, issuanceDate, maturityDate)
    /// @return tokenAddress Address of the newly deployed BondToken contract
    function deployBond(
        string calldata name_,
        string calldata symbol_,
        uint256 maxSupply_,
        bool issuerEngagement,
        BondToken.BondMetadata calldata metadata_
    ) external returns (address tokenAddress) {
        if (!issuerEngagement) {
            revert IssuerEngagementRequired();
        }

        BondToken token =
            new BondToken(name_, symbol_, maxSupply_, issuerEngagement, msg.sender, metadata_);

        tokenAddress = address(token);
        _allBonds.push(tokenAddress);
        _bondsByIssuer[msg.sender].push(tokenAddress);

        emit BondTokenDeployed(tokenAddress, msg.sender, name_, symbol_, block.timestamp);
    }

    // -------------------------------------------------------------------------
    // External — read
    // -------------------------------------------------------------------------

    /// @notice Returns the total number of deployed bond tokens.
    function getBondCount() external view returns (uint256) {
        return _allBonds.length;
    }

    /// @notice Returns the bond token address at a given index in the global registry.
    /// @param index Index in the global bond array.
    function getBondAtIndex(uint256 index) external view returns (address) {
        return _allBonds[index];
    }

    /// @notice Returns all bond token addresses deployed by a given issuer.
    /// @param issuer Address of the issuer.
    function getBondsByIssuer(address issuer) external view returns (address[] memory) {
        return _bondsByIssuer[issuer];
    }
}
