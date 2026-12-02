import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Download, HardDriveDownload, Heart } from 'lucide-react';
import { ColorAdjustments, PrismAsset } from '../types';
import { ensureFontLoaded } from '../lib/fontLoader';
import { WidgetPreviewRenderer } from './WidgetPreviewRenderer';

interface AssetCardProps {
  asset: PrismAsset;
  viewMode: 'grid' | 'list';
  colorAdjustments?: ColorAdjustments;
  isFavorite: boolean;
  isOfflineSaved: boolean;
  isActiveInGlyph: boolean;
  isActiveInFluix: boolean;
  onPreview: (asset: PrismAsset) => void;
  onToggleFavorite: (assetId: string) => void;
  onDownloadOffline: (asset: PrismAsset) => void;
  onApplyToSuite: (asset: PrismAsset, target: 'glyph' | 'fluix') => void;
}

const CATEGORY_LABEL: Record<PrismAsset['category'], string> = {
  'icon-packs': 'Icon Pack',
  wallpapers: 'Wallpaper',
  themes: 'Theme',
  widgets: 'Widget',
  fonts: 'Font',
};

export const AssetCard: React.FC<AssetCardProps> = ({
  asset,
  colorAdjustments,
  isFavorite,
  isOfflineSaved,
  isActiveInGlyph,
  isActiveInFluix,
  onPreview,
  onToggleFavorite,
  onDownloadOffline,
  onApplyToSuite,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (asset.category === 'fonts' && asset.fontSpec) {
      ensureFontLoaded(asset.fontSpec.family, asset.fontSpec.cssImportUrl);
    }
  }, [asset.category, asset.fontSpec]);

  const primarySuiteTarget: 'glyph' | 'fluix' =
    asset.suiteTarget === 'glyph' ? 'glyph' : 'fluix';

  const suiteLabel = primarySuiteTarget === 'glyph' ? 'Glyph' : 'Fluix';
  const isApplied = primarySuiteTarget === 'glyph' ? isActiveInGlyph : isActiveInFluix;

  const filterString =
    colorAdjustments && asset.category !== 'fonts'
      ? `brightness(${colorAdjustments.brightness}%) contrast(${colorAdjustments.contrast}%) saturate(${colorAdjustments.saturate}%) hue-rotate(${colorAdjustments.hueRotate}deg)`
      : undefined;

  const renderVisual = () => {
    if (asset.category === 'icon-packs' && asset.icons?.length) {
      const sampleIcons = asset.icons.slice(0, 8);
      return (
        <div className="w-full h-full flex items-center justify-center bg-zinc-50 dark:bg-zinc-900/90 p-3.5">
          <div className="grid grid-cols-4 gap-2 w-full max-w-[180px]">
            {sampleIcons.map((icon) => (
              <div
                key={icon.name}
                className="aspect-square rounded-md bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center text-zinc-900 dark:text-zinc-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  dangerouslySetInnerHTML={{ __html: icon.svg }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (asset.category === 'widgets' && asset.widgetSpec) {
      return (
        <WidgetPreviewRenderer
          spec={asset.widgetSpec}
          title={asset.title}
          fallbackImage={asset.previewImage}
        />
      );
    }

    if (asset.category === 'fonts' && asset.fontSpec) {
      return (
        <div className="w-full h-full flex flex-col justify-between bg-zinc-50 dark:bg-zinc-900/90 p-4">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
            <span className="truncate">{asset.fontSpec.classification}</span>
            <span className="shrink-0">{asset.fontSpec.weights.length}w</span>
          </div>
          <div
            style={{ fontFamily: `'${asset.fontSpec.family}', sans-serif` }}
            className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 leading-none"
          >
            Aa Bb
          </div>
          <div
            style={{ fontFamily: `'${asset.fontSpec.family}', sans-serif` }}
            className="text-xs text-zinc-600 dark:text-zinc-400 truncate"
          >
            {asset.fontSpec.sampleHeadline}
          </div>
        </div>
      );
    }

    if (asset.category === 'themes' && asset.themeTokens && (!asset.previewImage || imgError)) {
      const t = asset.themeTokens;
      return (
        <div
          style={{ backgroundColor: t.canvas, color: t.textPrimary }}
          className="w-full h-full flex flex-col justify-between p-3.5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full border"
                style={{ backgroundColor: t.surface, borderColor: t.border }}
              />
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: t.accent }}
              />
            </div>
            <span className="text-[10px] font-mono opacity-60">{t.mode}</span>
          </div>
          <div
            style={{
              backgroundColor: t.surface,
              borderColor: t.border,
              borderRadius: t.radius,
            }}
            className="border p-2.5 space-y-1.5"
          >
            <div className="h-1.5 w-1/2 rounded-full opacity-80" style={{ backgroundColor: t.textPrimary }} />
            <div className="h-1 w-3/4 rounded-full opacity-40" style={{ backgroundColor: t.textMuted }} />
            <div className="pt-0.5 flex justify-end">
              <span className="inline-block h-3 w-9 rounded" style={{ backgroundColor: t.accent }} />
            </div>
          </div>
        </div>
      );
    }

    if (asset.proceduralGradient) {
      const stops = asset.proceduralGradient.stops.join(', ');
      return (
        <div
          className="w-full h-full relative"
          style={{
            background: `linear-gradient(${asset.proceduralGradient.angle}deg, ${stops})`,
          }}
        >
          {asset.proceduralGradient.gridOverlay && (
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
              }}
            />
          )}
        </div>
      );
    }

    if (asset.previewImage && !imgError) {
      return (
        <img
          src={asset.previewImage}
          alt={asset.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      );
    }

    return (
      <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 text-zinc-400 text-xs font-medium">
        {asset.title}
      </div>
    );
  };

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden transition-colors hover:border-zinc-400 dark:hover:border-zinc-600 min-w-0">
      {/* Compact Media / Preview Viewport */}
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200/70 dark:border-zinc-800/80">
        <button
          type="button"
          onClick={() => onPreview(asset)}
          className="w-full h-full block text-left relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
          aria-label={`Preview ${asset.title}`}
        >
          <div className="w-full h-full" style={{ filter: filterString }}>
            {renderVisual()}
          </div>
          {colorAdjustments &&
            asset.category !== 'fonts' &&
            colorAdjustments.tintOpacity > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundColor: colorAdjustments.tintColor,
                  opacity: colorAdjustments.tintOpacity,
                }}
              />
            )}
        </button>

        {/* Top-right favorite action */}
        <button
          type="button"
          onClick={() => onToggleFavorite(asset.id)}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
            isFavorite
              ? 'bg-zinc-950/85 text-white dark:bg-white/90 dark:text-zinc-950 opacity-100'
              : 'bg-white/80 dark:bg-zinc-950/75 text-zinc-700 dark:text-zinc-300 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <Heart className={`w-3 h-3 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Compact Content & Action Row */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onPreview(asset)}
            className="text-sm font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 hover:underline text-left truncate block w-full"
          >
            {asset.title}
          </button>

          <div className="mt-1 flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            <span>{CATEGORY_LABEL[asset.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{asset.format}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums shrink-0">{asset.fileSizeLabel}</span>
            {asset.sourceName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{asset.sourceName}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-900">
          <button
            type="button"
            onClick={() => onApplyToSuite(asset, primarySuiteTarget)}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              isApplied
                ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90'
            }`}
          >
            {isApplied ? <Check className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
            <span>{isApplied ? `In ${suiteLabel}` : `Apply · ${suiteLabel}`}</span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadOffline(asset)}
            title={isOfflineSaved ? 'Download bundle (saved offline)' : 'Download & save offline'}
            aria-label={isOfflineSaved ? 'Download bundle' : 'Download & save offline'}
            className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors shrink-0"
          >
            {isOfflineSaved ? (
              <HardDriveDownload className="w-3.5 h-3.5 text-zinc-950 dark:text-zinc-100" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
