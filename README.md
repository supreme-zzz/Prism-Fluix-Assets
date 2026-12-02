# Prism

**Prism** is the central creative asset library and content hub for the creative suite, connecting directly to **Glyph** (icons & typography) and **Fluix** (wallpapers & themes).

## Features

- **Curated Gallery & Folder Hierarchy**: Browse assets across `IconPacks/`, `Wallpapers/`, `Themes/`, and `Fonts/`, or organize items into custom collections.
- **Interactive Previews**: Inspect every vector glyph in an icon pack, preview live theme surface tokens, test font specimens with custom copy, and view full-resolution wallpapers before downloading.
- **Local Offline Persistence**: Download assets to local browser storage (IndexedDB + localStorage) or export full `.zip` packs and JSON library backups.
- **Custom Asset & Archive Import**: Drag and drop PNG, JPG, WebP, SVG, or `.zip` icon/wallpaper packs to parse and add them directly to your library.
- **One-Tap Suite Integration**: Send icon packs and fonts directly to **Glyph**, or apply wallpapers and themes directly to **Fluix** via the built-in suite bridge (`BroadcastChannel` + local handoff manifests).
- **In-App Release Updater**: Check for new releases from your GitHub repository directly inside the app.

## Local Development

```bash
npm install
npm run dev
```

## GitHub Actions & Releases

Push to `main` to run automated TypeScript checks and production builds via `.github/workflows/ci-release.yml`. Tag a release (`git tag v1.4.1 && git push origin v1.4.1`) to automatically package and publish a GitHub Release archive.
