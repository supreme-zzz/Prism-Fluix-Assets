import React, { useState } from 'react';
import { ArrowRight, FolderPlus, Trash2 } from 'lucide-react';
import { PrismAsset, UserCollection } from '../types';

interface CollectionsViewProps {
  collections: UserCollection[];
  assets: PrismAsset[];
  onCreateCollection: (name: string, description: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onOpenCollection: (collectionId: string) => void;
}

export const CollectionsView: React.FC<CollectionsViewProps> = ({
  collections,
  assets,
  onCreateCollection,
  onDeleteCollection,
  onOpenCollection,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateCollection(name.trim(), description.trim() || 'Curated suite asset collection.');
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Collections
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          Group icon packs, wallpapers, themes, and typefaces into focused project kits ready for Glyph and Fluix.
        </p>
      </div>

      {/* Create Collection Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Collection Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dark Minimal Setup"
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes for this visual kit"
            className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create Collection</span>
          </button>
        </div>
      </form>

      {/* Collection Cards */}
      {collections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 py-14 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No collections created yet. Create your first kit above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {collections.map((col) => {
            const colAssets = assets.filter((a) => col.assetIds.includes(a.id));
            return (
              <article
                key={col.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-display font-semibold text-zinc-950 dark:text-zinc-50">
                        {col.name}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {col.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCollection(col.id)}
                      aria-label={`Delete ${col.name}`}
                      className="p-2 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mini Thumbnail Strip */}
                  <div className="mt-5 grid grid-cols-4 gap-2">
                    {Array.from({ length: 4 }).map((_, idx) => {
                      const item = colAssets[idx];
                      return (
                        <div
                          key={idx}
                          className="aspect-[4/3] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 overflow-hidden flex items-center justify-center text-[10px] font-mono text-zinc-400"
                        >
                          {item?.previewImage ? (
                            <img
                              src={item.previewImage}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : item ? (
                            <span className="px-1 truncate">{item.title}</span>
                          ) : (
                            <span>—</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                    {colAssets.length} {colAssets.length === 1 ? 'asset' : 'assets'} · {col.folderName}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCollection(col.id)}
                    className="inline-flex items-center gap-1.5 font-medium text-zinc-950 dark:text-zinc-50 hover:underline"
                  >
                    <span>Open Folder</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
