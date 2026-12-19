import { useEffect, useState } from 'react';

const primed = new Map<() => Promise<unknown>, unknown>();

/** Pre-run loaders so the next synchronous render already has data (SSR/tests). */
export async function primePlm(loaders: (() => Promise<unknown>)[]): Promise<void> {
  await Promise.all(loaders.map(async (l) => {
    if (!primed.has(l)) primed.set(l, await l());
  }));
}

/** Load async PLM data for a view; re-runs when deps change. Null while loading. */
export function usePlm<T>(loader: () => Promise<T>, deps: unknown[]): T | null {
  const [state, setState] = useState<T | null>(() =>
    primed.has(loader as () => Promise<unknown>) ? (primed.get(loader as () => Promise<unknown>) as T) : null,
  );
  useEffect(() => {
    const cached = primed.get(loader as () => Promise<unknown>);
    if (cached !== undefined) {
      setState(cached as T);
      return;
    }
    let live = true;
    loader().then(
      (v) => {
        if (live) setState(v);
      },
      (err) => {
        console.error('usePlm loader failed', err);
        // leave null — views show their loading/empty state
      },
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
