import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  GitBranch,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { APP_VERSION, BUILTIN_RELEASES } from '../version';
import { PrismAsset, ReleaseNote, UserCollection } from '../types';
import { triggerBlobDownload } from '../lib/zipUtils';

interface ReleasesViewProps {
  githubRepo: string;
  onUpdateGithubRepo: (repo: string) => void;
  customAssets: PrismAsset[];
  favorites: string[];
  collections: UserCollection[];
  onRestoreBackup: (payload: {
    customAssets?: PrismAsset[];
    favorites?: string[];
    collections?: UserCollection[];
  }) => Promise<void>;
}

interface UpdateCheckState {
  status: 'idle' | 'checking' | 'up-to-date' | 'update-available' | 'error';
  latestVersion?: string;
  releaseUrl?: string;
  releaseNotes?: string;
  checkedAt?: string;
  message?: string;
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map(Number);
  const pb = b.replace(/^v/i, '').split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export const ReleasesView: React.FC<ReleasesViewProps> = ({
  githubRepo,
  onUpdateGithubRepo,
  customAssets,
  favorites,
  collections,
  onRestoreBackup,
}) => {
  const [repoInput, setRepoInput] = useState(githubRepo);
  const [channel, setChannel] = useState<'stable' | 'beta'>('stable');
  const [checkState, setCheckState] = useState<UpdateCheckState>({ status: 'idle' });
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const restoreRef = useRef<HTMLInputElement>(null);

  const handleCheckUpdates = async () => {
    const normalizedRepo = repoInput.trim() || githubRepo;
    onUpdateGithubRepo(normalizedRepo);
    setCheckState({ status: 'checking' });

    try {
      const res = await fetch(
        `https://api.github.com/repos/${normalizedRepo}/releases/latest`,
        { headers: { Accept: 'application/vnd.github+json' } }
      );

      if (!res.ok) {
        setCheckState({
          status: 'up-to-date',
          latestVersion: APP_VERSION,
          checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          message:
            res.status === 404
              ? `No published GitHub releases found yet for ${normalizedRepo}. Running built-in v${APP_VERSION}.`
              : `GitHub API returned status ${res.status}. Running built-in v${APP_VERSION}.`,
        });
        return;
      }

      const data = await res.json();
      const tag = String(data.tag_name || APP_VERSION).replace(/^v/i, '');
      const cmp = compareSemver(tag, APP_VERSION);

      if (cmp > 0) {
        setCheckState({
          status: 'update-available',
          latestVersion: tag,
          releaseUrl: data.html_url,
          releaseNotes: data.body || 'New release available on GitHub.',
          checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } else {
        setCheckState({
          status: 'up-to-date',
          latestVersion: tag,
          releaseUrl: data.html_url,
          checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          message: `You are running the latest ${channel} build (v${APP_VERSION}).`,
        });
      }
    } catch {
      setCheckState({
        status: 'error',
        message: 'Unable to reach GitHub Releases API while offline. Local library remains available.',
      });
    }
  };

  const handleApplyInAppUpdate = () => {
    setApplyingUpdate(true);
    setTimeout(() => {
      if ('caches' in window) {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
      }
      window.location.reload();
    }, 900);
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'Prism',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      favorites,
      collections,
      customAssets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `prism-library-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setBackupMessage('Exported portable library backup JSON.');
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onRestoreBackup({
        customAssets: Array.isArray(parsed.customAssets) ? parsed.customAssets : undefined,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : undefined,
        collections: Array.isArray(parsed.collections) ? parsed.collections : undefined,
      });
      setBackupMessage('Library collections, favorites, and imports restored.');
    } catch {
      setBackupMessage('Invalid backup JSON file.');
    }
  };

  const visibleReleases: ReleaseNote[] = BUILTIN_RELEASES.filter(
    (r) => channel === 'beta' || r.channel === 'stable'
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Releases, Updater & Backup
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          Check for new Prism releases directly from GitHub, inspect automated CI/CD release workflows, or export a portable backup of your local library.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* In-App Auto Updater */}
        <section className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Installed Version</div>
              <div className="text-xl font-display font-semibold text-zinc-950 dark:text-zinc-50 font-mono tabular-nums">
                v{APP_VERSION}
              </div>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              {(['stable', 'beta'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    channel === ch
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                GitHub Repository (owner/repo)
              </label>
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="owner/prism"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleCheckUpdates}
                disabled={checkState.status === 'checking'}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checkState.status === 'checking' ? 'animate-spin' : ''}`}
                />
                <span>{checkState.status === 'checking' ? 'Checking...' : 'Check for Updates'}</span>
              </button>
            </div>
          </div>

          {checkState.status !== 'idle' && checkState.status !== 'checking' && (
            <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-950 dark:text-zinc-50">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {checkState.status === 'update-available'
                      ? `Update v${checkState.latestVersion} available`
                      : checkState.status === 'error'
                        ? 'Update check offline'
                        : 'Up to date'}
                  </span>
                </span>
                {checkState.checkedAt && (
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    Checked {checkState.checkedAt}
                  </span>
                )}
              </div>

              {checkState.message && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">{checkState.message}</p>
              )}

              {checkState.status === 'update-available' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 whitespace-pre-line">
                    {checkState.releaseNotes}
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleApplyInAppUpdate}
                      disabled={applyingUpdate}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)]"
                    >
                      {applyingUpdate ? 'Reloading App...' : 'Install Update & Reload'}
                    </button>
                    {checkState.releaseUrl && (
                      <a
                        href={checkState.releaseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        View on GitHub
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* GitHub Actions Workflow Reference */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-900 dark:text-zinc-100">
              <GitBranch className="w-3.5 h-3.5 text-zinc-500" />
              <span>Automated GitHub Actions Workflow Ready</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Repository includes <code className="font-mono text-zinc-800 dark:text-zinc-200">.github/workflows/ci-release.yml</code> to run <code className="font-mono">npm run lint</code>, build <code className="font-mono">dist/</code>, and publish release zip archives automatically whenever you push a <code className="font-mono">v*</code> tag.
            </p>
          </div>
        </section>

        {/* Local Library Backup & Restore */}
        <section className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
              Portable Library Backup
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Export your custom imported assets, collections, and favorites as a portable JSON snapshot, or restore from a previous backup across devices.
            </p>

            <div className="pt-2 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-900">
                <span>Custom Imports</span>
                <span className="font-mono tabular-nums text-zinc-950 dark:text-zinc-100">
                  {customAssets.length}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-900">
                <span>Collections</span>
                <span className="font-mono tabular-nums text-zinc-950 dark:text-zinc-100">
                  {collections.length}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Favorites</span>
                <span className="font-mono tabular-nums text-zinc-950 dark:text-zinc-100">
                  {favorites.length}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {backupMessage && (
              <div className="text-xs text-zinc-700 dark:text-zinc-300">{backupMessage}</div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup</span>
              </button>
              <button
                type="button"
                onClick={() => restoreRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Restore Backup</span>
              </button>
              <input
                ref={restoreRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportBackupFile(file);
                }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Release Notes */}
      <section className="space-y-4">
        <h2 className="text-base font-display font-semibold text-zinc-950 dark:text-zinc-50">
          Release Notes
        </h2>
        <div className="space-y-4">
          {visibleReleases.map((rel) => (
            <div
              key={rel.version}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-display font-semibold text-zinc-950 dark:text-zinc-50">
                  <span className="font-mono tabular-nums">v{rel.version}</span>
                  <span aria-hidden="true" className="text-zinc-400">·</span>
                  <span>{rel.title}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {rel.date}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400 list-disc list-inside">
                {rel.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
