import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

// Match the server during hydration, then allow client-only content.
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
