import React from 'react';
import { motion } from 'motion/react';
import {
  Image,
  LayoutGrid,
  Palette,
  Settings,
  Shapes,
  Type,
} from 'lucide-react';
import { AnimationSpeed, AppView } from '../types';
import { PrismLogo } from './PrismLogo';

interface MainMenuScreenProps {
  animationSpeed: AnimationSpeed;
  onSelectView: (view: AppView) => void;
}

const LEFT_BUTTONS: {
  view: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { view: 'wallpapers', label: 'Wallpaper', icon: Image },
  { view: 'themes', label: 'Themes', icon: Palette },
  { view: 'widgets', label: 'Widgets', icon: LayoutGrid },
];

const RIGHT_BUTTONS: {
  view: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { view: 'fonts', label: 'Fonts', icon: Type },
  { view: 'icons', label: 'Icons', icon: Shapes },
  { view: 'settings', label: 'Settings', icon: Settings },
];

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  animationSpeed,
  onSelectView,
}) => {
  const instant = animationSpeed === 'off';
  const duration = animationSpeed === 'snappy' ? 0.14 : 0.24;

  const renderButton = (
    item: (typeof LEFT_BUTTONS)[number],
    idx: number
  ) => {
    const Icon = item.icon;
    return (
      <motion.button
        key={item.view}
        type="button"
        initial={instant ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: instant ? 0 : duration,
          delay: instant ? 0 : idx * 0.03,
          ease: [0.16, 1, 0.3, 1],
        }}
        whileHover={instant ? undefined : { y: -1 }}
        whileTap={instant ? undefined : { scale: 0.985 }}
        onClick={() => onSelectView(item.view)}
        className="group w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-900 dark:hover:border-zinc-200 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <span className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-900 dark:text-zinc-100 group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-fg)] group-hover:border-transparent transition-colors shrink-0">
          <Icon className="w-4 h-4" />
        </span>
        <span className="text-sm font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {item.label}
        </span>
      </motion.button>
    );
  };

  return (
    <div
      className="h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 sm:px-6"
      style={{ backgroundColor: 'var(--app-bg)' }}
    >
      <div className="w-full max-w-xl space-y-6">
        <motion.div
          initial={instant ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: instant ? 0 : duration, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center gap-2.5"
        >
          <PrismLogo className="w-6 h-6 text-zinc-950 dark:text-zinc-50" />
          <h1 className="text-xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Prism
          </h1>
        </motion.div>

        {/* Compact 3-left / 3-right grid fitting cleanly without scrolling */}
        <div
          className="grid grid-cols-2 gap-3"
          role="navigation"
          aria-label="Main Menu"
        >
          <div className="space-y-3">
            {LEFT_BUTTONS.map((item, idx) => renderButton(item, idx))}
          </div>
          <div className="space-y-3">
            {RIGHT_BUTTONS.map((item, idx) => renderButton(item, idx + 3))}
          </div>
        </div>
      </div>
    </div>
  );
};
