/** Pure helpers (no React) so the maths can be tested on their own. */
export function splitMs(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));          // never negative
  return { days: Math.floor(t / 86400), hours: Math.floor((t % 86400) / 3600), mins: Math.floor((t % 3600) / 60), secs: t % 60 };
}
export const pad2 = (n) => String(n).padStart(2, "0");
