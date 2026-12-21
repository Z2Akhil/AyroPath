import { useEffect, useState } from 'react';

/** Refresh time-sensitive controls only when a cutoff is reached. */
export function useDeadlineClock(deadlines: number[]) {
  const [now, setNow] = useState(Date.now);
  const next = deadlines.reduce((soonest, time) => time > now && time < soonest ? time : soonest, Infinity);

  useEffect(() => {
    if (!Number.isFinite(next)) return;
    // Browser timeouts are limited to a signed 32-bit delay.
    const delay = Math.max(0, Math.min(next - Date.now(), 2_147_483_647));
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [next, now]);

  return now;
}
