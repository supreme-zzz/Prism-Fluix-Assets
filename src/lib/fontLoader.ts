const loadedUrls = new Set<string>();

export function ensureFontLoaded(family?: string, cssImportUrl?: string): void {
  if (!family && !cssImportUrl) return;
  const href =
    cssImportUrl ||
    `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family!)}:wght@400;500;600;700&display=swap`;

  if (loadedUrls.has(href)) return;
  loadedUrls.add(href);

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}
