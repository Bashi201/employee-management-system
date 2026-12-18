import { useEffect, useState } from 'react';

// Milliseconds until just after the next minute starts
function msToNextMinute() {
  const current = new Date();
  return 60_000 - current.getSeconds() * 1000 - current.getMilliseconds() + 50;
}

// Current time, re-rendering right after each minute boundary
export default function useNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer;
    const schedule = () => {
      timer = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, msToNextMinute());
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  return now;
}
