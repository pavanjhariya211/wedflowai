import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Every animation in the app checks this first. On web it follows prefers-reduced-motion.
export function useReducedMotion() {
 const [reduced, setReduced] = useState(true);
 useEffect(() => {
  let live = true;
  AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (live) setReduced(value); }).catch(() => { if (live) setReduced(false); });
  const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value: boolean) => setReduced(value));
  return () => { live = false; sub?.remove?.(); };
 }, []);
 return reduced;
}
