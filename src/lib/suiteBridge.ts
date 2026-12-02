import { PrismAsset, SuiteHandoffRecord, SuiteState } from '../types';

const CHANNEL_NAME = 'prism_suite_bridge';

export interface SuiteApplyResult {
  target: 'glyph' | 'fluix';
  record: SuiteHandoffRecord;
  nextState: SuiteState;
}

export function applyAssetToSuite(
  asset: PrismAsset,
  explicitTarget: 'glyph' | 'fluix',
  currentState: SuiteState
): SuiteApplyResult {
  const now = new Date().toISOString();

  let payloadSummary = '';
  if (explicitTarget === 'glyph') {
    payloadSummary =
      asset.category === 'icon-packs'
        ? `Synced ${asset.icons?.length ?? 0} SVG glyphs (${asset.format}) to Glyph Icon Registry`
        : `Registered ${asset.title} (${asset.format}) as active Glyph UI typeface`;
  } else {
    payloadSummary =
      asset.category === 'themes'
        ? `Injected ${asset.themeTokens?.mode ?? 'dark'} palette tokens to Fluix Shell`
        : asset.category === 'widgets'
          ? `Pinned ${asset.title} (${asset.widgetSpec?.sizeLabel ?? '2×2'}) widget to Fluix Canvas`
          : asset.category === 'fonts'
            ? `Bound ${asset.title} typography kit to Fluix Desktop`
            : `Set ${asset.title} (${asset.dimensions ?? asset.format}) as Fluix Canvas Wallpaper`;
  }

  const record: SuiteHandoffRecord = {
    id: `handoff-${Date.now()}`,
    target: explicitTarget,
    assetId: asset.id,
    assetTitle: asset.title,
    category: asset.category,
    appliedAt: now,
    payloadSummary,
  };

  const nextState: SuiteState = {
    glyph: {
      ...currentState.glyph,
      ...(explicitTarget === 'glyph' && asset.category === 'icon-packs' ? { activeIconPackId: asset.id } : {}),
      ...(explicitTarget === 'glyph' && asset.category === 'fonts' ? { activeFontId: asset.id } : {}),
      ...(explicitTarget === 'glyph' ? { lastUpdated: now } : {}),
    },
    fluix: {
      ...currentState.fluix,
      ...(explicitTarget === 'fluix' && asset.category === 'wallpapers' ? { activeWallpaperId: asset.id } : {}),
      ...(explicitTarget === 'fluix' && asset.category === 'themes' ? { activeThemeId: asset.id } : {}),
      ...(explicitTarget === 'fluix' ? { lastUpdated: now } : {}),
    },
    history: [record, ...currentState.history].slice(0, 20),
  };

  const packet = {
    source: 'prism',
    target: explicitTarget,
    timestamp: now,
    asset: {
      id: asset.id,
      title: asset.title,
      category: asset.category,
      folder: asset.folder,
      format: asset.format,
      themeTokens: asset.themeTokens,
      fontSpec: asset.fontSpec,
      iconCount: asset.icons?.length,
    },
  };

  // Dispatch across browser BroadcastChannel for live sibling suite tabs
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(packet);
      channel.close();
    }
  } catch {
    // Ignore channel errors in restricted contexts
  }

  // Persist handoff packet for suite polling & dispatch DOM custom event
  try {
    localStorage.setItem(`prism_${explicitTarget}_handoff_latest`, JSON.stringify(packet));
    window.dispatchEvent(new CustomEvent('prism:suite-apply', { detail: packet }));
  } catch {
    // Ignore storage quota errors
  }

  return { target: explicitTarget, record, nextState };
}
