import { ReleaseNote } from './types';

export const APP_VERSION = '1.4.0';
export const DEFAULT_GITHUB_REPO = 'prism-suite/prism';

export const BUILTIN_RELEASES: ReleaseNote[] = [
  {
    version: '1.4.0',
    date: '2026-12-01',
    title: 'Suite Bridge & Zip Pack Engine',
    channel: 'stable',
    isCurrent: true,
    highlights: [
      'Direct one-tap handoff bridge to Glyph (icon packs & fonts) and Fluix (wallpapers & themes)',
      'Client-side ZIP archive parser for importing custom SVG icon packs and image bundles',
      'IndexedDB offline asset caching with portable JSON library backup export and restore',
      'Automated GitHub Actions workflow for typecheck, Vite build, and tagged release zips',
    ],
  },
  {
    version: '1.3.2',
    date: '2026-11-14',
    title: 'Interactive Specimens & Theme Surface Preview',
    channel: 'stable',
    highlights: [
      'Live typography specimen tester with custom copy, weight, and scale sliders',
      'Fluix miniature UI preview inside the theme lightbox with one-click CSS variable export',
      'Refined monochrome light and dark palettes with selectable suite accent colors',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-10-22',
    title: 'Organized Library Folders & Collections',
    channel: 'stable',
    highlights: [
      'Structured directory browsing for IconPacks/, Wallpapers/, Themes/, Fonts/, and Imports/',
      'Custom user collections with multi-asset organization and favorites filtering',
      'Keyboard-navigable gallery lightbox with stroke-width inspection for SVG icon sets',
    ],
  },
];
