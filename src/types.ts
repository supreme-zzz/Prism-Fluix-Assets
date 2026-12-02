export type AssetCategory = 'icon-packs' | 'wallpapers' | 'themes' | 'widgets' | 'fonts';

export type SuiteTarget = 'glyph' | 'fluix' | 'both';

export type AccentColorId = 'monochrome' | 'cobalt' | 'amber' | 'crimson' | 'emerald';

export type AnimationSpeed = 'smooth' | 'snappy' | 'off';

export type SurfaceTone = 'neutral' | 'slate' | 'contrast';

export type AppView =
  | 'discover'
  | 'wallpapers'
  | 'themes'
  | 'widgets'
  | 'fonts'
  | 'icons'
  | 'settings'
  | 'collections'
  | 'suite'
  | 'releases';

export type FolderPath =
  | 'All'
  | 'IconPacks'
  | 'Wallpapers'
  | 'Themes'
  | 'Widgets'
  | 'Fonts'
  | 'Imports'
  | string;

export interface WidgetSpec {
  kind:
    | 'prism-clock'
    | 'obsidian-dial'
    | 'dune-date'
    | 'studio-pulse'
    | 'monolith-strip'
    | 'paper-solar'
    | 'custom-image';
  footprint: '2x2' | '4x2' | '4x1';
  sizeLabel: string;
  imageUrl?: string;
  previewValues: Record<string, string>;
}

export interface ColorAdjustments {
  brightness: number; // 50..150 (default 100)
  contrast: number;   // 50..150 (default 100)
  saturate: number;   // 0..200 (default 100)
  hueRotate: number;  // 0..360 (default 0)
  tintColor: string;  // hex or 'transparent'
  tintOpacity: number; // 0..0.6
  preset: string;
}

export interface VectorIconEntry {
  name: string;
  svg: string; // Inner SVG markup inside 24x24 viewBox
}

export interface ThemeTokens {
  mode: 'light' | 'dark';
  canvas: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentForeground: string;
  radius: string;
}

export interface FontSpecimenSpec {
  family: string;
  cssImportUrl?: string;
  weights: number[];
  classification: string;
  sampleHeadline: string;
  sampleParagraph: string;
}

export type RootedSourceId =
  | 'wallhaven'
  | 'iconify'
  | 'github-themes'
  | 'reddit'
  | 'google-fonts';

export interface PrismAsset {
  id: string;
  title: string;
  subtitle: string;
  category: AssetCategory;
  folder: string; // e.g., 'IconPacks/Minimal' or 'Wallpapers/Monochrome'
  author: string;
  version: string;
  fileSizeLabel: string;
  fileSizeBytes: number;
  format: string; // e.g. 'SVG · ZIP', 'JPG · 4K', 'JSON · CSS', 'WOFF2 · TTF'
  dimensions?: string; // e.g. '3840 × 2160'
  createdAt: string; // ISO date
  suiteTarget: SuiteTarget;
  featured?: boolean;
  previewImage?: string; // URL or dataURL
  aspectRatio?: '16:9' | '4:3' | '9:16' | '1:1';
  icons?: VectorIconEntry[]; // For icon packs
  themeTokens?: ThemeTokens; // For themes
  widgetSpec?: WidgetSpec; // For widgets
  fontSpec?: FontSpecimenSpec; // For fonts
  proceduralGradient?: {
    stops: string[];
    angle: number;
    gridOverlay?: boolean;
  };
  isUserImported?: boolean;
  sourceArchiveName?: string;
  sourceName?: string;
  sourceUrl?: string;
}

export interface UserCollection {
  id: string;
  name: string;
  description: string;
  folderName: string;
  assetIds: string[];
  createdAt: string;
}

export interface SuiteHandoffRecord {
  id: string;
  target: 'glyph' | 'fluix';
  assetId: string;
  assetTitle: string;
  category: AssetCategory;
  appliedAt: string;
  payloadSummary: string;
}

export interface SuiteState {
  glyph: {
    activeIconPackId: string | null;
    activeFontId: string | null;
    lastUpdated: string | null;
  };
  fluix: {
    activeWallpaperId: string | null;
    activeThemeId: string | null;
    lastUpdated: string | null;
  };
  history: SuiteHandoffRecord[];
}

export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  channel: 'stable' | 'beta';
  highlights: string[];
  downloadUrl?: string;
  isCurrent?: boolean;
}
