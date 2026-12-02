import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FolderPlus,
  HardDriveDownload,
  Heart,
  Monitor,
  Search,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { PrismAsset, UserCollection } from '../types';
import { ensureFontLoaded } from '../lib/fontLoader';
import { buildSvgDocument, triggerBlobDownload } from '../lib/zipUtils';
import { WidgetPreviewRenderer } from './WidgetPreviewRenderer';

interface AssetPreviewModalProps {
  asset: PrismAsset | null;
  collections: UserCollection[];
  isFavorite: boolean;
  isOfflineSaved: boolean;
  onClose: () => void;
  onToggleFavorite: (assetId: string) => void;
  onDownloadOffline: (asset: PrismAsset) => void;
  onApplyToSuite: (asset: PrismAsset, target: 'glyph' | 'fluix') => void;
  onToggleCollectionAsset: (collectionId: string, assetId: string) => void;
  onDeleteImported?: (assetId: string) => void;
}

export const AssetPreviewModal: React.FC<AssetPreviewModalProps> = ({
  asset,
  collections,
  isFavorite,
  isOfflineSaved,
  onClose,
  onToggleFavorite,
  onDownloadOffline,
  onApplyToSuite,
  onToggleCollectionAsset,
  onDeleteImported,
}) => {
  const [iconQuery, setIconQuery] = useState('');
  const [iconSize, setIconSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState(1.5);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [wallpaperFrame, setWallpaperFrame] = useState<'desktop' | 'mobile'>('desktop');
  const [specimenText, setSpecimenText] = useState('Refracted clarity across every surface.');
  const [specimenSize, setSpecimenSize] = useState(36);
  const [specimenWeight, setSpecimenWeight] = useState(600);
  const [showCollectionsMenu, setShowCollectionsMenu] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setIconQuery('');
    setShowCollectionsMenu(false);
    if (asset.fontSpec) {
      ensureFontLoaded(asset.fontSpec.family, asset.fontSpec.cssImportUrl);
      setSpecimenText(asset.fontSpec.sampleHeadline);
      setSpecimenWeight(asset.fontSpec.weights[asset.fontSpec.weights.length - 1] ?? 500);
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [asset, onClose]);

  if (!asset) return null;

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  const filteredIcons =
    asset.icons?.filter((i) =>
      i.name.toLowerCase().includes(iconQuery.trim().toLowerCase())
    ) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${asset.title}`}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-display font-semibold text-zinc-950 dark:text-zinc-50 truncate">
              {asset.title}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{asset.folder}</span>
              <span aria-hidden="true">·</span>
              <span>by {asset.author}</span>
              <span aria-hidden="true">·</span>
              <span>v{asset.version}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{asset.fileSizeLabel}</span>
              {asset.sourceName && (
                <>
                  <span aria-hidden="true">·</span>
                  {asset.sourceUrl ? (
                    <a
                      href={asset.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
                    >
                      {asset.sourceName}
                    </a>
                  ) : (
                    <span>{asset.sourceName}</span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(asset.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-2 rounded-lg border transition-colors ${
                isFavorite
                  ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCollectionsMenu((v) => !v)}
                aria-label="Assign to collection"
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <FolderPlus className="w-4 h-4" />
              </button>
              {showCollectionsMenu && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 shadow-xl z-20">
                  <div className="px-2 py-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Add to Collection
                  </div>
                  {collections.length === 0 ? (
                    <div className="px-2 py-2 text-xs text-zinc-400">No collections yet.</div>
                  ) : (
                    collections.map((col) => {
                      const inCol = col.assetIds.includes(asset.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => onToggleCollectionAsset(col.id, asset.id)}
                          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-left text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        >
                          <span className="truncate">{col.name}</span>
                          {inCol && <Check className="w-3.5 h-3.5 shrink-0 text-zinc-950 dark:text-zinc-100" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {asset.isUserImported && onDeleteImported && (
              <button
                type="button"
                onClick={() => {
                  onDeleteImported(asset.id);
                  onClose();
                }}
                aria-label="Delete imported asset"
                className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Preview Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Icon Pack Inspector */}
          {asset.category === 'icon-packs' && asset.icons && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={iconQuery}
                    onChange={(e) => setIconQuery(e.target.value)}
                    placeholder={`Search ${asset.icons.length} icons...`}
                    className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                  />
                </div>
                <div className="flex items-center gap-6 text-xs text-zinc-600 dark:text-zinc-400">
                  <label className="flex items-center gap-2">
                    <span>Size</span>
                    <input
                      type="range"
                      min={16}
                      max={36}
                      value={iconSize}
                      onChange={(e) => setIconSize(Number(e.target.value))}
                      className="accent-zinc-900 dark:accent-zinc-100"
                    />
                    <span className="font-mono tabular-nums w-8">{iconSize}px</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <span>Stroke</span>
                    <input
                      type="range"
                      min={1}
                      max={2.5}
                      step={0.25}
                      value={strokeWidth}
                      onChange={(e) => setStrokeWidth(Number(e.target.value))}
                      className="accent-zinc-900 dark:accent-zinc-100"
                    />
                    <span className="font-mono tabular-nums w-8">{strokeWidth}</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {filteredIcons.map((icon) => {
                  const fullSvg = buildSvgDocument(icon.svg);
                  const isCopied = copiedKey === `icon:${icon.name}`;
                  return (
                    <div
                      key={icon.name}
                      className="group relative flex flex-col items-center justify-center p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ width: iconSize, height: iconSize }}
                        className="text-zinc-950 dark:text-zinc-100 my-2"
                        dangerouslySetInnerHTML={{ __html: icon.svg }}
                      />
                      <span className="mt-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-full">
                        {icon.name}
                      </span>
                      <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => copyText(fullSvg, `icon:${icon.name}`)}
                          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                          title="Copy SVG markup"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerBlobDownload(
                              new Blob([fullSvg], { type: 'image/svg+xml' }),
                              `${icon.name}.svg`
                            )
                          }
                          className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                          title="Download single SVG"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Wallpaper Preview */}
          {asset.category === 'wallpapers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {asset.dimensions ? `Native Resolution: ${asset.dimensions}` : 'High-Resolution Wallpaper'}
                </div>
                <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setWallpaperFrame('desktop')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      wallpaperFrame === 'desktop'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWallpaperFrame('mobile')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      wallpaperFrame === 'mobile'
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 min-h-[360px]">
                <div
                  className={`relative overflow-hidden border border-zinc-300 dark:border-zinc-700 shadow-lg transition-all ${
                    wallpaperFrame === 'mobile'
                      ? 'w-[220px] aspect-[9/16] rounded-[28px]'
                      : 'w-full max-w-3xl aspect-video rounded-xl'
                  }`}
                >
                  {asset.proceduralGradient ? (
                    <div
                      className="w-full h-full"
                      style={{
                        background: `linear-gradient(${asset.proceduralGradient.angle}deg, ${asset.proceduralGradient.stops.join(', ')})`,
                      }}
                    />
                  ) : (
                    <img
                      src={asset.previewImage}
                      alt={asset.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 via-black/25 to-transparent text-white flex items-end justify-between">
                    <div>
                      <div className="text-lg font-display font-semibold tabular-nums">09:41</div>
                      <div className="text-[11px] opacity-80">Fluix Canvas Preview</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Theme Tokens & Live UI Preview */}
          {asset.category === 'themes' && asset.themeTokens && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className="lg:col-span-7 rounded-xl border p-6 flex flex-col justify-between min-h-[300px]"
                style={{
                  backgroundColor: asset.themeTokens.canvas,
                  borderColor: asset.themeTokens.border,
                  color: asset.themeTokens.textPrimary,
                }}
              >
                <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: asset.themeTokens.border }}>
                  <span className="text-sm font-display font-semibold">Fluix Shell Preview</span>
                  <span className="text-xs font-mono" style={{ color: asset.themeTokens.textMuted }}>
                    {asset.themeTokens.mode} · {asset.themeTokens.radius}
                  </span>
                </div>
                <div className="my-5 grid grid-cols-2 gap-4">
                  <div
                    className="p-4 border"
                    style={{
                      backgroundColor: asset.themeTokens.surface,
                      borderColor: asset.themeTokens.border,
                      borderRadius: asset.themeTokens.radius,
                    }}
                  >
                    <div className="text-sm font-medium">Primary Surface</div>
                    <div className="mt-1 text-xs" style={{ color: asset.themeTokens.textMuted }}>
                      Balanced contrast for workspace panels and cards.
                    </div>
                  </div>
                  <div
                    className="p-4 border"
                    style={{
                      backgroundColor: asset.themeTokens.surfaceElevated,
                      borderColor: asset.themeTokens.border,
                      borderRadius: asset.themeTokens.radius,
                    }}
                  >
                    <div className="text-sm font-medium">Elevated Layer</div>
                    <div className="mt-1 text-xs" style={{ color: asset.themeTokens.textMuted }}>
                      Popovers, command menus, and dock containers.
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: asset.themeTokens.textMuted }}>
                    Typography & Focus Accent
                  </span>
                  <span
                    className="px-4 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: asset.themeTokens.accent,
                      color: asset.themeTokens.accentForeground,
                      borderRadius: asset.themeTokens.radius,
                    }}
                  >
                    Primary Action
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                  Color Tokens (Click to copy)
                </div>
                {(
                  [
                    ['Canvas', asset.themeTokens.canvas],
                    ['Surface', asset.themeTokens.surface],
                    ['Elevated', asset.themeTokens.surfaceElevated],
                    ['Border', asset.themeTokens.border],
                    ['Ink', asset.themeTokens.textPrimary],
                    ['Muted Ink', asset.themeTokens.textMuted],
                    ['Accent', asset.themeTokens.accent],
                  ] as const
                ).map(([label, hex]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => copyText(hex, `token:${label}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                      <span
                        className="w-4 h-4 rounded border border-zinc-300 dark:border-zinc-700"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{label}</span>
                    </span>
                    <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <span>{hex}</span>
                      {copiedKey === `token:${label}` ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Widget Preview */}
          {asset.category === 'widgets' && asset.widgetSpec && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 p-8 flex items-center justify-center min-h-[280px]">
                <div className="w-full max-w-sm aspect-[4/3] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-lg">
                  <WidgetPreviewRenderer
                    spec={asset.widgetSpec}
                    title={asset.title}
                    fallbackImage={asset.previewImage}
                  />
                </div>
              </div>
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Widget Manifest Properties
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Grid Footprint</span>
                    <span className="font-mono text-zinc-950 dark:text-zinc-100">{asset.widgetSpec.sizeLabel}</span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Module Kind</span>
                    <span className="font-mono capitalize text-zinc-950 dark:text-zinc-100">{asset.widgetSpec.kind}</span>
                  </div>
                  {Object.entries(asset.widgetSpec.previewValues).map(([k, v]) => (
                    <div key={k} className="flex justify-between px-3.5 py-2.5 gap-4">
                      <span className="text-zinc-500 dark:text-zinc-400 capitalize">{k}</span>
                      <span className="font-mono text-zinc-950 dark:text-zinc-100 truncate">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Font Specimen Interactive Tester */}
          {asset.category === 'fonts' && asset.fontSpec && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  {asset.fontSpec.weights.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSpecimenWeight(w)}
                      className={`px-3 py-1 rounded-md text-xs font-mono tabular-nums transition-colors ${
                        specimenWeight === w
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Scale</span>
                  <input
                    type="range"
                    min={18}
                    max={64}
                    value={specimenSize}
                    onChange={(e) => setSpecimenSize(Number(e.target.value))}
                    className="accent-zinc-900 dark:accent-zinc-100"
                  />
                  <span className="font-mono tabular-nums w-10">{specimenSize}px</span>
                </label>
              </div>

              <div className="p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-4">
                <input
                  type="text"
                  value={specimenText}
                  onChange={(e) => setSpecimenText(e.target.value)}
                  style={{
                    fontFamily: `'${asset.fontSpec.family}', sans-serif`,
                    fontSize: `${specimenSize}px`,
                    fontWeight: specimenWeight,
                  }}
                  className="w-full bg-transparent text-zinc-950 dark:text-zinc-50 leading-tight tracking-tight focus:outline-none"
                  aria-label="Editable font specimen preview"
                />
                <p
                  style={{ fontFamily: `'${asset.fontSpec.family}', sans-serif` }}
                  className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl"
                >
                  {asset.fontSpec.sampleParagraph}
                </p>
                <div
                  style={{ fontFamily: `'${asset.fontSpec.family}', sans-serif` }}
                  className="pt-4 border-t border-zinc-200 dark:border-zinc-800 text-lg tracking-widest text-zinc-500 dark:text-zinc-400 break-all"
                >
                  ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
                </div>
              </div>
            </div>
          )}

          {/* Fallback Full Image Preview for Browser-Imported Assets in any category */}
          {asset.category !== 'wallpapers' &&
            asset.previewImage &&
            !asset.icons?.length &&
            !asset.themeTokens &&
            !asset.widgetSpec &&
            !asset.fontSpec && (
              <div className="flex items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 min-h-[300px]">
                <img
                  src={asset.previewImage}
                  alt={asset.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[420px] w-auto rounded-xl object-contain border border-zinc-200 dark:border-zinc-800 shadow-lg"
                />
              </div>
            )}

          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {asset.subtitle}
          </p>
        </div>

        {/* Footer Action Bar */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDownloadOffline(asset)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            {isOfflineSaved ? (
              <>
                <HardDriveDownload className="w-4 h-4" />
                <span>Download Bundle (Saved Locally)</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download & Save Locally</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            {(asset.suiteTarget === 'glyph' || asset.suiteTarget === 'both') && (
              <button
                type="button"
                onClick={() => onApplyToSuite(asset, 'glyph')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Apply in Glyph</span>
              </button>
            )}
            {(asset.suiteTarget === 'fluix' || asset.suiteTarget === 'both') && (
              <button
                type="button"
                onClick={() => onApplyToSuite(asset, 'fluix')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Apply in Fluix</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
