import { useEffect } from 'react';

// Start a load after commit. A cleanup before it starts (including a Strict
// Mode remount) cancels the obsolete request and its loading-state update.
export function useLoad(load: () => void) {
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) load();
    });
    return () => { cancelled = true; };
  }, [load]);
}
