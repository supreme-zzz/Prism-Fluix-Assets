import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { AnimationSpeed } from '../types';
import { PrismLogo } from './PrismLogo';

interface WelcomeScreenProps {
  animationSpeed: AnimationSpeed;
  onComplete: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  animationSpeed,
  onComplete,
}) => {
  useEffect(() => {
    const delay = animationSpeed === 'off' ? 1100 : 2200;
    const timer = window.setTimeout(onComplete, delay);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [animationSpeed, onComplete]);

  const instant = animationSpeed === 'off';

  return (
    <div
      onClick={onComplete}
      role="button"
      tabIndex={0}
      aria-label="Welcome to Prism, click or press Enter to continue"
      className="min-h-screen w-full flex flex-col items-center justify-center px-6 relative overflow-hidden cursor-pointer select-none"
      style={{ backgroundColor: 'var(--app-bg)' }}
    >
      {/* Subtle animated refraction rings */}
      {!instant && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center" aria-hidden="true">
          <motion.div
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1.25, opacity: [0, 0.14, 0] }}
            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border border-zinc-400 dark:border-zinc-600"
          />
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1.5, opacity: [0, 0.08, 0] }}
            transition={{ duration: 2.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border border-zinc-400 dark:border-zinc-600"
          />
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center text-center max-w-xl">
        <motion.div
          initial={instant ? false : { opacity: 0, scale: 0.8, rotate: -12 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: instant ? 0 : 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 shadow-sm"
        >
          <PrismLogo className="w-12 h-12 text-zinc-950 dark:text-zinc-50" />
        </motion.div>

        <motion.h1
          initial={instant ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: instant ? 0 : 0.6, delay: instant ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="text-4xl sm:text-6xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 [text-wrap:balance]"
        >
          Welcome to Prism
        </motion.h1>

        <motion.div
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: instant ? 0 : 0.5, delay: instant ? 0 : 0.45 }}
          className="mt-10"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors">
            <span>Enter</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </motion.div>
      </div>
    </div>
  );
};
