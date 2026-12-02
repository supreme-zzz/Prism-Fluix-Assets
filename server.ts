import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(lower)) {
    return true;
  }
  return false;
}

interface ExtractedThemeTokens {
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

interface FeedAssetPayload {
  id: string;
  title: string;
  subtitle: string;
  category: 'wallpapers' | 'themes' | 'widgets' | 'fonts' | 'icon-packs';
  folder: string;
  author: string;
  version: string;
  fileSizeLabel: string;
  fileSizeBytes: number;
  format: string;
  dimensions?: string;
  createdAt: string;
  suiteTarget: 'glyph' | 'fluix' | 'both';
  previewImage?: string;
  icons?: { name: string; svg: string }[];
  themeTokens?: ExtractedThemeTokens;
  widgetSpec?: {
    kind: 'custom-image';
    footprint: '2x2' | '4x2' | '4x1';
    sizeLabel: string;
    imageUrl?: string;
    previewValues: Record<string, string>;
  };
  fontSpec?: {
    family: string;
    cssImportUrl?: string;
    weights: number[];
    classification: string;
    sampleHeadline: string;
    sampleParagraph: string;
  };
  sourceName: string;
  sourceUrl?: string;
}

async function fetchWallhavenAssets(query: string): Promise<FeedAssetPayload[]> {
  try {
    const q = query || 'minimalist';
    const res = await fetch(
      `https://wallhaven.cc/api/v1/search?q=${encodeURIComponent(q)}&purity=100&sorting=toplist&page=1`,
      { headers: { 'User-Agent': 'PrismAssetHub/1.4' }, signal: AbortSignal.timeout(6500) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        url: string;
        path: string;
        resolution: string;
        file_size: number;
        file_type: string;
        thumbs?: { large?: string; original?: string };
      }>;
    };

    const items: FeedAssetPayload[] = [];
    const rows = (data.data ?? []).slice(0, 6);
    rows.forEach((w, idx) => {
      const imgUrl = w.thumbs?.large || w.path;
      const proxied = `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`;
      const kb = Math.round((w.file_size || 1200000) / 1024);
      const sizeLabel = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

      items.push({
        id: `wh-wall-${w.id}`,
        title: `Wallhaven #${w.id.toUpperCase()}`,
        subtitle: `Synced from Wallhaven (${w.resolution}).`,
        category: 'wallpapers',
        folder: 'Wallpapers/Wallhaven',
        author: 'Wallhaven',
        version: '1.0',
        fileSizeLabel: sizeLabel,
        fileSizeBytes: w.file_size || 1200000,
        format: w.file_type?.includes('png') ? 'PNG · WEB' : 'JPG · WEB',
        dimensions: w.resolution,
        createdAt: new Date().toISOString().slice(0, 10),
        suiteTarget: 'fluix',
        previewImage: proxied,
        sourceName: 'Wallhaven',
        sourceUrl: w.url,
      });

      if (idx < 3) {
        const fp: '2x2' | '4x2' | '4x1' = idx === 0 ? '2x2' : idx === 1 ? '4x2' : '4x1';
        items.push({
          id: `wh-wid-${w.id}`,
          title: `Wallhaven ${fp.replace('x', '×')} #${w.id.slice(0, 4).toUpperCase()}`,
          subtitle: `Dynamic ${fp.replace('x', '×')} widget frame from Wallhaven.`,
          category: 'widgets',
          folder: `Widgets/${fp}`,
          author: 'Wallhaven',
          version: '1.0',
          fileSizeLabel: sizeLabel,
          fileSizeBytes: w.file_size || 900000,
          format: `FLUIX · ${fp.replace('x', '×')}`,
          dimensions: `${fp.replace('x', ' × ')} Grid`,
          createdAt: new Date().toISOString().slice(0, 10),
          suiteTarget: 'fluix',
          previewImage: proxied,
          widgetSpec: {
            kind: 'custom-image',
            footprint: fp,
            sizeLabel: fp.replace('x', '×'),
            imageUrl: proxied,
            previewValues: { source: 'Wallhaven' },
          },
          sourceName: 'Wallhaven',
          sourceUrl: w.url,
        });
      }
    });
    return items;
  } catch {
    return [];
  }
}

async function fetchRedditSetupAssets(): Promise<FeedAssetPayload[]> {
  const subs = [
    { sub: 'MinimalWallpaper', cat: 'wallpapers' as const },
    { sub: 'unixporn', cat: 'themes' as const },
  ];

  const results = await Promise.allSettled(
    subs.map(async ({ sub, cat }) => {
      const res = await fetch(`https://www.reddit.com/r/${sub}/hot.json?limit=8`, {
        headers: { 'User-Agent': 'PrismAssetHub/1.4 (web theme aggregator)' },
        signal: AbortSignal.timeout(6500),
      });
      if (!res.ok) return [];
      const json = (await res.json()) as {
        data?: {
          children?: Array<{
            data: {
              id: string;
              title: string;
              author: string;
              url: string;
              permalink: string;
              over_18?: boolean;
              post_hint?: string;
            };
          }>;
        };
      };

      const items: FeedAssetPayload[] = [];
      for (const child of json.data?.children ?? []) {
        const d = child.data;
        if (d.over_18) continue;
        if (!/\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(d.url)) continue;
        const proxied = `/api/proxy-image?url=${encodeURIComponent(d.url)}`;
        items.push({
          id: `rd-${sub}-${d.id}`,
          title: d.title.slice(0, 48),
          subtitle: `From r/${sub} by u/${d.author}.`,
          category: cat,
          folder: `${cat === 'themes' ? 'Themes' : 'Wallpapers'}/r-${sub}`,
          author: `u/${d.author}`,
          version: '1.0',
          fileSizeLabel: 'Web',
          fileSizeBytes: 640000,
          format: 'IMG · WEB',
          createdAt: new Date().toISOString().slice(0, 10),
          suiteTarget: 'fluix',
          previewImage: proxied,
          sourceName: `r/${sub}`,
          sourceUrl: `https://reddit.com${d.permalink}`,
        });
        if (items.length >= 3) break;
      }
      return items;
    })
  );

  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}

async function fetchIconifyPacks(query: string): Promise<FeedAssetPayload[]> {
  try {
    const q = query || 'interface';
    const res = await fetch(
      `https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=36`,
      { headers: { 'User-Agent': 'PrismAssetHub/1.4' }, signal: AbortSignal.timeout(6500) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      icons?: string[];
      collections?: Record<string, { name?: string; author?: { name?: string } }>;
    };

    const grouped = new Map<string, string[]>();
    for (const full of data.icons ?? []) {
      const [prefix, name] = full.split(':');
      if (!prefix || !name) continue;
      if (!grouped.has(prefix)) grouped.set(prefix, []);
      const arr = grouped.get(prefix)!;
      if (arr.length < 12) arr.push(name);
    }

    const topPrefixes = Array.from(grouped.entries()).slice(0, 3);
    const packs: FeedAssetPayload[] = [];

    for (const [prefix, names] of topPrefixes) {
      const iconRes = await fetch(
        `https://api.iconify.design/${encodeURIComponent(prefix)}.json?icons=${encodeURIComponent(names.join(','))}`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (!iconRes.ok) continue;
      const iconJson = (await iconRes.json()) as {
        icons?: Record<string, { body?: string }>;
        width?: number;
        height?: number;
      };

      const entries = Object.entries(iconJson.icons ?? {})
        .filter(([, v]) => Boolean(v.body))
        .map(([name, v]) => ({
          name,
          svg: v.body!,
        }));

      if (entries.length === 0) continue;
      const meta = data.collections?.[prefix];
      packs.push({
        id: `iconify-${prefix}-${q}`,
        title: meta?.name || `${prefix.toUpperCase()} Icons`,
        subtitle: `${entries.length} vector icons pulled live from Iconify (${prefix}).`,
        category: 'icon-packs',
        folder: `IconPacks/Iconify-${prefix}`,
        author: meta?.author?.name || 'Iconify',
        version: '1.0',
        fileSizeLabel: `${entries.length * 2} KB`,
        fileSizeBytes: entries.length * 2048,
        format: 'SVG · ICONIFY',
        dimensions: `${iconJson.width || 24} × ${iconJson.height || 24}`,
        createdAt: new Date().toISOString().slice(0, 10),
        suiteTarget: 'glyph',
        icons: entries,
        sourceName: 'Iconify',
        sourceUrl: `https://icon-sets.iconify.design/${prefix}/`,
      });
    }

    return packs;
  } catch {
    return [];
  }
}

function getCuratedGitHubThemes(): FeedAssetPayload[] {
  const repos: Array<{
    id: string;
    title: string;
    author: string;
    url: string;
    tokens: ExtractedThemeTokens;
  }> = [
    {
      id: 'gh-catppuccin-mocha',
      title: 'Catppuccin Mocha',
      author: 'catppuccin',
      url: 'https://catppuccin.com',
      tokens: {
        mode: 'dark',
        canvas: '#11111B',
        surface: '#1E1E2E',
        surfaceElevated: '#313244',
        border: '#45475A',
        textPrimary: '#CDD6F4',
        textMuted: '#A6ADC8',
        accent: '#CBA6F7',
        accentForeground: '#11111B',
        radius: '12px',
      },
    },
    {
      id: 'gh-rose-pine',
      title: 'Rosé Pine',
      author: 'rose-pine',
      url: 'https://rosepinetheme.com',
      tokens: {
        mode: 'dark',
        canvas: '#191724',
        surface: '#1F1D2E',
        surfaceElevated: '#26233A',
        border: '#403D52',
        textPrimary: '#E0DEF4',
        textMuted: '#908CAA',
        accent: '#EBBCBA',
        accentForeground: '#191724',
        radius: '12px',
      },
    },
    {
      id: 'gh-tokyo-night',
      title: 'Tokyo Night',
      author: 'enkia',
      url: 'https://github.com/enkia/tokyo-night-vscode-theme',
      tokens: {
        mode: 'dark',
        canvas: '#16161E',
        surface: '#1A1B26',
        surfaceElevated: '#24283B',
        border: '#292E42',
        textPrimary: '#C0CAF5',
        textMuted: '#7AA2F7',
        accent: '#7AA2F7',
        accentForeground: '#16161E',
        radius: '10px',
      },
    },
  ];

  return repos.map((r) => ({
    id: r.id,
    title: r.title,
    subtitle: `Rooted from ${r.url.replace(/^https?:\/\//, '')}`,
    category: 'themes',
    folder: 'Themes/Community',
    author: r.author,
    version: '1.0',
    fileSizeLabel: '12 KB',
    fileSizeBytes: 12288,
    format: 'JSON · CSS',
    createdAt: new Date().toISOString().slice(0, 10),
    suiteTarget: 'fluix',
    themeTokens: r.tokens,
    sourceName: 'GitHub Themes',
    sourceUrl: r.url,
  }));
}

function getGoogleFontsFeed(): FeedAssetPayload[] {
  const families = [
    { family: 'Syne', author: 'Bonjour Monde', classification: 'Avant-Garde Display', weights: [500, 700] },
    { family: 'Bricolage Grotesque', author: 'Mathieu Triay', classification: 'Expressive Grotesque', weights: [400, 600, 700] },
    { family: 'IBM Plex Mono', author: 'Mike Abbink', classification: 'Technical Monospace', weights: [400, 500, 600] },
  ];

  return families.map((f) => ({
    id: `gfont-${f.family.toLowerCase().replace(/\s+/g, '-')}`,
    title: f.family,
    subtitle: `Rooted from Google Fonts · ${f.classification}.`,
    category: 'fonts',
    folder: 'Fonts/GoogleFonts',
    author: f.author,
    version: '1.0',
    fileSizeLabel: '640 KB',
    fileSizeBytes: 655360,
    format: 'WOFF2 · WEB',
    createdAt: new Date().toISOString().slice(0, 10),
    suiteTarget: 'both',
    fontSpec: {
      family: f.family,
      cssImportUrl: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.family)}:wght@${f.weights.join(';')}&display=swap`,
      weights: f.weights,
      classification: f.classification,
      sampleHeadline: 'Rooted web typography in Prism.',
      sampleParagraph: 'Streamed live from Google Fonts for immediate Glyph and Fluix previews.',
    },
    sourceName: 'Google Fonts',
    sourceUrl: `https://fonts.google.com/specimen/${encodeURIComponent(f.family)}`,
  }));
}

function resolveRelativeUrl(baseUrl: string, maybeRelative: string): string | null {
  try {
    const resolved = new URL(maybeRelative, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    if (isBlockedHost(resolved.hostname)) return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

function synthesizeThemeFromHexes(hexList: string[], siteHost: string): ExtractedThemeTokens {
  const unique = Array.from(new Set(hexList.map((h) => h.toUpperCase()))).slice(0, 12);
  const parseLum = (hex: string) => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const r = parseInt(full.slice(0, 2), 16) || 0;
    const g = parseInt(full.slice(2, 4), 16) || 0;
    const b = parseInt(full.slice(4, 6), 16) || 0;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  };

  const sortedByLum = [...unique].sort((a, b) => parseLum(a) - parseLum(b));
  const darkest = sortedByLum[0] || '#0B0B0E';
  const lightest = sortedByLum[sortedByLum.length - 1] || '#FAFAFA';
  const accent =
    unique.find((h) => {
      const l = parseLum(h);
      return l > 0.22 && l < 0.78;
    }) || '#2563EB';

  const isDarkSite = sortedByLum.length > 0 && parseLum(sortedByLum[0]) < 0.2;
  return {
    mode: isDarkSite ? 'dark' : 'light',
    canvas: isDarkSite ? darkest : '#FAFAFA',
    surface: isDarkSite ? '#141418' : '#FFFFFF',
    surfaceElevated: isDarkSite ? '#1E1E24' : '#F4F4F5',
    border: isDarkSite ? '#27272A' : '#E4E4E7',
    textPrimary: isDarkSite ? lightest : '#111113',
    textMuted: isDarkSite ? '#A1A1AA' : '#71717A',
    accent,
    accentForeground: parseLum(accent) > 0.55 ? '#111113' : '#FFFFFF',
    radius: '12px',
  };
}

async function startServer() {
  const app = express();

  // Rooted Theme Apps & Websites Feed
  app.get('/api/theme-sources/feed', async (req: Request, res: Response) => {
    const source = typeof req.query.source === 'string' ? req.query.source : 'all';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : 'minimalist';

    try {
      const jobs: Promise<FeedAssetPayload[]>[] = [];

      if (source === 'all' || source === 'wallhaven') {
        jobs.push(fetchWallhavenAssets(q));
      }
      if (source === 'all' || source === 'iconify') {
        jobs.push(fetchIconifyPacks(q));
      }
      if (source === 'all' || source === 'reddit') {
        jobs.push(fetchRedditSetupAssets());
      }

      const settled = await Promise.all(jobs);
      const dynamicAssets = settled.flat();

      if (source === 'all' || source === 'github-themes') {
        dynamicAssets.push(...getCuratedGitHubThemes());
      }
      if (source === 'all' || source === 'google-fonts') {
        dynamicAssets.push(...getGoogleFontsFeed());
      }

      res.json({ source, query: q, assets: dynamicAssets });
    } catch {
      res.status(502).json({ source, query: q, assets: [], error: 'Failed to sync theme feeds.' });
    }
  });

  // Extract wallpapers, themes, widgets, fonts, and icons from ANY theme website or app URL
  app.get('/api/theme-sources/extract', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }

    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      res.status(400).json({ error: 'Invalid website URL' });
      return;
    }

    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isBlockedHost(parsed.hostname)) {
      res.status(403).json({ error: 'URL host is not permitted' });
      return;
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'PrismAssetHub/1.4' },
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: `Website returned status ${upstream.status}` });
        return;
      }

      const html = (await upstream.text()).slice(0, 1_500_000);
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const siteTitle = (titleMatch?.[1] || parsed.hostname).trim().slice(0, 60);
      const now = new Date().toISOString().slice(0, 10);

      const assets: FeedAssetPayload[] = [];

      // 1. Extract Images -> Wallpapers + 1 Aesthetic Widget
      const imgUrls = new Set<string>();
      const ogMatches = html.matchAll(/<meta[^>]+property=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/gi);
      for (const m of ogMatches) {
        const u = resolveRelativeUrl(parsed.toString(), m[1]);
        if (u) imgUrls.add(u);
      }
      const imgMatches = html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi);
      for (const m of imgMatches) {
        if (m[1].startsWith('data:')) continue;
        const u = resolveRelativeUrl(parsed.toString(), m[1]);
        if (u && !/favicon|logo-small|sprite/i.test(u)) imgUrls.add(u);
        if (imgUrls.size >= 8) break;
      }

      Array.from(imgUrls).slice(0, 6).forEach((imgUrl, idx) => {
        const proxied = `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`;
        assets.push({
          id: `site-wall-${Date.now()}-${idx}`,
          title: `${siteTitle} · Visual ${idx + 1}`,
          subtitle: `Extracted from ${parsed.hostname}.`,
          category: 'wallpapers',
          folder: `Wallpapers/${parsed.hostname}`,
          author: parsed.hostname,
          version: '1.0',
          fileSizeLabel: 'Web',
          fileSizeBytes: 512000,
          format: 'IMG · SITE',
          createdAt: now,
          suiteTarget: 'fluix',
          previewImage: proxied,
          sourceName: parsed.hostname,
          sourceUrl: parsed.toString(),
        });

        if (idx === 0) {
          assets.push({
            id: `site-wid-${Date.now()}`,
            title: `${siteTitle} 4×2 Widget`,
            subtitle: `Dynamic 4×2 visual widget generated from ${parsed.hostname}.`,
            category: 'widgets',
            folder: `Widgets/${parsed.hostname}`,
            author: parsed.hostname,
            version: '1.0',
            fileSizeLabel: 'Web',
            fileSizeBytes: 512000,
            format: 'FLUIX · 4×2',
            dimensions: '4 × 2 Grid',
            createdAt: now,
            suiteTarget: 'fluix',
            previewImage: proxied,
            widgetSpec: {
              kind: 'custom-image',
              footprint: '4x2',
              sizeLabel: '4×2',
              imageUrl: proxied,
              previewValues: { site: parsed.hostname },
            },
            sourceName: parsed.hostname,
            sourceUrl: parsed.toString(),
          });
        }
      });

      // 2. Extract Inline SVGs -> Icon Pack
      const svgEntries: { name: string; svg: string }[] = [];
      const svgMatches = html.matchAll(/<svg[^>]*>([\s\S]{10,2400}?)<\/svg>/gi);
      let svgIdx = 1;
      for (const m of svgMatches) {
        const body = m[1].trim();
        if (!body || /<script/i.test(body)) continue;
        svgEntries.push({ name: `site-icon-${svgIdx++}`, svg: body });
        if (svgEntries.length >= 12) break;
      }

      if (svgEntries.length > 0) {
        assets.push({
          id: `site-icons-${Date.now()}`,
          title: `${siteTitle} Icons`,
          subtitle: `${svgEntries.length} SVG icons extracted from ${parsed.hostname}.`,
          category: 'icon-packs',
          folder: `IconPacks/${parsed.hostname}`,
          author: parsed.hostname,
          version: '1.0',
          fileSizeLabel: `${svgEntries.length * 2} KB`,
          fileSizeBytes: svgEntries.length * 2048,
          format: 'SVG · SITE',
          dimensions: '24 × 24 Grid',
          createdAt: now,
          suiteTarget: 'glyph',
          icons: svgEntries,
          sourceName: parsed.hostname,
          sourceUrl: parsed.toString(),
        });
      }

      // 3. Extract Hex Color Palette -> Theme
      const hexMatches = Array.from(html.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)).map((m) => m[0]);
      const themeTokens = synthesizeThemeFromHexes(hexMatches, parsed.hostname);
      assets.push({
        id: `site-theme-${Date.now()}`,
        title: `${siteTitle} Theme`,
        subtitle: `Extracted color tokens and surface palette from ${parsed.hostname}.`,
        category: 'themes',
        folder: `Themes/${parsed.hostname}`,
        author: parsed.hostname,
        version: '1.0',
        fileSizeLabel: '10 KB',
        fileSizeBytes: 10240,
        format: 'JSON · CSS',
        createdAt: now,
        suiteTarget: 'fluix',
        themeTokens,
        sourceName: parsed.hostname,
        sourceUrl: parsed.toString(),
      });

      // 4. Extract Google Fonts Links -> Fonts
      const fontLinkMatches = html.matchAll(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"'\s>]+/gi);
      const seenFonts = new Set<string>();
      for (const m of fontLinkMatches) {
        const urlStr = m[0].replace(/&amp;/g, '&');
        const famMatch = urlStr.match(/family=([^:&]+)/i);
        const family = famMatch ? decodeURIComponent(famMatch[1]).replace(/\+/g, ' ') : '';
        if (!family || seenFonts.has(family)) continue;
        seenFonts.add(family);
        assets.push({
          id: `site-font-${Date.now()}-${seenFonts.size}`,
          title: family,
          subtitle: `Font family discovered on ${parsed.hostname}.`,
          category: 'fonts',
          folder: `Fonts/${parsed.hostname}`,
          author: parsed.hostname,
          version: '1.0',
          fileSizeLabel: 'Web Font',
          fileSizeBytes: 420000,
          format: 'WOFF2 · SITE',
          createdAt: now,
          suiteTarget: 'both',
          fontSpec: {
            family,
            cssImportUrl: urlStr,
            weights: [400, 600],
            classification: 'Website Font',
            sampleHeadline: `${family} in ${siteTitle}.`,
            sampleParagraph: `Extracted directly from ${parsed.hostname}.`,
          },
          sourceName: parsed.hostname,
          sourceUrl: parsed.toString(),
        });
        if (seenFonts.size >= 3) break;
      }

      res.json({
        siteTitle,
        siteUrl: parsed.toString(),
        assets,
      });
    } catch {
      res.status(502).json({ error: 'Unable to extract assets from this website.' });
    }
  });

  // Safe image proxy for CORS-free preview & download of theme website images
  app.get('/api/proxy-image', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).send('Missing url parameter');
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).send('Invalid URL');
      return;
    }

    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isBlockedHost(parsed.hostname)) {
      res.status(403).send('Host not allowed');
      return;
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'PrismAssetHub/1.4' },
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).send('Upstream image unavailable');
        return;
      }

      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) {
        res.status(415).send('URL did not return an image');
        return;
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.byteLength > 15 * 1024 * 1024) {
        res.status(413).send('Image exceeds 15 MB limit');
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
    } catch {
      res.status(502).send('Failed to fetch image from remote website');
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Prism server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
