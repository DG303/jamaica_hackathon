'use client';
import { useEffect, useState } from 'react';

// Mirrors the Elementor counter widget on dbankjm.com: big number over a bold centred label, counting up from 0.
// Server render shows the final value; the count-up only runs when the viewer hasn't asked for reduced motion.
export default function Counter({ value, suffix = '', label, title }: { value: number; suffix?: string; label: string; title?: string }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now(), ms = 2000;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms), eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <div className="counter" title={title}>
      <div className="counter-number" aria-hidden>{shown.toLocaleString()}{suffix}</div>
      <div className="counter-title"><span className="sr-only">{value.toLocaleString()}{suffix} </span>{label}</div>
    </div>
  );
}
