import React from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { AppView } from '../types';
import { PrismLogo } from './PrismLogo';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onReturnToMenu: () => void;
  onOpenImport: () => void;
}

const MAIN_MENU_ITEMS: { id: AppView; label: string }[] = [
  { id: 'wallpapers', label: 'Wallpaper' },
  { id: 'themes', label: 'Themes' },
  { id: 'widgets', label: 'Widgets' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'icons', label: 'Icons' },
  { id: 'settings', label: 'Settings' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onReturnToMenu,
  onOpenImport,
}) => {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md">
      <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Back to Menu + Prism Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex items-center gap-2 text-sm font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 rounded-md"
            aria-label="Return to main menu"
          >
            <ArrowLeft className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
            <PrismLogo className="w-5 h-5 text-zinc-950 dark:text-zinc-50" />
            <span>Prism</span>
          </button>
        </div>

        {/* Zone 2: The 6 Main Menu Buttons */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7" aria-label="Main menu">
          {MAIN_MENU_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 rounded ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>
        </div>
      </div>
    </header>
  );
};
