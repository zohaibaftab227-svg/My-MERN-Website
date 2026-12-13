import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../services/api';

// Runs `fn` on mount and whenever deps change. Returns { data, loading, error, reload, setData }.
export default function useFetch(fn, deps = [], { silent = false, initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const res = await fnRef.current();
      if (id === seq.current) { setData(res); setError(null); }
    } catch (e) {
      if (id === seq.current) {
        setError(getErrorMessage(e));
        if (!silent) toast.error(getErrorMessage(e));
      }
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [silent]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, deps);

  return { data, loading, error, reload, setData };
}
