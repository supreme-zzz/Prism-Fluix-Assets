import React from 'react';
import { ArrowRight, Layers, Monitor, Shapes } from 'lucide-react';
import { PrismAsset, SuiteState } from '../types';

interface SuiteViewProps {
  assets: PrismAsset[];
  suiteState: SuiteState;
  onBrowseCategory: (folder: string) => void;
  onPreviewAsset: (asset: PrismAsset) => void;
}

export const SuiteView: React.FC<SuiteViewProps> = ({
  assets,
  suiteState,
  onBrowseCategory,
  onPreviewAsset,
}) => {
  const activeGlyphPack = assets.find((a) => a.id === suiteState.glyph.activeIconPackId);
  const activeGlyphFont = assets.find((a) => a.id === suiteState.glyph.activeFontId);
  const activeFluixWallpaper = assets.find((a) => a.id === suiteState.fluix.activeWallpaperId);
  const activeFluixTheme = assets.find((a) => a.id === suiteState.fluix.activeThemeId);

  const tokens = activeFluixTheme?.themeTokens ?? {
    mode: 'dark' as const,
    canvas: '#0A0A0C',
    surface: '#131316',
    surfaceElevated: '#1C1C21',
    border: '#27272A',
    textPrimary: '#F4F4F5',
    textMuted: '#A1A1AA',
    accent: '#E4E4E7',
    accentForeground: '#09090B',
    radius: '12px',
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Suite Integration Hub
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          Prism acts as the unified source for your creative suite. Applying an asset dispatches a live handoff packet over the local suite bridge to update Glyph or Fluix instantaneously.
        </p>
      </div>

      {/* Live Target Workspaces */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Glyph Workspace Card */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Shapes className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
                <h2 className="text-lg font-display font-semibold text-zinc-950 dark:text-zinc-50">
                  Glyph
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onBrowseCategory('IconPacks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50"
              >
                <span>Browse Packs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Active icon registry and interface typography synced from Prism.
            </p>

            {/* Live Glyph Dock Preview */}
            <div className="mt-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-5 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Active Icon Pack</div>
                  <button
                    type="button"
                    onClick={() => activeGlyphPack && onPreviewAsset(activeGlyphPack)}
                    className="text-sm font-medium text-zinc-950 dark:text-zinc-50 hover:underline text-left"
                  >
                    {activeGlyphPack?.title ?? 'None selected'}
                  </button>
                </div>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  {activeGlyphPack?.icons?.length ?? 0} SVGs
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2.5">
                {(activeGlyphPack?.icons?.slice(0, 6) ?? []).map((icon) => (
                  <div
                    key={icon.name}
                    className="aspect-square rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-center text-zinc-900 dark:text-zinc-100"
                    title={icon.name}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-5 h-5"
                      dangerouslySetInnerHTML={{ __html: icon.svg }}
                    />
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Active Typeface</div>
                  <div
                    style={{
                      fontFamily: activeGlyphFont?.fontSpec
                        ? `'${activeGlyphFont.fontSpec.family}', sans-serif`
                        : undefined,
                    }}
                    className="text-base font-semibold text-zinc-950 dark:text-zinc-50"
                  >
                    {activeGlyphFont?.title ?? 'System Default'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onBrowseCategory('Fonts')}
                  className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:underline"
                >
                  Change Font
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Fluix Workspace Card */}
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Monitor className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
                <h2 className="text-lg font-display font-semibold text-zinc-950 dark:text-zinc-50">
                  Fluix
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onBrowseCategory('Wallpapers')}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50"
              >
                <span>Browse Wallpapers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Live desktop canvas and shell surface tokens synchronized from Prism.
            </p>

            {/* Live Fluix Composite Preview */}
            <div className="mt-5 relative aspect-[16/10] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
              {activeFluixWallpaper?.proceduralGradient ? (
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(${activeFluixWallpaper.proceduralGradient.angle}deg, ${activeFluixWallpaper.proceduralGradient.stops.join(', ')})`,
                  }}
                />
              ) : activeFluixWallpaper?.previewImage ? (
                <img
                  src={activeFluixWallpaper.previewImage}
                  alt={activeFluixWallpaper.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-zinc-900" />
              )}

              {/* Floating Fluix Shell Window */}
              <div
                className="absolute inset-x-6 bottom-5 p-4 border shadow-xl backdrop-blur-md flex items-center justify-between gap-4"
                style={{
                  backgroundColor: `${tokens.surface}E8`,
                  borderColor: tokens.border,
                  color: tokens.textPrimary,
                  borderRadius: tokens.radius,
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">
                    {activeFluixWallpaper?.title ?? 'Default Canvas'} · {activeFluixTheme?.title ?? 'Default Theme'}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: tokens.textMuted }}>
                    Fluix shell tokens active ({tokens.mode})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => activeFluixTheme && onPreviewAsset(activeFluixTheme)}
                  className="px-3 py-1.5 text-xs font-medium shrink-0"
                  style={{
                    backgroundColor: tokens.accent,
                    color: tokens.accentForeground,
                    borderRadius: tokens.radius,
                  }}
                >
                  Inspect
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Suite Handoff History */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-zinc-500" />
            <h3 className="text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
              Recent Suite Handoffs
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-zinc-500">
            {suiteState.history.length} events
          </span>
        </div>

        {suiteState.history.length === 0 ? (
          <div className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No handoffs dispatched yet. Click “Apply in Glyph” or “Apply in Fluix” on any asset to sync it live.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {suiteState.history.slice(0, 8).map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-medium text-zinc-950 dark:text-zinc-50 capitalize shrink-0">
                    {item.target}
                  </span>
                  <span aria-hidden="true" className="text-zinc-400">·</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                    {item.assetTitle}
                  </span>
                  <span aria-hidden="true" className="text-zinc-400 hidden sm:inline">·</span>
                  <span className="text-zinc-500 dark:text-zinc-400 truncate hidden sm:inline">
                    {item.payloadSummary}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                  {new Date(item.appliedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
