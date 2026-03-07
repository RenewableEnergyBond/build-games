#!/usr/bin/env bash
# Installs Foundry (Solidity) dependencies into lib/.
# Run automatically via `pnpm install` (postinstall hook).
# To add a dependency: add a line below, then run `pnpm install` from the root.
set -euo pipefail

# Skip if forge is not installed (e.g. CI lint/typecheck jobs).
if ! command -v forge &> /dev/null; then
  echo "forge not found — skipping Foundry dependency install."
  exit 0
fi

install_if_missing() {
  local name="$1"
  local repo="$2"
  local tag="${3:-}"

  if [ -d "lib/$name" ]; then
    return
  fi

  echo "Installing $name..."
  if [ -n "$tag" ]; then
    forge install "$repo@$tag" --no-git
  else
    forge install "$repo" --no-git
  fi
}

install_if_missing "forge-std"               "foundry-rs/forge-std"
install_if_missing "openzeppelin-contracts"   "OpenZeppelin/openzeppelin-contracts"  "v5.2.0"

echo "Foundry dependencies ready."
