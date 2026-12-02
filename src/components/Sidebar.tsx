import React from 'react';
import {
  Folder,
  FolderHeart,
  HardDriveDownload,
  Heart,
  Image,
  Layers,
  LayoutGrid,
  Palette,
  RefreshCw,
  Settings,
  Shapes,
  Type,
  UploadCloud,
  X,
} from 'lucide-react';
import { AppView, UserCollection } from '../types';

interface SidebarProps {
  activeView: AppView;
  activeFolder: string;
  onlyFavorites: boolean;
  onlySavedOffline: boolean;
  collections: UserCollection[];
  categoryCounts: Record<string, number>;
  favoritesCount: number;
  offlineCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: AppView) => void;
  onSelectFolder: (folder: string) => void;
  onToggleFavoritesFilter: () => void;
  onToggleOfflineFilter: () => void;
}

const MENU_NAV: {
  view: AppView;
  label: string;
  countKey?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { view: 'discover', label: 'All Assets', countKey: 'All', icon: Layers },
  { view: 'wallpapers', label: 'Wallpaper', countKey: 'wallpapers', icon: Image },
  { view: 'themes', label: 'Themes', countKey: 'themes', icon: Palette },
  { view: 'widgets', label: 'Widgets', countKey: 'widgets', icon: LayoutGrid },
  { view: 'fonts', label: 'Fonts', countKey: 'fonts', icon: Type },
  { view: 'icons', label: 'Icons', countKey: 'icon-packs', icon: Shapes },
  { view: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  activeFolder,
  onlyFavorites,
  onlySavedOffline,
  collections,
  categoryCounts,
  favoritesCount,
  offlineCount,
  mobileOpen,
  onCloseMobile,
  onSelectView,
  onSelectFolder,
  onToggleFavoritesFilter,
  onToggleOfflineFilter,
}) => {
  const navContent = (
    <div className="h-full flex flex-col justify-between py-6 px-4 select-none">
      <div className="space-y-8 overflow-y-auto pr-1">
        {/* Main Menu */}
        <div>
          <div className="px-2.5 mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Main Menu
          </div>
          <div className="space-y-0.5">
            {MENU_NAV.map((entry) => {
              const Icon = entry.icon;
              const isSelected =
                !onlyFavorites &&
                !onlySavedOffline &&
                !activeFolder.startsWith('col:') &&
                activeFolder !== 'Imports' &&
                activeView === entry.view;
              const count = entry.countKey ? categoryCounts[entry.countKey] ?? 0 : undefined;

              return (
                <button
                  key={entry.view}
                  type="button"
                  onClick={() => {
                    onSelectView(entry.view);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                    isSelected
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                    <span className="truncate">{entry.label}</span>
                  </span>
                  {count !== undefined && (
                    <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Local Library */}
        <div>
          <div className="px-2.5 mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Local Library
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectFolder('Imports');
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                activeFolder === 'Imports' && !onlyFavorites && !onlySavedOffline
                  ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <UploadCloud className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                <span className="truncate">Imports/</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                {categoryCounts.Imports ?? 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleOfflineFilter();
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                onlySavedOffline
                  ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <HardDriveDownload className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                <span className="truncate">Saved Offline</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                {offlineCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleFavoritesFilter();
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                onlyFavorites
                  ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Heart className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
                <span className="truncate">Favorites</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                {favoritesCount}
              </span>
            </button>
          </div>
        </div>

        {/* Collections */}
        <div>
          <div className="px-2.5 mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Collections</span>
            <button
              type="button"
              onClick={() => {
                onSelectView('collections');
                onCloseMobile();
              }}
              className="text-xs text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
            >
              Manage
            </button>
          </div>
          <div className="space-y-0.5">
            {collections.map((col) => {
              const isSelected = activeFolder === `col:${col.id}`;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    onSelectFolder(`col:${col.id}`);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                    isSelected
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {isSelected ? (
                      <FolderHeart className="w-4 h-4 shrink-0 text-zinc-900 dark:text-zinc-100" />
                    ) : (
                      <Folder className="w-4 h-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                    )}
                    <span className="truncate">{col.name}</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                    {col.assetIds.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Suite & Releases Footer Links */}
      <div className="pt-4 mt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectView('suite');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors ${
            activeView === 'suite'
              ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>Glyph &amp; Fluix Bridge</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectView('releases');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors ${
            activeView === 'releases'
              ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 font-medium'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          <span>Updates &amp; Backup</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 z-10 flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
              <span className="font-display font-semibold text-zinc-950 dark:text-zinc-50">
                Menu
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100"
                aria-label="Close navigation drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </aside>
        </div>
      )}
    </>
  );
};
