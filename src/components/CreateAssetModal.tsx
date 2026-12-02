import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  LayoutGrid,
  Palette,
  Plus,
  RotateCcw,
  Shapes,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { AssetCategory, PrismAsset, ThemeTokens } from '../types';
import { fileToImageDataUrl, formatBytes } from '../lib/zipUtils';

type TargetType = 'wallpapers' | 'themes' | 'icon-packs' | 'widgets';
type AspectPreset = '16:9' | '4:3' | '1:1' | '9:16' | '2:1' | '4:1';
type OrientationMode = 'landscape' | 'portrait';

interface SelectedImageItem {
  id: string;
  name: string;
  src: string;
  sizeBytes: number;
}

interface EditorSettings {
  brightness: number;
  contrast: number;
  saturate: number;
  tintColor: string;
  tintOpacity: number;
  filterPreset: string;
  zoom: number;
  panX: number;
  panY: number;
  aspectRatio: AspectPreset;
  orientation: OrientationMode;
  blur: number;
  sharpness: number;
  outputScale: 'standard' | 'high' | 'ultra';
  widgetFootprint: '2x2' | '4x2' | '4x1';
}

const DEFAULT_EDITOR: EditorSettings = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  tintColor: '#000000',
  tintOpacity: 0,
  filterPreset: 'Original',
  zoom: 1,
  panX: 0,
  panY: 0,
  aspectRatio: '16:9',
  orientation: 'landscape',
  blur: 0,
  sharpness: 0,
  outputScale: 'high',
  widgetFootprint: '2x2',
};

const FILTER_PRESETS: {
  name: string;
  brightness: number;
  contrast: number;
  saturate: number;
  tintColor: string;
  tintOpacity: number;
}[] = [
  { name: 'Original', brightness: 100, contrast: 100, saturate: 100, tintColor: '#000000', tintOpacity: 0 },
  { name: 'Noir B&W', brightness: 104, contrast: 122, saturate: 0, tintColor: '#000000', tintOpacity: 0.08 },
  { name: 'Silver Film', brightness: 102, contrast: 112, saturate: 25, tintColor: '#64748b', tintOpacity: 0.12 },
  { name: 'Warm Amber', brightness: 102, contrast: 106, saturate: 115, tintColor: '#d97706', tintOpacity: 0.16 },
  { name: 'Cool Cobalt', brightness: 98, contrast: 110, saturate: 108, tintColor: '#2563eb', tintOpacity: 0.16 },
  { name: 'Matte Fade', brightness: 108, contrast: 88, saturate: 85, tintColor: '#18181b', tintOpacity: 0.14 },
];

const TINT_SWATCHES = ['#000000', '#2563eb', '#d97706', '#dc2626', '#059669', '#7c3aed'];

interface CreateAssetModalProps {
  open: boolean;
  defaultCategory?: AssetCategory;
  galleryImages: PrismAsset[];
  onClose: () => void;
  onCreateAssets: (assets: PrismAsset[]) => Promise<void>;
}

function getNumericAspect(ratio: AspectPreset, orientation: OrientationMode): number {
  const [w, h] = ratio.split(':').map(Number);
  const raw = w / h;
  if (orientation === 'portrait' && raw > 1) return 1 / raw;
  if (orientation === 'landscape' && raw < 1) return 1 / raw;
  return raw;
}

function getOutputDimensions(
  ratio: AspectPreset,
  orientation: OrientationMode,
  scale: EditorSettings['outputScale'],
  target: TargetType
): { width: number; height: number } {
  if (target === 'icon-packs') {
    const dim = scale === 'ultra' ? 1024 : scale === 'high' ? 512 : 256;
    return { width: dim, height: dim };
  }
  const base = scale === 'ultra' ? 1920 : scale === 'high' ? 1280 : 900;
  const aspect = getNumericAspect(ratio, orientation);
  if (aspect >= 1) {
    return { width: base, height: Math.max(120, Math.round(base / aspect)) };
  }
  return { width: Math.max(120, Math.round(base * aspect)), height: base };
}

function applyConvolutionSharpen(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  if (amount <= 0) return;
  const weight = (amount / 100) * 0.85;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[idx] = src[idx];
        out[idx + 1] = src[idx + 1];
        out[idx + 2] = src[idx + 2];
        out[idx + 3] = src[idx + 3];
        continue;
      }
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        const lap =
          src[idx + c] * (1 + 4 * weight) -
          weight * (src[up + c] + src[down + c] + src[left + c] + src[right + c]);
        out[idx + c] = Math.min(255, Math.max(0, lap));
      }
      out[idx + 3] = src[idx + 3];
    }
  }
  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

async function renderEditedImage(
  src: string,
  settings: EditorSettings,
  target: TargetType
): Promise<{ dataUrl: string; width: number; height: number; extractedTokens?: ThemeTokens }> {
  const img = await loadImageElement(src);
  const { width, height } = getOutputDimensions(
    settings.aspectRatio,
    settings.orientation,
    settings.outputScale,
    target
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturate}%) blur(${settings.blur}px)`;

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const outAspect = width / height;
  let drawW = width;
  let drawH = height;

  if (imgAspect > outAspect) {
    drawH = height * settings.zoom;
    drawW = drawH * imgAspect;
  } else {
    drawW = width * settings.zoom;
    drawH = drawW / imgAspect;
  }

  const maxOffsetX = Math.max(0, (drawW - width) / 2);
  const maxOffsetY = Math.max(0, (drawH - height) / 2);
  const offsetX = (width - drawW) / 2 + (settings.panX / 100) * maxOffsetX;
  const offsetY = (height - drawH) / 2 + (settings.panY / 100) * maxOffsetY;

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.filter = 'none';

  if (settings.tintOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = settings.tintOpacity;
    ctx.fillStyle = settings.tintColor;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (settings.sharpness > 0) {
    applyConvolutionSharpen(ctx, width, height, settings.sharpness);
  }

  let extractedTokens: ThemeTokens | undefined;
  if (target === 'themes') {
    const sample = ctx.getImageData(Math.floor(width / 2), Math.floor(height / 2), 1, 1).data;
    const lum = (0.299 * sample[0] + 0.587 * sample[1] + 0.114 * sample[2]) / 255;
    const isDark = lum < 0.52;
    const hex = `#${[sample[0], sample[1], sample[2]]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')}`;
    extractedTokens = {
      mode: isDark ? 'dark' : 'light',
      canvas: isDark ? '#09090B' : '#FAFAFA',
      surface: isDark ? '#141417' : '#FFFFFF',
      surfaceElevated: isDark ? '#1E1E24' : '#F4F4F5',
      border: isDark ? '#27272A' : '#E4E4E7',
      textPrimary: isDark ? '#F4F4F5' : '#111113',
      textMuted: isDark ? '#A1A1AA' : '#71717A',
      accent: settings.tintOpacity > 0.05 ? settings.tintColor : hex,
      accentForeground: '#FFFFFF',
      radius: '12px',
    };
  }

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    width,
    height,
    extractedTokens,
  };
}

export const CreateAssetModal: React.FC<CreateAssetModalProps> = ({
  open,
  defaultCategory = 'wallpapers',
  galleryImages,
  onClose,
  onCreateAssets,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImages, setSelectedImages] = useState<SelectedImageItem[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [targetType, setTargetType] = useState<TargetType>('wallpapers');
  const [customTitle, setCustomTitle] = useState('');
  const [settings, setSettings] = useState<EditorSettings>(DEFAULT_EDITOR);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const mapped: TargetType =
      defaultCategory === 'themes'
        ? 'themes'
        : defaultCategory === 'widgets'
          ? 'widgets'
          : defaultCategory === 'icon-packs'
            ? 'icon-packs'
            : 'wallpapers';
    setTargetType(mapped);
    setSelectedImages([]);
    setActiveImageIndex(0);
    setCustomTitle('');
    setSettings({
      ...DEFAULT_EDITOR,
      aspectRatio: mapped === 'icon-packs' ? '1:1' : mapped === 'widgets' ? '1:1' : '16:9',
    });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, defaultCategory, onClose]);

  if (!open) return null;

  const activeImage = selectedImages[activeImageIndex] ?? null;

  const handlePickFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: SelectedImageItem[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const src = await fileToImageDataUrl(file);
      added.push({
        id: `pick-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
        src,
        sizeBytes: file.size,
      });
    }
    if (added.length > 0) {
      setSelectedImages((prev) => [...prev, ...added]);
    }
  };

  const toggleGalleryPick = (asset: PrismAsset) => {
    if (!asset.previewImage) return;
    setSelectedImages((prev) => {
      const exists = prev.some((i) => i.id === asset.id);
      if (exists) {
        const filtered = prev.filter((i) => i.id !== asset.id);
        setActiveImageIndex(0);
        return filtered;
      }
      return [
        ...prev,
        {
          id: asset.id,
          name: `${asset.title} Remix`,
          src: asset.previewImage!,
          sizeBytes: asset.fileSizeBytes,
        },
      ];
    });
  };

  const handleSelectTarget = (next: TargetType) => {
    setTargetType(next);
    setSettings((prev) => {
      if (next === 'icon-packs') {
        return { ...prev, aspectRatio: '1:1', orientation: 'landscape' };
      }
      if (next === 'widgets') {
        const widgetRatio: AspectPreset =
          prev.widgetFootprint === '2x2'
            ? '1:1'
            : prev.widgetFootprint === '4x2'
              ? '2:1'
              : '4:1';
        return { ...prev, aspectRatio: widgetRatio, orientation: 'landscape' };
      }
      return prev;
    });
  };

  const handleSave = async () => {
    if (selectedImages.length === 0) return;
    setSaving(true);

    try {
      const now = new Date().toISOString().slice(0, 10);
      const created: PrismAsset[] = [];

      for (let i = 0; i < selectedImages.length; i++) {
        const item = selectedImages[i];
        const rendered = await renderEditedImage(item.src, settings, targetType);
        const titleBase =
          selectedImages.length === 1 && customTitle.trim()
            ? customTitle.trim()
            : customTitle.trim()
              ? `${customTitle.trim()} ${i + 1}`
              : item.name;

        const approxBytes = Math.round((rendered.dataUrl.length * 3) / 4);
        const dims = `${rendered.width} × ${rendered.height}`;

        const baseAsset: PrismAsset = {
          id: `created-${Date.now()}-${i}`,
          title: titleBase,
          subtitle: `Custom ${targetType === 'icon-packs' ? 'icon' : targetType.slice(0, -1)} crafted in Prism Studio (${dims}).`,
          category: targetType,
          folder:
            targetType === 'icon-packs'
              ? 'IconPacks/Created'
              : targetType === 'themes'
                ? 'Themes/Created'
                : targetType === 'widgets'
                  ? `Widgets/${settings.widgetFootprint}`
                  : 'Wallpapers/Created',
          author: 'You',
          version: '1.0',
          fileSizeLabel: formatBytes(approxBytes),
          fileSizeBytes: approxBytes,
          format:
            targetType === 'widgets'
              ? `FLUIX · ${settings.widgetFootprint.replace('x', '×')}`
              : targetType === 'icon-packs'
                ? 'PNG · ICON'
                : targetType === 'themes'
                  ? 'THEME · IMG'
                  : 'JPG · CUSTOM',
          dimensions: dims,
          createdAt: now,
          suiteTarget: targetType === 'icon-packs' ? 'glyph' : 'fluix',
          previewImage: rendered.dataUrl,
          isUserImported: true,
        };

        if (targetType === 'themes' && rendered.extractedTokens) {
          baseAsset.themeTokens = rendered.extractedTokens;
        }

        if (targetType === 'widgets') {
          baseAsset.widgetSpec = {
            kind: 'custom-image',
            footprint: settings.widgetFootprint,
            sizeLabel: settings.widgetFootprint.replace('x', '×'),
            imageUrl: rendered.dataUrl,
            previewValues: {
              title: titleBase,
            },
          };
        }

        created.push(baseAsset);
      }

      await onCreateAssets(created);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const previewNumericAspect = getNumericAspect(settings.aspectRatio, settings.orientation);
  const previewCssFilter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturate}%) blur(${settings.blur * 0.4}px)`;

  const TARGET_OPTIONS: {
    id: TargetType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'wallpapers', label: 'Wallpaper', icon: ImageIcon },
    { id: 'themes', label: 'Theme', icon: Palette },
    { id: 'icon-packs', label: 'Icon', icon: Shapes },
    { id: 'widgets', label: 'Widget', icon: LayoutGrid },
  ];

  const ASPECT_OPTIONS: AspectPreset[] = ['16:9', '4:3', '1:1', '9:16', '2:1', '4:1'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Create custom asset"
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
            <h2 className="text-sm sm:text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
              Create Asset
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Create studio"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Step 1: Select one or more images from device gallery or Prism gallery */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                1. Select one or more images from your gallery
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose from Device Gallery</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handlePickFiles(e.target.files)}
              />
            </div>

            {/* Quick pick from existing gallery images + uploaded selection strip */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {selectedImages.map((item, idx) => (
                <div
                  key={item.id}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 cursor-pointer shrink-0 ${
                    idx === activeImageIndex
                      ? 'border-[var(--accent)]'
                      : 'border-zinc-200 dark:border-zinc-800 opacity-80'
                  }`}
                >
                  <img src={item.src} alt={item.name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImages((prev) => prev.filter((x) => x.id !== item.id));
                      setActiveImageIndex(0);
                    }}
                    aria-label="Remove image"
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center text-[10px]"
                  >
                    ×
                  </button>
                </div>
              ))}

              {galleryImages
                .filter((a) => Boolean(a.previewImage))
                .slice(0, 6)
                .map((asset) => {
                  const picked = selectedImages.some((s) => s.id === asset.id);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => toggleGalleryPick(asset)}
                      title={`Select ${asset.title}`}
                      className={`relative w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-opacity ${
                        picked
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]'
                          : 'border-zinc-200 dark:border-zinc-800 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={asset.previewImage}
                        alt={asset.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center">
                        {picked ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Step 2: Choose what to turn them into */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mr-1">
                2. Turn into:
              </span>
              {TARGET_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = targetType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectTarget(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {targetType === 'widgets' && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-zinc-500">Widget Size:</span>
                {(['2x2', '4x2', '4x1'] as const).map((fp) => (
                  <button
                    key={fp}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        widgetFootprint: fp,
                        aspectRatio: fp === '2x2' ? '1:1' : fp === '4x2' ? '2:1' : '4:1',
                        orientation: 'landscape',
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-mono ${
                      settings.widgetFootprint === fp
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {fp.replace('x', '×')}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Live Canvas Preview + Adjustment Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            {/* Live Preview */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 p-4 min-h-[260px] flex items-center justify-center overflow-hidden">
                {!activeImage ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <Upload className="w-7 h-7" />
                    <span>Select one or more images above to start editing</span>
                  </button>
                ) : (
                  <div
                    className="relative overflow-hidden rounded-xl border border-zinc-300 dark:border-zinc-700 shadow-md max-h-[280px] max-w-full"
                    style={{
                      aspectRatio: `${previewNumericAspect}`,
                      width: previewNumericAspect >= 1 ? '100%' : 'auto',
                      height: previewNumericAspect < 1 ? '260px' : 'auto',
                    }}
                  >
                    <img
                      src={activeImage.src}
                      alt={activeImage.name}
                      style={{
                        filter: previewCssFilter,
                        transform: `scale(${settings.zoom}) translate(${settings.panX * 0.25}%, ${settings.panY * 0.25}%)`,
                      }}
                      className="w-full h-full object-cover object-center transition-transform duration-150"
                    />
                    {settings.tintOpacity > 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: settings.tintColor,
                          opacity: settings.tintOpacity,
                        }}
                      />
                    )}
                    {settings.sharpness > 0 && (
                      <div
                        className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-mono text-white"
                      >
                        Sharpness +{settings.sharpness}%
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Title (optional)
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={activeImage?.name || 'Custom Asset Title'}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Editing Controls */}
            <div className="lg:col-span-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  3. Adjust Colors, Crop, Aspect Ratio, Blur/Sharpness &amp; Orientation
                </span>
                <button
                  type="button"
                  onClick={() => setSettings(DEFAULT_EDITOR)}
                  className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Color Filter Presets */}
              <div className="flex flex-wrap gap-1.5">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        filterPreset: preset.name,
                        brightness: preset.brightness,
                        contrast: preset.contrast,
                        saturate: preset.saturate,
                        tintColor: preset.tintColor,
                        tintOpacity: preset.tintOpacity,
                      }))
                    }
                    className={`px-2.5 py-1 rounded-md border transition-colors ${
                      settings.filterPreset === preset.name
                        ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              {/* Color Sliders */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Brightness</span>
                    <span className="font-mono tabular-nums">{settings.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={settings.brightness}
                    onChange={(e) => setSettings((p) => ({ ...p, brightness: Number(e.target.value), filterPreset: 'Custom' }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Contrast</span>
                    <span className="font-mono tabular-nums">{settings.contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={settings.contrast}
                    onChange={(e) => setSettings((p) => ({ ...p, contrast: Number(e.target.value), filterPreset: 'Custom' }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Saturation</span>
                    <span className="font-mono tabular-nums">{settings.saturate}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    value={settings.saturate}
                    onChange={(e) => setSettings((p) => ({ ...p, saturate: Number(e.target.value), filterPreset: 'Custom' }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <div className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Tint</span>
                    <span className="font-mono tabular-nums">{Math.round(settings.tintOpacity * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {TINT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setSettings((p) => ({
                            ...p,
                            tintColor: hex,
                            tintOpacity: p.tintOpacity === 0 ? 0.18 : p.tintOpacity,
                            filterPreset: 'Custom',
                          }))
                        }
                        className={`w-4 h-4 rounded-full border ${
                          settings.tintColor === hex && settings.tintOpacity > 0
                            ? 'ring-2 ring-offset-1 ring-zinc-900 dark:ring-zinc-100'
                            : 'border-zinc-300 dark:border-zinc-700'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Select tint ${hex}`}
                      />
                    ))}
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={Math.round(settings.tintOpacity * 100)}
                      onChange={(e) => setSettings((p) => ({ ...p, tintOpacity: Number(e.target.value) / 100, filterPreset: 'Custom' }))}
                      className="flex-1 accent-zinc-900 dark:accent-zinc-100"
                    />
                  </div>
                </div>
              </div>

              {/* Size & Crop */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-900">
                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Crop Zoom</span>
                    <span className="font-mono tabular-nums">{settings.zoom.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.1}
                    value={settings.zoom}
                    onChange={(e) => setSettings((p) => ({ ...p, zoom: Number(e.target.value) }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Crop X</span>
                    <span className="font-mono tabular-nums">{settings.panX}</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={settings.panX}
                    onChange={(e) => setSettings((p) => ({ ...p, panX: Number(e.target.value) }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Crop Y</span>
                    <span className="font-mono tabular-nums">{settings.panY}</span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={settings.panY}
                    onChange={(e) => setSettings((p) => ({ ...p, panY: Number(e.target.value) }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>
              </div>

              {/* Blur & Sharpness */}
              <div className="grid grid-cols-2 gap-4">
                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Blur</span>
                    <span className="font-mono tabular-nums">{settings.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={settings.blur}
                    onChange={(e) => setSettings((p) => ({ ...p, blur: Number(e.target.value) }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-zinc-500">
                    <span>Sharpness</span>
                    <span className="font-mono tabular-nums">{settings.sharpness}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.sharpness}
                    onChange={(e) => setSettings((p) => ({ ...p, sharpness: Number(e.target.value) }))}
                    className="w-full accent-zinc-900 dark:accent-zinc-100"
                  />
                </label>
              </div>

              {/* Aspect Ratio, Size & Orientation */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-900">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-zinc-500 mr-1">Ratio:</span>
                  {ASPECT_OPTIONS.map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setSettings((p) => ({ ...p, aspectRatio: ratio }))}
                      className={`px-2 py-1 rounded font-mono ${
                        settings.aspectRatio === ratio
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-500">Size:</span>
                  <select
                    value={settings.outputScale}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        outputScale: e.target.value as EditorSettings['outputScale'],
                      }))
                    }
                    className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
                  >
                    <option value="standard">Standard</option>
                    <option value="high">High (2K)</option>
                    <option value="ultra">Ultra (4K)</option>
                  </select>

                  {(['landscape', 'portrait'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setSettings((p) => ({ ...p, orientation: ori }))}
                      className={`px-2.5 py-1 rounded capitalize ${
                        settings.orientation === ori
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
            {selectedImages.length} {selectedImages.length === 1 ? 'image' : 'images'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedImages.length === 0 || saving}
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              {saving
                ? 'Saving...'
                : `Save to ${targetType === 'icon-packs' ? 'Icons' : targetType.charAt(0).toUpperCase() + targetType.slice(1)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
