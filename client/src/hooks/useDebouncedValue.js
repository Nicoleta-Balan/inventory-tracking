import { useEffect, useState } from 'react';

/** Returns the value only after it has stopped changing for `delay` ms, so typing sends one request. */
export const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // a new key press cancels the previous timer
  }, [value, delay]);

  return debounced;
};
