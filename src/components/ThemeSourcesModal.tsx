import React, { useEffect, useState } from 'react';
import {
  Check,
  Globe,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { PrismAsset, RootedSourceId } from '../types';

interface ThemeSourcesModalProps {
  open: boolean;
  enabledSources: RootedSourceId[];
  feedQuery: string;
  isSyncing: boolean;
  rootedCount: number;
  onClose: () => void;
  onSyncFeeds: (sources: RootedSourceId[], query: string) => Promise<void>;
  onAddExtractedAssets: (assets: PrismAsset[], siteTitle: string) => Promise<void>;
}

const SOURCE_DIRECTORY: {
  id: RootedSourceId;
  name: string;
  domain: string;
  categories: string;
}[] = [
  {
    id: 'wallhaven',
    name: 'Wallhaven',
    domain: 'wallhaven.cc',
    categories: 'Wallpapers · 2×2 & 4×2 Widgets',
  },
  {
    id: 'iconify',
    name: 'Iconify',
    domain: 'iconify.design',
    categories: 'Vector SVG Icon Packs',
  },
  {
    id: 'github-themes',
    name: 'GitHub Themes',
    domain: 'Catppuccin · Rosé Pine · Tokyo Night',
    categories: 'Theme Color Tokens',
  },
  {
    id: 'reddit',
    name: 'Reddit Setups',
    domain: 'r/MinimalWallpaper · r/unixporn',
    categories: 'Wallpapers · Desktop Themes',
  },
  {
    id: 'google-fonts',
    name: 'Google Fonts',
    domain: 'fonts.google.com',
    categories: 'Live Web Type Kits',
  },
];

const QUICK_THEME_SITES = [
  'https://catppuccin.com',
  'https://rosepinetheme.com',
  'https://www.nordtheme.com',
];

export const ThemeSourcesModal: React.FC<ThemeSourcesModalProps> = ({
  open,
  enabledSources,
  feedQuery,
  isSyncing,
  rootedCount,
  onClose,
  onSyncFeeds,
  onAddExtractedAssets,
}) => {
  const [selectedSources, setSelectedSources] = useState<RootedSourceId[]>(enabledSources);
  const [queryInput, setQueryInput] = useState(feedQuery);
  const [siteUrl, setSiteUrl] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedPreview, setExtractedPreview] = useState<{
    siteTitle: string;
    assets: PrismAsset[];
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedSources(enabledSources);
    setQueryInput(feedQuery);
    setExtractError(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, enabledSources, feedQuery, onClose]);

  if (!open) return null;

  const toggleSource = (id: RootedSourceId) => {
    setSelectedSources((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExtractSite = async (targetUrl?: string) => {
    const raw = (targetUrl ?? siteUrl).trim();
    if (!raw) return;
    setSiteUrl(raw);
    setExtracting(true);
    setExtractError(null);
    setExtractedPreview(null);

    try {
      const res = await fetch(
        `/api/theme-sources/extract?url=${encodeURIComponent(raw)}`
      );
      const data = (await res.json()) as {
        siteTitle?: string;
        assets?: PrismAsset[];
        error?: string;
      };
      if (!res.ok) {
        setExtractError(data.error || 'Could not extract assets from this website.');
        return;
      }
      const list = data.assets ?? [];
      if (list.length === 0) {
        setExtractError('No images, themes, fonts, or icons were found on this page.');
        return;
      }
      setExtractedPreview({
        siteTitle: data.siteTitle || raw,
        assets: list,
      });
    } catch {
      setExtractError('Network error while connecting to theme website.');
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveExtracted = async () => {
    if (!extractedPreview || extractedPreview.assets.length === 0) return;
    await onAddExtractedAssets(extractedPreview.assets, extractedPreview.siteTitle);
    setExtractedPreview(null);
    setSiteUrl('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Theme Apps & Websites"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
              Rooted Theme Apps &amp; Websites
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Sync live assets from theme directories or extract from any theme website URL into Prism.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sources modal"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Connected Theme Feeds */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                Connected Theme Feeds
              </div>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                {rootedCount} live items in library
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SOURCE_DIRECTORY.map((src) => {
                const active = selectedSources.includes(src.id);
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => toggleSource(src.id)}
                    className={`flex items-start justify-between gap-3 p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-50 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/40 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                        {src.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {src.domain}
                      </div>
                      <div className="mt-1 text-[10px] font-mono text-zinc-400 dark:text-zinc-500 truncate">
                        {src.categories}
                      </div>
                    </div>
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        active
                          ? 'bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-950'
                          : 'border-zinc-300 dark:border-zinc-700'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onSyncFeeds(selectedSources, queryInput);
                    }
                  }}
                  placeholder="Topic for Wallhaven & Iconify (e.g. minimalist, nord, abstract)..."
                  aria-label="Theme feed topic query"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
              </div>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => onSyncFeeds(selectedSources, queryInput)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isSyncing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{isSyncing ? 'Syncing...' : 'Sync Feeds'}</span>
              </button>
            </div>
          </section>

          {/* Root Custom Website Extractor */}
          <section className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
              <div>
                <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  Root Any Theme Website URL
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Extracts wallpapers, color themes, 4×2 widgets, web fonts, and SVG icon sets from a website.
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExtractSite();
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <input
                type="text"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://catppuccin.com or any theme site..."
                aria-label="Theme website URL"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
              />
              <button
                type="submit"
                disabled={extracting || !siteUrl.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {extracting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Layers className="w-3.5 h-3.5" />
                )}
                <span>{extracting ? 'Extracting...' : 'Extract Assets'}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Try:</span>
              {QUICK_THEME_SITES.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleExtractSite(u)}
                  className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {u.replace(/^https?:\/\/(www\.)?/, '')}
                </button>
              ))}
            </div>

            {extractError && (
              <div className="p-3 rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                {extractError}
              </div>
            )}

            {extractedPreview && (
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {extractedPreview.siteTitle}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Found {extractedPreview.assets.length} items ready for Prism
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveExtracted}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Display All in Prism</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                  {extractedPreview.assets.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                    >
                      {item.previewImage ? (
                        <img
                          src={item.previewImage}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded object-cover shrink-0 bg-zinc-100 dark:bg-zinc-900"
                        />
                      ) : item.themeTokens ? (
                        <div
                          className="w-9 h-9 rounded border shrink-0 flex items-center justify-center"
                          style={{
                            backgroundColor: item.themeTokens.canvas,
                            borderColor: item.themeTokens.border,
                          }}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ backgroundColor: item.themeTokens.accent }}
                          />
                        </div>
                      ) : (
                        <div className="w-9 h-9 rounded bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-[10px] font-mono text-zinc-500 shrink-0">
                          {item.category === 'fonts' ? 'Aa' : 'SVG'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                          {item.category} · {item.format}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
