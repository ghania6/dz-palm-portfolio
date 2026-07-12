'use client';

import { useRef, useCallback, useEffect, type MouseEvent } from 'react';
import { gsap } from 'gsap';

/**
 * React-idiomatic magnetic hover hook.
 *
 * Returns event handlers to spread onto a JSX element — never touches the
 * DOM imperatively, so it cannot cause a hydration mismatch.
 *
 * Usage:
 *   const magnetic = useMagneticButton();
 *   <a className="magnetic-item" {...magnetic}>Click</a>
 */
export function useMagneticButton() {
  const isInitialized = useRef(false);
  const elRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    isInitialized.current = true;
    return () => {
      isInitialized.current = false;
    };
  }, []);

  const onMouseMove = useCallback((e: MouseEvent<HTMLElement>) => {
    if (!isInitialized.current) return;
    const el = e.currentTarget;
    elRef.current = el;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    gsap.to(el, { x: x * 0.4, y: y * 0.4, duration: 0.4, ease: 'power2.out' });
  }, []);

  const onMouseLeave = useCallback((e: MouseEvent<HTMLElement>) => {
    if (!isInitialized.current) return;
    const el = e.currentTarget;
    gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' });
  }, []);

  return { onMouseMove, onMouseLeave };
}
