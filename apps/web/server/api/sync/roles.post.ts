/**
 * POST /api/sync/roles — Envio indexer webhook handler (E03-02).
 *
 * Receives on-chain RoleGranted / RoleRevoked events from the Envio
 * indexer and upserts/deletes rows in the `user_roles` table.
 *
 * This is the write path for role mirroring (ADR-003):
 *   RoleManager.sol → Envio Indexer → this endpoint → Supabase
 *
 * Security:
 *   - Protected by a shared webhook secret (SYNC_WEBHOOK_SECRET)
 *   - Uses the service role Supabase client (bypasses RLS)
 *
 * Payload format (from Envio indexer):
 *   {
 *     "eventType": "RoleGranted" | "RoleRevoked",
 *     "role": "0x...",       // bytes32 role hash
 *     "account": "0x...",    // wallet address
 *     "sender": "0x...",     // who granted/revoked
 *     "blockTimestamp": 1234567890
 *   }
 */
import { ROLES } from "@rebond/shared";
import type { Database } from "@rebond/shared/database";

/** Expected shape of the Envio webhook payload. */
interface RoleSyncPayload {
  eventType: "RoleGranted" | "RoleRevoked";
  role: string;
  account: string;
  sender: string;
  blockTimestamp: number;
}

/** Validate that the role hash is one we recognise. */
function isKnownRole(role: string): boolean {
  const knownRoles: readonly string[] = [
    ROLES.ISSUER,
    ROLES.OPERATOR,
    ROLES.VIEWER,
    ROLES.DEFAULT_ADMIN,
  ];
  return knownRoles.includes(role);
}

/** Normalise an Ethereum address to lowercase. */
function normalizeAddress(address: string): string {
  return address.toLowerCase();
}

export default defineEventHandler(async (event) => {
  // ── Verify webhook secret ──────────────────────────────────────────
  const config = useRuntimeConfig();
  const expectedSecret = config.syncWebhookSecret as string;

  if (!expectedSecret) {
    throw createError({
      statusCode: 500,
      statusMessage: "SYNC_WEBHOOK_SECRET is not configured.",
    });
  }

  const authHeader = getHeader(event, "authorization");
  if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized: invalid webhook secret.",
    });
  }

  // ── Parse and validate payload ─────────────────────────────────────
  const body = (await readBody(event)) as RoleSyncPayload;

  if (!body.eventType || !body.role || !body.account) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid payload: eventType, role, and account are required.",
    });
  }

  if (body.eventType !== "RoleGranted" && body.eventType !== "RoleRevoked") {
    throw createError({
      statusCode: 400,
      statusMessage: `Unknown eventType: ${body.eventType}`,
    });
  }

  if (!isKnownRole(body.role)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Unknown role hash: ${body.role}`,
    });
  }

  const address = normalizeAddress(body.account);
  const supabase = useSupabaseServiceClient();

  // ── Handle RoleGranted ─────────────────────────────────────────────
  if (body.eventType === "RoleGranted") {
    const grantedAt = body.blockTimestamp
      ? new Date(body.blockTimestamp * 1000).toISOString()
      : new Date().toISOString();

    const row: Database["public"]["Tables"]["user_roles"]["Insert"] = {
      address,
      role: body.role,
      project_id: null,
      granted_at: grantedAt,
    };

    const { error } = await supabase.from("user_roles").upsert(row, {
      onConflict: "address,role",
    });

    if (error) {
      console.error("[Sync] Failed to upsert role:", error);
      throw createError({
        statusCode: 500,
        statusMessage: `Supabase upsert failed: ${error.message}`,
      });
    }

    return { status: "ok", action: "granted", address, role: body.role };
  }

  // ── Handle RoleRevoked ─────────────────────────────────────────────
  if (body.eventType === "RoleRevoked") {
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("address", address)
      .eq("role", body.role)
      .is("project_id", null);

    if (error) {
      console.error("[Sync] Failed to delete role:", error);
      throw createError({
        statusCode: 500,
        statusMessage: `Supabase delete failed: ${error.message}`,
      });
    }

    return { status: "ok", action: "revoked", address, role: body.role };
  }
});
