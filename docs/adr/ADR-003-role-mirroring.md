# ADR-003 — On-Chain Roles Mirrored in Supabase RLS

**Date**: 2026-02-28
**Status**: **Superseded** (2026-03-03)

## Summary

This ADR originally described a role-mirroring architecture where on-chain roles
(managed by a dedicated contract) were replicated into a Supabase database via
an indexer webhook and enforced via Row Level Security policies.

## Why Superseded

The entire role system was removed. Permissions are now derived from contract
ownership: `BondToken.owner() == msg.sender`. There is no role registry, no
off-chain database, and no sync mechanism.

This simplification is possible because Rebond has a single privileged actor per
bond (the issuer/deployer) and all on-chain data is publicly readable.
