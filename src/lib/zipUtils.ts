import JSZip from 'jszip';
import { AssetCategory, PrismAsset, ThemeTokens, VectorIconEntry } from '../types';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildSvgDocument(innerSvg: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${innerSvg}</svg>`;
}

export function generateProceduralWallpaperSvg(asset: PrismAsset): string {
  const stops = asset.proceduralGradient?.stops ?? ['#09090B', '#27272A', '#18181B'];
  const angle = asset.proceduralGradient?.angle ?? 135;
  const grid = asset.proceduralGradient?.gridOverlay ?? false;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="3840" height="2160" viewBox="0 0 3840 2160">
  <defs>
    <linearGradient id="bg" gradientTransform="rotate(${angle})">
      ${stops.map((c, idx) => `<stop offset="${Math.round((idx / Math.max(1, stops.length - 1)) * 100)}%" stop-color="${c}" />`).join('\n      ')}
    </linearGradient>
    ${
      grid
        ? `<pattern id="grid" width="96" height="96" patternUnits="userSpaceOnUse">
      <path d="M 96 0 L 0 0 0 96" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="2"/>
    </pattern>`
        : ''
    }
  </defs>
  <rect width="3840" height="2160" fill="url(#bg)"/>
  ${grid ? '<rect width="3840" height="2160" fill="url(#grid)"/>' : ''}
</svg>`;
}

export function buildThemeCss(title: string, tokens: ThemeTokens): string {
  return `/* Fluix Theme: ${title} */\n:root {\n  --fluix-mode: ${tokens.mode};\n  --fluix-canvas: ${tokens.canvas};\n  --fluix-surface: ${tokens.surface};\n  --fluix-surface-elevated: ${tokens.surfaceElevated};\n  --fluix-border: ${tokens.border};\n  --fluix-text-primary: ${tokens.textPrimary};\n  --fluix-text-muted: ${tokens.textMuted};\n  --fluix-accent: ${tokens.accent};\n  --fluix-accent-fg: ${tokens.accentForeground};\n  --fluix-radius: ${tokens.radius};\n}\n`;
}

export async function downloadAssetBundle(asset: PrismAsset): Promise<void> {
  const slug = asset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  if (asset.category === 'icon-packs' && asset.icons?.length) {
    const zip = new JSZip();
    const iconsFolder = zip.folder('svg');
    asset.icons.forEach((icon) => {
      iconsFolder?.file(`${icon.name}.svg`, buildSvgDocument(icon.svg));
    });
    zip.file(
      'glyph-manifest.json',
      JSON.stringify(
        {
          name: asset.title,
          author: asset.author,
          version: asset.version,
          suiteTarget: 'glyph',
          iconCount: asset.icons.length,
          icons: asset.icons.map((i) => i.name),
        },
        null,
        2
      )
    );
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(blob, `${slug}-icon-pack.zip`);
    return;
  }

  if (asset.category === 'themes' && asset.themeTokens) {
    const zip = new JSZip();
    zip.file('theme.fluix.json', JSON.stringify({ title: asset.title, author: asset.author, version: asset.version, tokens: asset.themeTokens }, null, 2));
    zip.file('tokens.css', buildThemeCss(asset.title, asset.themeTokens));
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(blob, `${slug}-fluix-theme.zip`);
    return;
  }

  if (asset.category === 'widgets' && asset.widgetSpec) {
    const zip = new JSZip();
    zip.file(
      'widget.fluix.json',
      JSON.stringify(
        {
          title: asset.title,
          author: asset.author,
          version: asset.version,
          suiteTarget: 'fluix',
          widget: asset.widgetSpec,
        },
        null,
        2
      )
    );
    zip.file(
      'widget-template.html',
      `<div class="fluix-widget fluix-widget-${asset.widgetSpec.kind}" data-size="${asset.widgetSpec.sizeLabel}">\n  <h3>${asset.title}</h3>\n  <pre>${JSON.stringify(asset.widgetSpec.previewValues, null, 2)}</pre>\n</div>\n`
    );
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(blob, `${slug}-fluix-widget.zip`);
    return;
  }

  if (asset.category === 'fonts' && asset.fontSpec) {
    const importUrl =
      asset.fontSpec.cssImportUrl ??
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(asset.fontSpec.family)}:wght@${asset.fontSpec.weights.join(';')}&display=swap`;
    const css = `/* Prism Font Specimen Kit: ${asset.title} */\n@import url('${importUrl}');\n\n.font-${slug} {\n  font-family: '${asset.fontSpec.family}', sans-serif;\n}\n`;
    const zip = new JSZip();
    zip.file('font.css', css);
    zip.file('specimen.json', JSON.stringify({ title: asset.title, ...asset.fontSpec }, null, 2));
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(blob, `${slug}-font-kit.zip`);
    return;
  }

  if (asset.proceduralGradient) {
    const svg = generateProceduralWallpaperSvg(asset);
    triggerBlobDownload(new Blob([svg], { type: 'image/svg+xml' }), `${slug}-wallpaper.svg`);
    return;
  }

  if (asset.previewImage) {
    try {
      const response = await fetch(asset.previewImage);
      const blob = await response.blob();
      const ext = blob.type.includes('png') ? 'png' : blob.type.includes('svg') ? 'svg' : 'jpg';
      triggerBlobDownload(blob, `${slug}.${ext}`);
      return;
    } catch {
      // Fallback if blob fetch blocked
    }
  }

  const fallbackManifest = new Blob([JSON.stringify(asset, null, 2)], { type: 'application/json' });
  triggerBlobDownload(fallbackManifest, `${slug}-asset.json`);
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function extractInnerSvgContent(rawSvg: string): string {
  const match = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return rawSvg.trim();
}

export interface ParsedZipPreview {
  detectedCategory: AssetCategory;
  suggestedTitle: string;
  suggestedFolder: string;
  svgCount: number;
  imageCount: number;
  hasThemeJson: boolean;
  icons: VectorIconEntry[];
  previewImage?: string;
  themeTokens?: ThemeTokens;
  totalBytes: number;
}

export async function inspectZipFile(file: File): Promise<ParsedZipPreview> {
  const zip = await JSZip.loadAsync(file);
  const icons: VectorIconEntry[] = [];
  let previewImage: string | undefined;
  let imageCount = 0;
  let themeTokens: ThemeTokens | undefined;

  const entries = Object.values(zip.files).filter((entry) => !entry.dir && !entry.name.startsWith('__MACOSX'));

  for (const entry of entries) {
    const lower = entry.name.toLowerCase();
    const baseName = entry.name.split('/').pop()?.replace(/\.[^.]+$/, '') || 'asset';

    if (lower.endsWith('.svg')) {
      const text = await entry.async('string');
      icons.push({
        name: baseName,
        svg: extractInnerSvgContent(text),
      });
    } else if (/\.(png|jpg|jpeg|webp)$/i.test(lower)) {
      imageCount += 1;
      if (!previewImage) {
        const blob = await entry.async('blob');
        const mime = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        previewImage = await readFileAsDataUrl(new Blob([blob], { type: mime }));
      }
    } else if (lower.endsWith('theme.json') || lower.endsWith('.fluix.json')) {
      try {
        const parsed = JSON.parse(await entry.async('string'));
        if (parsed.tokens || parsed.canvas) {
          themeTokens = parsed.tokens ?? parsed;
        }
      } catch {
        // Ignore malformed optional JSON
      }
    }
  }

  const baseTitle = file.name.replace(/\.zip$/i, '').replace(/[-_]+/g, ' ');
  let detectedCategory: AssetCategory = 'wallpapers';
  let suggestedFolder = 'Imports/Archives';

  if (icons.length >= 2) {
    detectedCategory = 'icon-packs';
    suggestedFolder = 'IconPacks/Imported';
  } else if (themeTokens) {
    detectedCategory = 'themes';
    suggestedFolder = 'Themes/Imported';
  } else if (imageCount > 0) {
    detectedCategory = 'wallpapers';
    suggestedFolder = 'Wallpapers/Imported';
  }

  return {
    detectedCategory,
    suggestedTitle: baseTitle,
    suggestedFolder,
    svgCount: icons.length,
    imageCount,
    hasThemeJson: Boolean(themeTokens),
    icons: icons.slice(0, 48),
    previewImage,
    themeTokens,
    totalBytes: file.size,
  };
}

export async function fileToImageDataUrl(file: File): Promise<string> {
  return readFileAsDataUrl(file);
}
