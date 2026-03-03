/**
 * Avalanche chain IDs used across the application.
 */
export const CHAIN_ID = {
  FUJI: 43_113,
  MAINNET: 43_114,
} as const;

/**
 * Lifecycle event types matching LifecycleEventLog.EventType enum (uint8 values).
 */
export const LIFECYCLE_EVENT_TYPE = {
  ISSUANCE_COMPLETED: 0,
  REPORT_PUBLISHED: 1,
  COUPON_SCHEDULED: 2,
  PAYMENT_CONFIRMED: 3,
  MATURITY_REACHED: 4,
} as const;

/**
 * Human-readable lifecycle event labels.
 */
export const LIFECYCLE_EVENT_LABELS: Record<number, string> = {
  [LIFECYCLE_EVENT_TYPE.ISSUANCE_COMPLETED]: "Issuance Completed",
  [LIFECYCLE_EVENT_TYPE.REPORT_PUBLISHED]: "Report Published",
  [LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED]: "Coupon Scheduled",
  [LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED]: "Payment Confirmed",
  [LIFECYCLE_EVENT_TYPE.MATURITY_REACHED]: "Maturity Reached",
} as const;
