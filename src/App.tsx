import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import {
  Check,
  FolderOpen,
  Globe,
  Palette,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CURATED_ASSETS } from './data/catalog';
import {
  AccentColorId,
  AnimationSpeed,
  AppView,
  AssetCategory,
  ColorAdjustments,
  PrismAsset,
  RootedSourceId,
  SuiteState,
  SurfaceTone,
  UserCollection,
} from './types';
import {
  deleteCustomAsset,
  loadAccent,
  loadAnimationSpeed,
  loadCollections,
  loadCustomAssets,
  loadDownloadedIds,
  loadEnabledSources,
  loadFavorites,
  loadGithubRepo,
  loadSuiteState,
  loadSurfaceTone,
  loadThemeMode,
  saveAccent,
  saveAnimationSpeed,
  saveCollections,
  saveCustomAsset,
  saveDownloadedIds,
  saveEnabledSources,
  saveFavorites,
  saveGithubRepo,
  saveOfflineAssetRecord,
  saveSuiteState,
  saveSurfaceTone,
  saveThemeMode,
} from './lib/storage';
import { downloadAssetBundle } from './lib/zipUtils';
import { applyAssetToSuite } from './lib/suiteBridge';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MainMenuScreen } from './components/MainMenuScreen';
import { TopBar } from './components/TopBar';
import { AssetCard } from './components/AssetCard';
import { AssetPreviewModal } from './components/AssetPreviewModal';
import { CreateAssetModal } from './components/CreateAssetModal';
import { ThemeSourcesModal } from './components/ThemeSourcesModal';
import { SuiteView } from './components/SuiteView';
import { ReleasesView } from './components/ReleasesView';
import { CollectionsView } from './components/CollectionsView';
import { SettingsView } from './components/SettingsView';

type SortOption = 'featured' | 'newest' | 'name' | 'size';
type AppStage = 'welcome' | 'menu' | 'page';

const VIEW_TO_CATEGORY: Partial<Record<AppView, AssetCategory>> = {
  wallpapers: 'wallpapers',
  themes: 'themes',
  widgets: 'widgets',
  fonts: 'fonts',
  icons: 'icon-packs',
};

const VIEW_META: Partial<Record<AppView, { title: string; description: string }>> = {
  wallpapers: {
    title: 'Wallpaper',
    description: 'Monochrome, architectural, and procedural backgrounds ready to tweak, download, or apply in Fluix.',
  },
  themes: {
    title: 'Themes',
    description: 'Light and dark surface token packages with live UI previews and instant CSS/JSON export.',
  },
  widgets: {
    title: 'Widgets',
    description: 'Aesthetic dynamic 2×2, 4×2, and 4×1 image widgets built for Fluix desktops.',
  },
  fonts: {
    title: 'Fonts',
    description: 'Geometric sans, editorial serif, and tabular monospace type kits with interactive scale specimens.',
  },
  icons: {
    title: 'Icons',
    description: 'Precision vector SVG icon packs inspectable glyph-by-glyph and downloadable for Glyph.',
  },
};

const MOBILE_CATEGORY_STRIP: { id: AppView; label: string }[] = [
  { id: 'wallpapers', label: 'Wallpaper' },
  { id: 'themes', label: 'Themes' },
  { id: 'widgets', label: 'Widgets' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'icons', label: 'Icons' },
  { id: 'settings', label: 'Settings' },
];

const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hueRotate: 0,
  tintColor: '#000000',
  tintOpacity: 0,
  preset: 'Original',
};

const COLOR_TWEAK_PRESETS: { name: string; patch: Partial<ColorAdjustments> }[] = [
  { name: 'Original', patch: { brightness: 100, contrast: 100, saturate: 100, hueRotate: 0, tintOpacity: 0 } },
  { name: 'Noir', patch: { brightness: 102, contrast: 120, saturate: 0, hueRotate: 0, tintColor: '#000000', tintOpacity: 0.08 } },
  { name: 'Cobalt', patch: { brightness: 100, contrast: 108, saturate: 115, hueRotate: 0, tintColor: '#2563eb', tintOpacity: 0.16 } },
  { name: 'Amber', patch: { brightness: 102, contrast: 106, saturate: 115, hueRotate: 0, tintColor: '#d97706', tintOpacity: 0.16 } },
  { name: 'Emerald', patch: { brightness: 100, contrast: 108, saturate: 110, hueRotate: 0, tintColor: '#059669', tintOpacity: 0.14 } },
];

export default function App() {
  const [stage, setStage] = useState<AppStage>('welcome');
  const [activeView, setActiveView] = useState<AppView>('wallpapers');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [colorsPanelOpen, setColorsPanelOpen] = useState(false);
  const [colorTweaks, setColorTweaks] = useState<Record<string, ColorAdjustments>>({});

  const [customAssets, setCustomAssets] = useState<PrismAsset[]>([]);
  const [rootedAssets, setRootedAssets] = useState<PrismAsset[]>([]);
  const [enabledSources, setEnabledSources] = useState<RootedSourceId[]>(() => loadEnabledSources());
  const [feedQuery, setFeedQuery] = useState('minimalist');
  const [syncingSources, setSyncingSources] = useState(false);

  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [downloadedIds, setDownloadedIds] = useState<string[]>(() => loadDownloadedIds());
  const [collections, setCollections] = useState<UserCollection[]>(() => loadCollections());
  const [suiteState, setSuiteState] = useState<SuiteState>(() => loadSuiteState());
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => loadThemeMode());
  const [accent, setAccent] = useState<AccentColorId>(() => loadAccent());
  const [surfaceTone, setSurfaceTone] = useState<SurfaceTone>(() => loadSurfaceTone());
  const [animationSpeed, setAnimationSpeed] = useState<AnimationSpeed>(() => loadAnimationSpeed());
  const [githubRepo, setGithubRepo] = useState<string>(() => loadGithubRepo());

  const [previewAsset, setPreviewAsset] = useState<PrismAsset | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [sourcesModalOpen, setSourcesModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchRootedFeed = async (sources: RootedSourceId[], query: string) => {
    if (sources.length === 0) {
      setRootedAssets([]);
      return [] as PrismAsset[];
    }
    setSyncingSources(true);
    try {
      const qParam = encodeURIComponent(query.trim() || 'minimalist');
      if (sources.length === 5) {
        const res = await fetch(`/api/theme-sources/feed?source=all&q=${qParam}`);
        if (!res.ok) return [];
        const json = (await res.json()) as { assets?: PrismAsset[] };
        const list = json.assets ?? [];
        setRootedAssets(list);
        return list;
      }

      const settled = await Promise.all(
        sources.map(async (src) => {
          const res = await fetch(`/api/theme-sources/feed?source=${encodeURIComponent(src)}&q=${qParam}`);
          if (!res.ok) return [] as PrismAsset[];
          const json = (await res.json()) as { assets?: PrismAsset[] };
          return json.assets ?? [];
        })
      );
      const merged = settled.flat();
      setRootedAssets(merged);
      return merged;
    } catch {
      return [] as PrismAsset[];
    } finally {
      setSyncingSources(false);
    }
  };

  useEffect(() => {
    loadCustomAssets().then(setCustomAssets);
    fetchRootedFeed(enabledSources, feedQuery);
    // Initial mount sync for enabled theme apps & websites
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeMode(themeMode);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    saveAccent(accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.setAttribute('data-surface', surfaceTone);
    saveSurfaceTone(surfaceTone);
  }, [surfaceTone]);

  useEffect(() => {
    document.documentElement.setAttribute('data-motion', animationSpeed);
    saveAnimationSpeed(animationSpeed);
  }, [animationSpeed]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const allAssets = useMemo(() => {
    const map = new Map<string, PrismAsset>();
    for (const item of [...customAssets, ...rootedAssets, ...CURATED_ASSETS]) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [customAssets, rootedAssets]);

  const activeCategoryFromView = VIEW_TO_CATEGORY[activeView];

  // Colors button is available for Wallpaper, Themes, Widgets, Icons — NOT Fonts and NOT Settings
  const supportsColorTweaks =
    activeView === 'wallpapers' ||
    activeView === 'themes' ||
    activeView === 'widgets' ||
    activeView === 'icons';

  const currentColorAdjustment =
    colorTweaks[activeView] ?? DEFAULT_COLOR_ADJUSTMENTS;

  const updateCurrentColors = (patch: Partial<ColorAdjustments>) => {
    setColorTweaks((prev) => ({
      ...prev,
      [activeView]: {
        ...(prev[activeView] ?? DEFAULT_COLOR_ADJUSTMENTS),
        ...patch,
      },
    }));
  };

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = allAssets.filter((asset) => {
      if (activeCollectionId) {
        const col = collections.find((c) => c.id === activeCollectionId);
        if (!col || !col.assetIds.includes(asset.id)) return false;
      } else if (activeCategoryFromView) {
        if (asset.category !== activeCategoryFromView) return false;
      }

      if (q) {
        const hay = `${asset.title} ${asset.subtitle} ${asset.author} ${asset.folder} ${asset.format}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'size') return b.fileSizeBytes - a.fileSizeBytes;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      const scoreA = (a.isUserImported ? 2 : 0) + (a.featured ? 1 : 0);
      const scoreB = (b.isUserImported ? 2 : 0) + (b.featured ? 1 : 0);
      if (scoreA !== scoreB) return scoreB - scoreA;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [
    allAssets,
    activeCollectionId,
    collections,
    activeCategoryFromView,
    searchQuery,
    sortBy,
  ]);

  const navigateToView = (view: AppView) => {
    setActiveView(view);
    setActiveCollectionId(null);
    setSearchQuery('');
    setColorsPanelOpen(false);
    setStage('page');
  };

  const handleToggleFavorite = (assetId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId];
      saveFavorites(next);
      return next;
    });
  };

  const handleDownloadOffline = async (asset: PrismAsset) => {
    await saveOfflineAssetRecord({
      id: asset.id,
      savedAt: new Date().toISOString(),
      sizeBytes: asset.fileSizeBytes,
      dataUrl: asset.previewImage,
      serializedPayload: JSON.stringify(asset),
    });

    setDownloadedIds((prev) => {
      if (prev.includes(asset.id)) return prev;
      const next = [...prev, asset.id];
      saveDownloadedIds(next);
      return next;
    });

    await downloadAssetBundle(asset);
    showToast(`Saved "${asset.title}" offline and started download.`);
  };

  const handleApplyToSuite = (asset: PrismAsset, target: 'glyph' | 'fluix') => {
    const result = applyAssetToSuite(asset, target, suiteState);
    setSuiteState(result.nextState);
    saveSuiteState(result.nextState);
    showToast(`Applied "${asset.title}" in ${target === 'glyph' ? 'Glyph' : 'Fluix'}.`);
  };

  const handleCreateAssets = async (createdList: PrismAsset[]) => {
    for (const asset of createdList) {
      await saveCustomAsset(asset);
    }
    setCustomAssets((prev) => [...createdList, ...prev]);
    setDownloadedIds((prev) => {
      const next = [...prev, ...createdList.map((a) => a.id)];
      saveDownloadedIds(next);
      return next;
    });

    const first = createdList[0];
    if (first) {
      const targetView: AppView =
        first.category === 'wallpapers'
          ? 'wallpapers'
          : first.category === 'themes'
            ? 'themes'
            : first.category === 'widgets'
              ? 'widgets'
              : 'icons';
      navigateToView(targetView);
      showToast(
        createdList.length === 1
          ? `Saved "${first.title}" to ${VIEW_META[targetView]?.title}.`
          : `Saved ${createdList.length} created items to ${VIEW_META[targetView]?.title}.`
      );
    }
  };

  const handleSyncFeeds = async (sources: RootedSourceId[], query: string) => {
    setEnabledSources(sources);
    saveEnabledSources(sources);
    setFeedQuery(query);
    const list = await fetchRootedFeed(sources, query);
    showToast(
      sources.length === 0
        ? 'Disabled live theme app feeds.'
        : `Synced ${list.length} items from ${sources.length} theme sources.`
    );
  };

  const handleAddExtractedAssets = async (assets: PrismAsset[], siteTitle: string) => {
    const tagged = assets.map((a) => ({ ...a, isUserImported: true }));
    for (const asset of tagged) {
      await saveCustomAsset(asset);
    }
    setCustomAssets((prev) => [...tagged, ...prev]);

    const first = tagged[0];
    if (first && !activeCategoryFromView) {
      const targetView: AppView =
        first.category === 'wallpapers'
          ? 'wallpapers'
          : first.category === 'themes'
            ? 'themes'
            : first.category === 'widgets'
              ? 'widgets'
              : first.category === 'fonts'
                ? 'fonts'
                : 'icons';
      navigateToView(targetView);
    }
    showToast(`Displayed ${tagged.length} items from ${siteTitle} in Prism.`);
  };

  const handleDeleteImported = async (assetId: string) => {
    await deleteCustomAsset(assetId);
    setCustomAssets((prev) => prev.filter((a) => a.id !== assetId));
    setDownloadedIds((prev) => {
      const next = prev.filter((id) => id !== assetId);
      saveDownloadedIds(next);
      return next;
    });
    showToast('Removed custom asset.');
  };

  const handleCreateCollection = (name: string, description: string) => {
    const newCol: UserCollection = {
      id: `col-${Date.now()}`,
      name,
      description,
      folderName: `Collections/${name}`,
      assetIds: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCollections((prev) => {
      const next = [newCol, ...prev];
      saveCollections(next);
      return next;
    });
    showToast(`Created collection "${name}".`);
  };

  const handleDeleteCollection = (collectionId: string) => {
    setCollections((prev) => {
      const next = prev.filter((c) => c.id !== collectionId);
      saveCollections(next);
      return next;
    });
    if (activeCollectionId === collectionId) {
      setActiveCollectionId(null);
    }
  };

  const handleToggleCollectionAsset = (collectionId: string, assetId: string) => {
    setCollections((prev) => {
      const next = prev.map((col) => {
        if (col.id !== collectionId) return col;
        const exists = col.assetIds.includes(assetId);
        return {
          ...col,
          assetIds: exists
            ? col.assetIds.filter((id) => id !== assetId)
            : [...col.assetIds, assetId],
        };
      });
      saveCollections(next);
      return next;
    });
  };

  const handleRestoreBackup = async (payload: {
    customAssets?: PrismAsset[];
    favorites?: string[];
    collections?: UserCollection[];
  }) => {
    if (payload.customAssets) {
      for (const item of payload.customAssets) {
        await saveCustomAsset(item);
      }
      setCustomAssets(await loadCustomAssets());
    }
    if (payload.favorites) {
      setFavorites(payload.favorites);
      saveFavorites(payload.favorites);
    }
    if (payload.collections) {
      setCollections(payload.collections);
      saveCollections(payload.collections);
    }
    showToast('Restored library snapshot.');
  };

  const showCategoryGrid =
    Boolean(activeCategoryFromView) || Boolean(activeCollectionId);

  const activeCollection = activeCollectionId
    ? collections.find((c) => c.id === activeCollectionId)
    : null;

  const pageTitle = activeCollection
    ? activeCollection.name
    : VIEW_META[activeView]?.title ?? 'Assets';

  const pageDescription = activeCollection
    ? activeCollection.description
    : VIEW_META[activeView]?.description ?? '';

  const pageTransitionDuration =
    animationSpeed === 'off' ? 0 : animationSpeed === 'snappy' ? 0.12 : 0.24;

  return (
    <MotionConfig reducedMotion={animationSpeed === 'off' ? 'always' : 'user'}>
      <div
        className="min-h-screen flex flex-col text-zinc-950 dark:text-zinc-100"
        style={{ backgroundColor: 'var(--app-bg)' }}
      >
        <AnimatePresence mode="wait">
          {stage === 'welcome' && (
            <motion.div
              key="welcome-stage"
              exit={animationSpeed === 'off' ? undefined : { opacity: 0 }}
              transition={{ duration: pageTransitionDuration }}
            >
              <WelcomeScreen
                animationSpeed={animationSpeed}
                onComplete={() => setStage('menu')}
              />
            </motion.div>
          )}

          {stage === 'menu' && (
            <motion.div
              key="menu-stage"
              initial={animationSpeed === 'off' ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={animationSpeed === 'off' ? undefined : { opacity: 0 }}
              transition={{ duration: pageTransitionDuration }}
            >
              <MainMenuScreen
                animationSpeed={animationSpeed}
                onSelectView={navigateToView}
              />
            </motion.div>
          )}

          {stage === 'page' && (
            <motion.div
              key="page-stage"
              initial={animationSpeed === 'off' ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: pageTransitionDuration }}
              className="min-h-screen flex flex-col"
            >
              <TopBar
                activeView={activeView}
                onSelectView={navigateToView}
                onReturnToMenu={() => {
                  setActiveCollectionId(null);
                  setStage('menu');
                }}
                onOpenImport={() => setCreateOpen(true)}
              />

              {/* Compact mobile switcher */}
              <div className="md:hidden border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
                {MOBILE_CATEGORY_STRIP.map((item) => {
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToView(item.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 py-5">
                <motion.div
                  key={`${activeView}-${activeCollectionId ?? ''}`}
                  initial={animationSpeed === 'off' ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: pageTransitionDuration, ease: [0.16, 1, 0.3, 1] }}
                >
                  {showCategoryGrid && (
                    <div className="space-y-5">
                      {/* Compact Page Header, Colors Toggle & Search/Sort */}
                      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-3">
                        <div>
                          <h1 className="text-xl sm:text-2xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                            {pageTitle}
                          </h1>
                          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 max-w-xl">
                            {pageDescription}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSourcesModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Sources</span>
                          </button>

                          {supportsColorTweaks && (
                            <button
                              type="button"
                              onClick={() => setColorsPanelOpen((v) => !v)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                colorsPanelOpen
                                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                              }`}
                            >
                              <Palette className="w-3.5 h-3.5" />
                              <span>Colors</span>
                            </button>
                          )}

                          <div className="relative w-44 sm:w-48">
                            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="search"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder={`Search ${pageTitle.toLowerCase()}...`}
                              aria-label={`Search ${pageTitle}`}
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                            />
                          </div>

                          <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as SortOption)}
                            aria-label="Sort assets"
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
                          >
                            <option value="featured">Featured</option>
                            <option value="newest">Newest</option>
                            <option value="name">Name A–Z</option>
                            <option value="size">File Size</option>
                          </select>
                        </div>
                      </div>

                      {/* Inline Colors Tweak Panel (for Wallpaper, Themes, Widgets, Icons) */}
                      {supportsColorTweaks && colorsPanelOpen && (
                        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/60 p-4 space-y-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {COLOR_TWEAK_PRESETS.map((p) => (
                                <button
                                  key={p.name}
                                  type="button"
                                  onClick={() => updateCurrentColors({ ...p.patch, preset: p.name })}
                                  className={`px-2.5 py-1 rounded-md border transition-colors ${
                                    currentColorAdjustment.preset === p.name
                                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
                                  }`}
                                >
                                  {p.name}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => updateCurrentColors({ ...DEFAULT_COLOR_ADJUSTMENTS })}
                              className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                            <label className="space-y-1">
                              <div className="flex justify-between text-zinc-500">
                                <span>Brightness</span>
                                <span className="font-mono tabular-nums">{currentColorAdjustment.brightness}%</span>
                              </div>
                              <input
                                type="range"
                                min={50}
                                max={150}
                                value={currentColorAdjustment.brightness}
                                onChange={(e) => updateCurrentColors({ brightness: Number(e.target.value), preset: 'Custom' })}
                                className="w-full accent-zinc-900 dark:accent-zinc-100"
                              />
                            </label>

                            <label className="space-y-1">
                              <div className="flex justify-between text-zinc-500">
                                <span>Contrast</span>
                                <span className="font-mono tabular-nums">{currentColorAdjustment.contrast}%</span>
                              </div>
                              <input
                                type="range"
                                min={50}
                                max={150}
                                value={currentColorAdjustment.contrast}
                                onChange={(e) => updateCurrentColors({ contrast: Number(e.target.value), preset: 'Custom' })}
                                className="w-full accent-zinc-900 dark:accent-zinc-100"
                              />
                            </label>

                            <label className="space-y-1">
                              <div className="flex justify-between text-zinc-500">
                                <span>Saturation</span>
                                <span className="font-mono tabular-nums">{currentColorAdjustment.saturate}%</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={200}
                                value={currentColorAdjustment.saturate}
                                onChange={(e) => updateCurrentColors({ saturate: Number(e.target.value), preset: 'Custom' })}
                                className="w-full accent-zinc-900 dark:accent-zinc-100"
                              />
                            </label>

                            <label className="space-y-1">
                              <div className="flex justify-between text-zinc-500">
                                <span>Hue</span>
                                <span className="font-mono tabular-nums">{currentColorAdjustment.hueRotate}°</span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={360}
                                value={currentColorAdjustment.hueRotate}
                                onChange={(e) => updateCurrentColors({ hueRotate: Number(e.target.value), preset: 'Custom' })}
                                className="w-full accent-zinc-900 dark:accent-zinc-100"
                              />
                            </label>

                            <label className="space-y-1">
                              <div className="flex justify-between text-zinc-500">
                                <span>Tint</span>
                                <span className="font-mono tabular-nums">{Math.round(currentColorAdjustment.tintOpacity * 100)}%</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={currentColorAdjustment.tintColor}
                                  onChange={(e) => updateCurrentColors({ tintColor: e.target.value, preset: 'Custom' })}
                                  className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent p-0 cursor-pointer"
                                  aria-label="Pick tint color"
                                />
                                <input
                                  type="range"
                                  min={0}
                                  max={60}
                                  value={Math.round(currentColorAdjustment.tintOpacity * 100)}
                                  onChange={(e) => updateCurrentColors({ tintOpacity: Number(e.target.value) / 100, preset: 'Custom' })}
                                  className="flex-1 accent-zinc-900 dark:accent-zinc-100"
                                />
                              </div>
                            </label>
                          </div>
                        </div>
                      )}

                      {/* Compact 3-Column Horizontal Grid continuing downward */}
                      {filteredAssets.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 py-14 px-6 text-center space-y-3">
                          <FolderOpen className="w-7 h-7 text-zinc-400 mx-auto" />
                          <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No matching items found
                          </div>
                          <div className="pt-1 flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSearchQuery('')}
                              className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                            >
                              Clear Search
                            </button>
                            <button
                              type="button"
                              onClick={() => setCreateOpen(true)}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)]"
                            >
                              Create
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {filteredAssets.map((asset) => (
                            <AssetCard
                              key={asset.id}
                              asset={asset}
                              viewMode="grid"
                              colorAdjustments={
                                supportsColorTweaks ? currentColorAdjustment : undefined
                              }
                              isFavorite={favorites.includes(asset.id)}
                              isOfflineSaved={downloadedIds.includes(asset.id)}
                              isActiveInGlyph={
                                suiteState.glyph.activeIconPackId === asset.id ||
                                suiteState.glyph.activeFontId === asset.id
                              }
                              isActiveInFluix={
                                suiteState.fluix.activeWallpaperId === asset.id ||
                                suiteState.fluix.activeThemeId === asset.id
                              }
                              onPreview={setPreviewAsset}
                              onToggleFavorite={handleToggleFavorite}
                              onDownloadOffline={handleDownloadOffline}
                              onApplyToSuite={handleApplyToSuite}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {!showCategoryGrid && activeView === 'settings' && (
                    <SettingsView
                      themeMode={themeMode}
                      accent={accent}
                      surfaceTone={surfaceTone}
                      animationSpeed={animationSpeed}
                      onSelectThemeMode={setThemeMode}
                      onSelectAccent={setAccent}
                      onSelectSurfaceTone={setSurfaceTone}
                      onSelectAnimationSpeed={setAnimationSpeed}
                      onOpenView={navigateToView}
                      onOpenSources={() => setSourcesModalOpen(true)}
                    />
                  )}

                  {!showCategoryGrid && activeView === 'collections' && (
                    <CollectionsView
                      collections={collections}
                      assets={allAssets}
                      onCreateCollection={handleCreateCollection}
                      onDeleteCollection={handleDeleteCollection}
                      onOpenCollection={(collectionId) => {
                        setActiveCollectionId(collectionId);
                        setStage('page');
                      }}
                    />
                  )}

                  {!showCategoryGrid && activeView === 'suite' && (
                    <SuiteView
                      assets={allAssets}
                      suiteState={suiteState}
                      onBrowseCategory={(folder) => {
                        if (folder === 'IconPacks') navigateToView('icons');
                        else if (folder === 'Wallpapers') navigateToView('wallpapers');
                        else if (folder === 'Fonts') navigateToView('fonts');
                        else navigateToView('wallpapers');
                      }}
                      onPreviewAsset={setPreviewAsset}
                    />
                  )}

                  {!showCategoryGrid && activeView === 'releases' && (
                    <ReleasesView
                      githubRepo={githubRepo}
                      onUpdateGithubRepo={(repo) => {
                        setGithubRepo(repo);
                        saveGithubRepo(repo);
                      }}
                      customAssets={customAssets}
                      favorites={favorites}
                      collections={collections}
                      onRestoreBackup={handleRestoreBackup}
                    />
                  )}
                </motion.div>
              </main>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lightbox & Inspector Modal */}
        <AssetPreviewModal
          asset={previewAsset}
          collections={collections}
          isFavorite={previewAsset ? favorites.includes(previewAsset.id) : false}
          isOfflineSaved={previewAsset ? downloadedIds.includes(previewAsset.id) : false}
          onClose={() => setPreviewAsset(null)}
          onToggleFavorite={handleToggleFavorite}
          onDownloadOffline={handleDownloadOffline}
          onApplyToSuite={handleApplyToSuite}
          onToggleCollectionAsset={handleToggleCollectionAsset}
          onDeleteImported={handleDeleteImported}
        />

        {/* Create Asset Studio Modal */}
        <CreateAssetModal
          open={createOpen}
          defaultCategory={activeCategoryFromView ?? 'wallpapers'}
          galleryImages={allAssets}
          onClose={() => setCreateOpen(false)}
          onCreateAssets={handleCreateAssets}
        />

        {/* Rooted Theme Apps & Websites Modal */}
        <ThemeSourcesModal
          open={sourcesModalOpen}
          enabledSources={enabledSources}
          feedQuery={feedQuery}
          isSyncing={syncingSources}
          rootedCount={rootedAssets.length}
          onClose={() => setSourcesModalOpen(false)}
          onSyncFeeds={handleSyncFeeds}
          onAddExtractedAssets={handleAddExtractedAssets}
        />

        {/* Subtle Non-Blocking Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={animationSpeed === 'off' ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: pageTransitionDuration }}
              className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 text-xs font-medium shadow-xl"
              role="status"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
