/**
 * Rebond UI configuration — Institutional Fintech direction.
 *
 * primary  → "rebond" (teal #236476) — trust, institutional credibility
 * secondary → "green-rebond" (green #4a9f6d) — renewable energy positioning
 * neutral  → "slate" — professional neutral base
 *
 * The "gold" palette (#FDC500) is used directly via Tailwind utilities
 * (e.g. `text-gold-400`, `bg-gold-400`) for CTA accents and highlights.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: "rebond",
      secondary: "green-rebond",
      neutral: "slate",
    },
  },
});
