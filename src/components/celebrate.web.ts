// Short, rare confetti for milestones. Loaded only when first needed and skipped under prefers-reduced-motion.
export function celebrate() {
 if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
 void import('canvas-confetti').then(({ default: confetti }) => confetti({
  particleCount: 90, spread: 70, startVelocity: 38, ticks: 140, origin: { y: 0.75 },
  colors: ['#9B1C2E', '#D9A441', '#F8E6E3', '#FFFBF3'], disableForReducedMotion: true,
 })).catch(() => {});
}
