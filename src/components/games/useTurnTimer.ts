import { useEffect, useRef, useState } from 'react';

interface UseTurnTimerOptions {
  durationSec: number;
  isPaused: boolean;
  onTick?: (secondsLeft: number) => void;
  onExpire: () => void;
  playTick: () => void;
}

export function useTurnTimer({
  durationSec,
  isPaused,
  onTick,
  onExpire,
  playTick,
}: UseTurnTimerOptions) {
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const secondsRef = useRef(durationSec);
  const expiredRef = useRef(false);
  const lastWholeRef = useRef(durationSec);
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);
  const playTickRef = useRef(playTick);

  useEffect(() => {
    onExpireRef.current = onExpire;
    onTickRef.current = onTick;
    playTickRef.current = playTick;
  });

  useEffect(() => {
    secondsRef.current = durationSec;
    setSecondsLeft(durationSec);
    lastWholeRef.current = durationSec;
    expiredRef.current = false;
  }, [durationSec]);

  useEffect(() => {
    if (isPaused || expiredRef.current) return;

    const interval = window.setInterval(() => {
      if (expiredRef.current) return;
      const next = Math.max(0, +(secondsRef.current - 0.2).toFixed(1));
      secondsRef.current = next;
      setSecondsLeft(next);

      const whole = Math.ceil(next);
      if (whole !== lastWholeRef.current) {
        lastWholeRef.current = whole;
        onTickRef.current?.(whole);
        if (whole > 0 && whole <= 5) {
          playTickRef.current();
        }
      }

      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        window.clearInterval(interval);
        onExpireRef.current();
      }
    }, 200);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  return secondsLeft;
}
