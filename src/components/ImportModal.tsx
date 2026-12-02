import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  FileArchive,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import { AssetCategory, PrismAsset } from '../types';
import {
  fileToImageDataUrl,
  formatBytes,
  inspectZipFile,
  ParsedZipPreview,
} from '../lib/zipUtils';

interface BrowserImageResult {
  id: string;
  title: string;
  url: string;
  thumbUrl: string;
  author: string;
  width?: number;
  height?: number;
  source: string;
}

interface ImportModalProps {
  open: boolean;
  defaultCategory?: AssetCategory;
  initialTab?: 'browser' | 'url' | 'file';
  onClose: () => void;
  onImportAsset: (asset: PrismAsset) => Promise<void>;
}

const QUICK_SEARCHES: Record<AssetCategory, string[]> = {
  wallpapers: ['minimalist architecture', 'dark abstract waves', 'alpine mist landscape', 'monochrome desert'],
  themes: ['minimalist desk setup', 'dark workspace aesthetic', 'bauhaus studio design'],
  widgets: ['minimal clock dial', 'analog instrument gauge', 'minimal weather station'],
  fonts: ['editorial typography poster', 'swiss typography grid', 'architectural signage'],
  'icon-packs': ['minimal geometric symbol', 'architectural emblem', 'monochrome pictogram'],
};

export const ImportModal: React.FC<ImportModalProps> = ({
  open,
  defaultCategory = 'wallpapers',
  initialTab = 'browser',
  onClose,
  onImportAsset,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'browser' | 'url' | 'file'>(initialTab);
  const [category, setCategory] = useState<AssetCategory>(defaultCategory);

  // Web Browser Search state
  const [webQuery, setWebQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [webResults, setWebResults] = useState<BrowserImageResult[]>([]);
  const [webError, setWebError] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<string[]>([]);

  // URL Paste state
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [urlPreviewError, setUrlPreviewError] = useState(false);

  // File / ZIP upload state
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [zipPreview, setZipPreview] = useState<ParsedZipPreview | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [fileTitle, setFileTitle] = useState('');
  const [folder, setFolder] = useState('Wallpapers/Browser');

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setCategory(defaultCategory);
    setAddedIds([]);
    const folderBase =
      defaultCategory === 'icon-packs'
        ? 'IconPacks/Browser'
        : defaultCategory === 'themes'
          ? 'Themes/Browser'
          : defaultCategory === 'widgets'
            ? 'Widgets/Browser'
            : defaultCategory === 'fonts'
              ? 'Fonts/Browser'
              : 'Wallpapers/Browser';
    setFolder(folderBase);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, initialTab, defaultCategory, onClose]);

  useEffect(() => {
    if (open && tab === 'browser' && webResults.length === 0 && !searching) {
      const initialQ = QUICK_SEARCHES[defaultCategory]?.[0] ?? 'minimalist architecture';
      setWebQuery(initialQ);
      runBrowserSearch(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  if (!open) return null;

  const runBrowserSearch = async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setSearching(true);
    setWebError(null);
    try {
      const res = await fetch(`/api/browser-images?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error('Search failed');
      const data = (await res.json()) as { results?: BrowserImageResult[]; error?: string };
      const list = data.results ?? [];
      setWebResults(list);
      if (list.length === 0) {
        setWebError('No web images found for this query. Try another search term or paste an image URL.');
      }
    } catch {
      setWebError('Could not reach web image search. You can still paste an image URL or upload local files.');
    } finally {
      setSearching(false);
    }
  };

  const buildProxiedUrl = (rawUrl: string) => {
    if (rawUrl.startsWith('data:') || rawUrl.startsWith('/')) return rawUrl;
    return `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`;
  };

  const handleAddBrowserResult = async (item: BrowserImageResult) => {
    const proxied = buildProxiedUrl(item.url);
    const dims = item.width && item.height ? `${item.width} × ${item.height}` : 'Web Image';
    const asset: PrismAsset = {
      id: `web-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: item.title || 'Browser Image',
      subtitle: `Fetched from ${item.source} by ${item.author}.`,
      category,
      folder: `${category === 'icon-packs' ? 'IconPacks' : category.charAt(0).toUpperCase() + category.slice(1)}/Browser`,
      author: item.author,
      version: '1.0',
      fileSizeLabel: 'Web',
      fileSizeBytes: 512000,
      format: 'IMG · WEB',
      dimensions: dims,
      createdAt: new Date().toISOString().slice(0, 10),
      suiteTarget: category === 'icon-packs' ? 'glyph' : 'fluix',
      previewImage: proxied,
      isUserImported: true,
      sourceArchiveName: item.url,
    };

    await onImportAsset(asset);
    setAddedIds((prev) => [...prev, item.id]);
  };

  const handleAddUrlAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;

    const proxied = buildProxiedUrl(raw);
    const inferredTitle =
      urlTitle.trim() ||
      raw.split('/').pop()?.split('?')[0]?.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') ||
      'Browser Image';

    const asset: PrismAsset = {
      id: `url-${Date.now()}`,
      title: inferredTitle.slice(0, 64),
      subtitle: `Added from browser URL.`,
      category,
      folder: `${category === 'icon-packs' ? 'IconPacks' : category.charAt(0).toUpperCase() + category.slice(1)}/Browser`,
      author: 'Browser URL',
      version: '1.0',
      fileSizeLabel: 'Web',
      fileSizeBytes: 512000,
      format: 'IMG · URL',
      createdAt: new Date().toISOString().slice(0, 10),
      suiteTarget: category === 'icon-packs' ? 'glyph' : 'fluix',
      previewImage: proxied,
      isUserImported: true,
      sourceArchiveName: raw,
    };

    await onImportAsset(asset);
    setUrlInput('');
    setUrlTitle('');
    onClose();
  };

  const handleFile = async (file: File) => {
    setFileError(null);
    setProcessing(true);
    setSelectedFile(file);
    setZipPreview(null);
    setImageDataUrl(null);

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.zip')) {
        const parsed = await inspectZipFile(file);
        if (parsed.svgCount === 0 && parsed.imageCount === 0 && !parsed.hasThemeJson) {
          setFileError('No SVG icons, images, or theme manifests were found inside this archive.');
          setProcessing(false);
          return;
        }
        setZipPreview(parsed);
        setFileTitle(parsed.suggestedTitle);
        setCategory(parsed.detectedCategory);
        setFolder(parsed.suggestedFolder);
      } else if (/\.(png|jpg|jpeg|webp|svg)$/i.test(lower)) {
        const dataUrl = await fileToImageDataUrl(file);
        setImageDataUrl(dataUrl);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        setFileTitle(cleanTitle);
      } else {
        setFileError('Unsupported file type. Import PNG, JPG, WebP, SVG, or ZIP packages.');
      }
    } catch {
      setFileError('Failed to read the selected file.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmitFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !fileTitle.trim()) return;

    const now = new Date().toISOString().slice(0, 10);
    const id = `import-${Date.now()}`;

    const asset: PrismAsset = zipPreview
      ? {
          id,
          title: fileTitle.trim(),
          subtitle:
            zipPreview.svgCount > 0
              ? `Imported ZIP archive containing ${zipPreview.svgCount} vector icons.`
              : `Imported visual bundle (${zipPreview.imageCount} images).`,
          category,
          folder: folder.trim() || 'Imports/Archives',
          author: 'Local Import',
          version: '1.0',
          fileSizeLabel: formatBytes(selectedFile.size),
          fileSizeBytes: selectedFile.size,
          format: zipPreview.svgCount > 0 ? 'SVG · ZIP' : 'ZIP Bundle',
          createdAt: now,
          suiteTarget: category === 'icon-packs' ? 'glyph' : 'fluix',
          icons: zipPreview.icons.length ? zipPreview.icons : undefined,
          previewImage: zipPreview.previewImage,
          themeTokens: zipPreview.themeTokens,
          isUserImported: true,
          sourceArchiveName: selectedFile.name,
        }
      : {
          id,
          title: fileTitle.trim(),
          subtitle: `Imported from ${selectedFile.name}.`,
          category,
          folder: folder.trim() || 'Imports/Images',
          author: 'Local Import',
          version: '1.0',
          fileSizeLabel: formatBytes(selectedFile.size),
          fileSizeBytes: selectedFile.size,
          format: selectedFile.name.split('.').pop()?.toUpperCase() || 'IMG',
          createdAt: now,
          suiteTarget: category === 'icon-packs' ? 'glyph' : 'fluix',
          previewImage: imageDataUrl ?? undefined,
          isUserImported: true,
          sourceArchiveName: selectedFile.name,
        };

    await onImportAsset(asset);
    setSelectedFile(null);
    setZipPreview(null);
    setImageDataUrl(null);
    setFileTitle('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Get images from browser or upload files"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
              Get Images from Browser &amp; Import
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Search live web images, paste a browser image URL, or upload local images and ZIP packs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs + Target Category Selector */}
        <div className="px-6 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setTab('browser')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'browser'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Browser Search</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('url')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'url'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Paste Image URL</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('file')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === 'file'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload File / ZIP</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400">Add to:</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AssetCategory)}
              aria-label="Target page category"
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            >
              <option value="wallpapers">Wallpaper</option>
              <option value="themes">Themes</option>
              <option value="widgets">Widgets</option>
              <option value="fonts">Fonts</option>
              <option value="icon-packs">Icons</option>
            </select>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: Live Browser Search */}
          {tab === 'browser' && (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runBrowserSearch(webQuery);
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={webQuery}
                    onChange={(e) => setWebQuery(e.target.value)}
                    placeholder="Search images from the web (e.g. minimalist wallpaper, dark architecture)..."
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                >
                  {searching ? 'Searching...' : 'Search Web'}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-1.5">
                {(QUICK_SEARCHES[category] ?? QUICK_SEARCHES.wallpapers).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setWebQuery(preset);
                      runBrowserSearch(preset);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {searching ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-xs text-zinc-500">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Fetching images from browser sources...</span>
                </div>
              ) : webError ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-6 text-center text-xs text-zinc-600 dark:text-zinc-400">
                  {webError}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {webResults.map((item) => {
                    const isAdded = addedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                          <img
                            src={buildProxiedUrl(item.thumbUrl)}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover object-center"
                          />
                        </div>
                        <div className="p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-950 dark:text-zinc-50 truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {item.source} · {item.author}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddBrowserResult(item)}
                            disabled={isAdded}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                              isAdded
                                ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90'
                            }`}
                          >
                            {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                            <span>{isAdded ? 'Added' : 'Add'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Paste Browser Image URL */}
          {tab === 'url' && (
            <form onSubmit={handleAddUrlAsset} className="space-y-5 max-w-xl mx-auto">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Image URL from Browser
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setUrlPreviewError(false);
                  }}
                  placeholder="https://example.com/wallpaper.jpg"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Display Title (optional)
                </label>
                <input
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="e.g. Minimal Concrete Study"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                />
              </div>

              {urlInput.trim() && (
                <div className="aspect-[4/3] max-w-sm mx-auto rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
                  {urlPreviewError ? (
                    <span className="text-xs text-zinc-500 px-4 text-center">
                      Unable to preview this URL directly. Verify it points to an image file.
                    </span>
                  ) : (
                    <img
                      src={buildProxiedUrl(urlInput.trim())}
                      alt="URL preview"
                      referrerPolicy="no-referrer"
                      onError={() => setUrlPreviewError(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!urlInput.trim() || urlPreviewError}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40"
                >
                  Display in Grid
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Upload File / ZIP */}
          {tab === 'file' && (
            <form onSubmit={handleSubmitFile} className="space-y-5 max-w-xl mx-auto">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                onClick={() => inputRef.current?.click()}
                className={`cursor-pointer rounded-xl border border-dashed p-8 text-center transition-colors ${
                  dragging
                    ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-100 dark:bg-zinc-900'
                    : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500 bg-zinc-50/70 dark:bg-zinc-900/40'
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg,.zip"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                />

                {processing ? (
                  <div className="text-sm text-zinc-600 dark:text-zinc-300">
                    Inspecting package contents...
                  </div>
                ) : selectedFile ? (
                  <div className="flex flex-col items-center gap-2">
                    {zipPreview ? (
                      <FileArchive className="w-8 h-8 text-zinc-800 dark:text-zinc-200" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-zinc-800 dark:text-zinc-200" />
                    )}
                    <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
                      {selectedFile.name}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                      {formatBytes(selectedFile.size)}
                      {zipPreview &&
                        ` · ${zipPreview.svgCount} SVGs · ${zipPreview.imageCount} images`}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <UploadCloud className="w-8 h-8 text-zinc-400" />
                    <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      Drop an image or .zip archive here, or click to browse
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      You can also paste (Ctrl+V) or drag images directly from any browser tab
                    </div>
                  </div>
                )}
              </div>

              {fileError && (
                <div className="px-3.5 py-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                  {fileError}
                </div>
              )}

              {selectedFile && !fileError && (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Asset Title
                  </label>
                  <input
                    type="text"
                    required
                    value={fileTitle}
                    onChange={(e) => setFileTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedFile || Boolean(fileError) || processing}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40"
                >
                  Add to Grid
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
