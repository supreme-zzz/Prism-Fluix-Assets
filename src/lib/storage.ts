import {
  AccentColorId,
  AnimationSpeed,
  PrismAsset,
  RootedSourceId,
  SuiteState,
  SurfaceTone,
  UserCollection,
} from '../types';
import { DEFAULT_COLLECTIONS } from '../data/catalog';
import { DEFAULT_GITHUB_REPO } from '../version';

const DB_NAME = 'prism_asset_library_v1';
const DB_VERSION = 1;
const STORE_CUSTOM_ASSETS = 'custom_assets';
const STORE_OFFLINE_BLOBS = 'offline_assets';

const LS_FAVORITES = 'prism_favorites_v1';
const LS_DOWNLOADED_IDS = 'prism_downloaded_ids_v1';
const LS_COLLECTIONS = 'prism_collections_v1';
const LS_THEME_MODE = 'prism_theme_mode_v1';
const LS_ACCENT = 'prism_accent_v1';
const LS_ANIMATION_SPEED = 'prism_animation_speed_v1';
const LS_SURFACE_TONE = 'prism_surface_tone_v1';
const LS_GITHUB_REPO = 'prism_github_repo_v1';
const LS_SUITE_STATE = 'prism_suite_state_v1';
const LS_ENABLED_SOURCES = 'prism_enabled_sources_v1';

export const DEFAULT_ENABLED_SOURCES: RootedSourceId[] = [
  'wallhaven',
  'iconify',
  'github-themes',
  'reddit',
  'google-fonts',
];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CUSTOM_ASSETS)) {
        db.createObjectStore(STORE_CUSTOM_ASSETS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OFFLINE_BLOBS)) {
        db.createObjectStore(STORE_OFFLINE_BLOBS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCustomAssets(): Promise<PrismAsset[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CUSTOM_ASSETS, 'readonly');
      const store = tx.objectStore(STORE_CUSTOM_ASSETS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as PrismAsset[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomAsset(asset: PrismAsset): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CUSTOM_ASSETS, 'readwrite');
    tx.objectStore(STORE_CUSTOM_ASSETS).put(asset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCustomAsset(assetId: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_CUSTOM_ASSETS, STORE_OFFLINE_BLOBS], 'readwrite');
    tx.objectStore(STORE_CUSTOM_ASSETS).delete(assetId);
    tx.objectStore(STORE_OFFLINE_BLOBS).delete(assetId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface OfflineAssetRecord {
  id: string;
  savedAt: string;
  sizeBytes: number;
  dataUrl?: string;
  serializedPayload?: string;
}

export async function saveOfflineAssetRecord(record: OfflineAssetRecord): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OFFLINE_BLOBS, 'readwrite');
    tx.objectStore(STORE_OFFLINE_BLOBS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeOfflineAssetRecord(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OFFLINE_BLOBS, 'readwrite');
    tx.objectStore(STORE_OFFLINE_BLOBS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(LS_FAVORITES);
    return raw ? (JSON.parse(raw) as string[]) : ['wall-alabaster-prism', 'icons-kinetix-mono'];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  localStorage.setItem(LS_FAVORITES, JSON.stringify(ids));
}

export function loadDownloadedIds(): string[] {
  try {
    const raw = localStorage.getItem(LS_DOWNLOADED_IDS);
    return raw ? (JSON.parse(raw) as string[]) : ['icons-kinetix-mono', 'theme-nordic-slate'];
  } catch {
    return [];
  }
}

export function saveDownloadedIds(ids: string[]): void {
  localStorage.setItem(LS_DOWNLOADED_IDS, JSON.stringify(ids));
}

export function loadCollections(): UserCollection[] {
  try {
    const raw = localStorage.getItem(LS_COLLECTIONS);
    return raw ? (JSON.parse(raw) as UserCollection[]) : DEFAULT_COLLECTIONS;
  } catch {
    return DEFAULT_COLLECTIONS;
  }
}

export function saveCollections(collections: UserCollection[]): void {
  localStorage.setItem(LS_COLLECTIONS, JSON.stringify(collections));
}

export function loadThemeMode(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(LS_THEME_MODE);
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: 'light' | 'dark'): void {
  localStorage.setItem(LS_THEME_MODE, mode);
}

export function loadAccent(): AccentColorId {
  try {
    const stored = localStorage.getItem(LS_ACCENT) as AccentColorId | null;
    return stored || 'monochrome';
  } catch {
    return 'monochrome';
  }
}

export function saveAccent(accent: AccentColorId): void {
  localStorage.setItem(LS_ACCENT, accent);
}

export function loadAnimationSpeed(): AnimationSpeed {
  try {
    const stored = localStorage.getItem(LS_ANIMATION_SPEED) as AnimationSpeed | null;
    if (stored === 'smooth' || stored === 'snappy' || stored === 'off') return stored;
    return 'smooth';
  } catch {
    return 'smooth';
  }
}

export function saveAnimationSpeed(speed: AnimationSpeed): void {
  localStorage.setItem(LS_ANIMATION_SPEED, speed);
}

export function loadSurfaceTone(): SurfaceTone {
  try {
    const stored = localStorage.getItem(LS_SURFACE_TONE) as SurfaceTone | null;
    if (stored === 'neutral' || stored === 'slate' || stored === 'contrast') return stored;
    return 'neutral';
  } catch {
    return 'neutral';
  }
}

export function saveSurfaceTone(tone: SurfaceTone): void {
  localStorage.setItem(LS_SURFACE_TONE, tone);
}

export function loadGithubRepo(): string {
  try {
    return localStorage.getItem(LS_GITHUB_REPO) || DEFAULT_GITHUB_REPO;
  } catch {
    return DEFAULT_GITHUB_REPO;
  }
}

export function saveGithubRepo(repo: string): void {
  localStorage.setItem(LS_GITHUB_REPO, repo.trim() || DEFAULT_GITHUB_REPO);
}

export const INITIAL_SUITE_STATE: SuiteState = {
  glyph: {
    activeIconPackId: 'icons-kinetix-mono',
    activeFontId: 'font-plus-jakarta',
    lastUpdated: null,
  },
  fluix: {
    activeWallpaperId: 'wall-alabaster-prism',
    activeThemeId: 'theme-nordic-slate',
    lastUpdated: null,
  },
  history: [],
};

export function loadSuiteState(): SuiteState {
  try {
    const raw = localStorage.getItem(LS_SUITE_STATE);
    return raw ? (JSON.parse(raw) as SuiteState) : INITIAL_SUITE_STATE;
  } catch {
    return INITIAL_SUITE_STATE;
  }
}

export function saveSuiteState(state: SuiteState): void {
  localStorage.setItem(LS_SUITE_STATE, JSON.stringify(state));
}

export function loadEnabledSources(): RootedSourceId[] {
  try {
    const raw = localStorage.getItem(LS_ENABLED_SOURCES);
    if (!raw) return DEFAULT_ENABLED_SOURCES;
    const parsed = JSON.parse(raw) as RootedSourceId[];
    return Array.isArray(parsed) ? parsed : DEFAULT_ENABLED_SOURCES;
  } catch {
    return DEFAULT_ENABLED_SOURCES;
  }
}

export function saveEnabledSources(sources: RootedSourceId[]): void {
  localStorage.setItem(LS_ENABLED_SOURCES, JSON.stringify(sources));
}
