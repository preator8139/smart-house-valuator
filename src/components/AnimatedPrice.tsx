import { useEffect, useRef, useState } from 'react';
import { formatUsd } from '../utils/valuationEngine';

interface AnimatedPriceProps {
  value: number;
  animate: boolean;
  className?: string;
}

export function AnimatedPrice({ value, animate, className = '' }: AnimatedPriceProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animate || prefersReduced) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const from = prevValueRef.current === value ? 0 : prevValueRef.current;
    const to = value;
    const duration = 680;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(to);
        prevValueRef.current = to;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, animate]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatUsd(displayValue)}
    </span>
  );
}
