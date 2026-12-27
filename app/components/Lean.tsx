'use client';

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

// Small, because the card holds buttons people are aiming at
const MAX_DEGREES = 4;
const SPRING = { stiffness: 170, damping: 20 };

/** The card leans toward the mouse, with a soft glare under it. Touch screens are left alone. */
export function Lean({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion() ?? false;
  const x = useMotionValue(0.5); // pointer position across the card, 0 to 1
  const y = useMotionValue(0.5);
  const over = useMotionValue(0);
  const rotateY = useSpring(useTransform(x, [0, 1], [-MAX_DEGREES, MAX_DEGREES]), SPRING);
  const rotateX = useSpring(useTransform(y, [0, 1], [MAX_DEGREES, -MAX_DEGREES]), SPRING);
  const glare = useSpring(over, SPRING);
  const left = useTransform(x, v => v * 100);
  const top = useTransform(y, v => v * 100);
  const light = useMotionTemplate`radial-gradient(circle at ${left}% ${top}%, rgb(255 255 255 / 0.22), transparent 55%)`;

  if (still) return children;
  return (
    <div
      className="h-full"
      onPointerMove={event => {
        if (event.pointerType !== 'mouse') return;
        const box = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - box.left) / box.width);
        y.set((event.clientY - box.top) / box.height);
        over.set(1);
      }}
      onPointerLeave={() => { x.set(0.5); y.set(0.5); over.set(0); }}
    >
      <motion.div className="relative h-full" style={{ rotateX, rotateY, transformPerspective: 2200 }}>
        {children}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-3xl" style={{ background: light, opacity: glare }} />
      </motion.div>
    </div>
  );
}
