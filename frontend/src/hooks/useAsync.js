import { useCallback, useEffect, useRef, useState } from "react";

export default function useAsync(fn, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: true });
  const alive = useRef(true);
  const run = useCallback(() => {
    set((s) => ({ ...s, loading: true, error: null }));
    return fn().then(
      (data) => alive.current && set({ data, error: null, loading: false }),
      (error) => alive.current && set({ data: null, error, loading: false })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false; }; }, [run]);
  return { ...state, reload: run, setData: (data) => set((s) => ({ ...s, data })) };
}
