import { useEffect, useMemo, useState } from "react";
import { splitMs } from "../utils/countdown";

/**
 * Single source of truth for early-bird state on the website.
 * Inputs come from the existing admin-controlled Course (promo_active, early_bird_price, regular_price) plus the optional
 * early_bird_ends_at deadline. The server's clock is used (server_time) so a wrong phone clock can't extend the offer.
 * The backend independently charges the regular price after the deadline, so this is display-only.
 */
export default function useEarlyBird(course) {
  const end = course.early_bird_ends_at ? new Date(course.early_bird_ends_at).getTime() : null;
  const offset = useMemo(() => (course.server_time ? new Date(course.server_time).getTime() - Date.now() : 0), [course.server_time]);
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    setNow(Date.now() + offset);
    if (end === null || Date.now() + offset >= end) return undefined;     // nothing to tick (no deadline, or already over)
    const id = setInterval(() => {
      const n = Date.now() + offset;
      setNow(n);
      if (n >= end) clearInterval(id);                                   // stop at zero
    }, 1000);
    return () => clearInterval(id);
  }, [end, offset]);

  const left = end === null ? null : Math.max(0, end - now);
  const expired = end !== null && left === 0;
  const active = !!course.promo_active && course.early_bird_active !== false && !expired;
  return {
    active, expired, endsAt: end === null ? null : new Date(end),
    parts: left === null ? null : splitMs(left),
    earlyPrice: course.early_bird_price, regularPrice: course.regular_price,
    price: active ? course.early_bird_price : course.regular_price,
  };
}
