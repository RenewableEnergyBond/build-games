// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { Test } from "forge-std/Test.sol";
import { Placeholder } from "../src/Placeholder.sol";

/// @dev Minimal test to validate the Foundry test pipeline
contract PlaceholderTest is Test {
    Placeholder internal placeholder;

    function setUp() public {
        placeholder = new Placeholder();
    }

    function test_name_returnsRebond() public view {
        assertEq(placeholder.name(), "Rebond");
    }
}
