import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Globe,
  Layers,
  Moon,
  Palette,
  RefreshCw,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  AccentColorId,
  AnimationSpeed,
  AppView,
  SurfaceTone,
} from '../types';

interface SettingsViewProps {
  themeMode: 'light' | 'dark';
  accent: AccentColorId;
  surfaceTone: SurfaceTone;
  animationSpeed: AnimationSpeed;
  onSelectThemeMode: (mode: 'light' | 'dark') => void;
  onSelectAccent: (accent: AccentColorId) => void;
  onSelectSurfaceTone: (tone: SurfaceTone) => void;
  onSelectAnimationSpeed: (speed: AnimationSpeed) => void;
  onOpenView: (view: AppView) => void;
  onOpenSources?: () => void;
}

const ACCENT_CHOICES: {
  id: AccentColorId;
  label: string;
  hex: string;
  swatch: string;
}[] = [
  { id: 'monochrome', label: 'Monochrome Ink', hex: '#18181B', swatch: 'bg-zinc-900 dark:bg-zinc-100' },
  { id: 'cobalt', label: 'Electric Cobalt', hex: '#2563EB', swatch: 'bg-blue-600' },
  { id: 'amber', label: 'Warm Amber', hex: '#D97706', swatch: 'bg-amber-600' },
  { id: 'crimson', label: 'Cinnabar Red', hex: '#DC2626', swatch: 'bg-red-600' },
  { id: 'emerald', label: 'Forest Emerald', hex: '#059669', swatch: 'bg-emerald-600' },
];

const SURFACE_CHOICES: { id: SurfaceTone; label: string; description: string }[] = [
  { id: 'neutral', label: 'Neutral Zinc', description: 'Balanced architectural paper & charcoal.' },
  { id: 'slate', label: 'Cool Slate', description: 'Crisp cool-toned mineral canvas.' },
  { id: 'contrast', label: 'Pure Contrast', description: 'Stark white & pure black OLED depth.' },
];

const ANIMATION_CHOICES: {
  id: AnimationSpeed;
  label: string;
  timing: string;
  description: string;
}[] = [
  {
    id: 'smooth',
    label: 'Smooth',
    timing: '240ms · Cubic Ease',
    description: 'Fluid gallery transitions, card settle curves, and modal easing.',
  },
  {
    id: 'snappy',
    label: 'Snappy',
    timing: '100ms · Direct',
    description: 'Tight, immediate transitions tuned for rapid asset browsing.',
  },
  {
    id: 'off',
    label: 'Reduced / Off',
    timing: '0ms · Instant',
    description: 'Disables motion transitions across cards, views, and overlays.',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  themeMode,
  accent,
  surfaceTone,
  animationSpeed,
  onSelectThemeMode,
  onSelectAccent,
  onSelectSurfaceTone,
  onSelectAnimationSpeed,
  onOpenView,
  onOpenSources,
}) => {
  const [pulseCount, setPulseCount] = useState(0);

  const springDuration =
    animationSpeed === 'off' ? 0 : animationSpeed === 'snappy' ? 0.12 : 0.32;

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Settings
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          Customize Prism&apos;s interface color palette, surface contrast, and motion behavior across the library.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* UI Color & Surface */}
        <section className="lg:col-span-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
            <div>
              <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
                UI Color &amp; Surface
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Choose base luminance, surface tone, and primary action accent.
              </p>
            </div>
          </div>

          {/* Base Theme Mode */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Color Mode
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSelectThemeMode('light')}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                  themeMode === 'light'
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Sun className="w-4 h-4" />
                  <span>Light</span>
                </span>
                {themeMode === 'light' && <Check className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onSelectThemeMode('dark')}
                className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                  themeMode === 'dark'
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Moon className="w-4 h-4" />
                  <span>Dark</span>
                </span>
                {themeMode === 'dark' && <Check className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              UI Accent Color
            </div>
            <div className="space-y-2">
              {ACCENT_CHOICES.map((opt) => {
                const active = accent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectAccent(opt.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                      active
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`w-4 h-4 rounded-full ${opt.swatch}`} />
                      <span>{opt.label}</span>
                    </span>
                    <span className="flex items-center gap-2 font-mono text-zinc-400">
                      <span>{opt.hex}</span>
                      {active && <Check className="w-3.5 h-3.5 text-zinc-950 dark:text-zinc-50" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Surface Tone */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Canvas Surface Tone
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SURFACE_CHOICES.map((tone) => {
                const active = surfaceTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => onSelectSurfaceTone(tone.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="text-xs font-medium text-zinc-950 dark:text-zinc-50">
                      {tone.label}
                    </div>
                    <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                      {tone.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Animations & Motion */}
        <section className="lg:col-span-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
              <div>
                <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
                  Animations &amp; Motion
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Adjust transition curves and hover responsiveness across pages and previews.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {ANIMATION_CHOICES.map((choice) => {
                const active = animationSpeed === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => {
                      onSelectAnimationSpeed(choice.id);
                      setPulseCount((c) => c + 1);
                    }}
                    className={`w-full p-4 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                        {choice.label}
                      </span>
                      <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        {choice.timing}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {choice.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Motion Sandbox */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Live Motion Preview
              </span>
              <button
                type="button"
                onClick={() => setPulseCount((c) => c + 1)}
                className="text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:underline"
              >
                Test Transition
              </button>
            </div>
            <div className="h-14 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 flex items-center justify-between overflow-hidden">
              <motion.div
                key={`${animationSpeed}-${pulseCount}`}
                initial={animationSpeed === 'off' ? false : { opacity: 0, x: -18, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: springDuration, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-2.5"
              >
                <span className="w-3 h-3 rounded-full bg-[var(--accent)]" />
                <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {animationSpeed === 'off'
                    ? 'Instant state updates enabled'
                    : `Previewing ${animationSpeed} curve (${Math.round(springDuration * 1000)}ms)`}
                </span>
              </motion.div>
              <Sparkles className="w-4 h-4 text-zinc-400" />
            </div>
          </div>
        </section>
      </div>

      {/* Suite, Sources, Collections & Updates Quick Access */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {onOpenSources && (
          <button
            type="button"
            onClick={onOpenSources}
            className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600 text-left transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
              <Globe className="w-4 h-4" />
              <span>Theme Apps &amp; Websites</span>
            </div>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              Configure Wallhaven, Iconify, GitHub themes, or extract from any website URL.
            </p>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenView('suite')}
          className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600 text-left transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
            <Layers className="w-4 h-4" />
            <span>Glyph &amp; Fluix Suite Bridge</span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Inspect active synced icon packs, wallpapers, themes, and handoff history.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenView('collections')}
          className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600 text-left transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
            <Palette className="w-4 h-4" />
            <span>Collections &amp; Folders</span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Create and organize curated project kits across all asset categories.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenView('releases')}
          className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600 text-left transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
            <RefreshCw className="w-4 h-4" />
            <span>Updates &amp; Library Backup</span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Check GitHub Releases for app updates or export a JSON library backup.
          </p>
        </button>
      </section>
    </div>
  );
};
