import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { WidgetSpec } from '../types';

interface WidgetPreviewRendererProps {
  spec: WidgetSpec;
  title: string;
  fallbackImage?: string;
  compact?: boolean;
}

export const WidgetPreviewRenderer: React.FC<WidgetPreviewRendererProps> = ({
  spec,
  title,
  fallbackImage,
  compact = false,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const imgSrc = spec.imageUrl || fallbackImage;

  const footprintClass =
    spec.footprint === '2x2'
      ? 'aspect-square h-full max-h-full w-auto mx-auto'
      : spec.footprint === '4x2'
        ? 'aspect-[2/1] w-full'
        : 'aspect-[4/1] w-full';

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const secondsAngle = now.getSeconds() * 6;

  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 ${
        compact ? 'p-1.5' : 'p-3'
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-xl border border-zinc-300/70 dark:border-zinc-700/70 shadow-sm ${footprintClass}`}
      >
        {imgSrc && (
          <motion.img
            src={imgSrc}
            alt={title}
            referrerPolicy="no-referrer"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="w-full h-full object-cover object-center"
          />
        )}

        {/* Scrim for high-contrast typography */}
        <div
          className={`absolute inset-0 ${
            spec.kind === 'prism-clock' || spec.kind === 'paper-solar'
              ? 'bg-gradient-to-t from-black/55 via-black/15 to-transparent'
              : 'bg-gradient-to-t from-black/75 via-black/25 to-black/10'
          }`}
        />

        {/* Footprint corner tag */}
        {!compact && (
          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/55 backdrop-blur-xs text-[9px] font-mono text-white/90">
            {spec.sizeLabel}
          </span>
        )}

        {/* Dynamic Aesthetic Overlay per Widget Kind */}
        {spec.kind === 'prism-clock' && (
          <div className="absolute inset-0 p-2.5 flex flex-col justify-between text-white">
            <span className="text-[9px] font-mono tracking-wider opacity-80">
              {spec.previewValues.label || 'LOCAL'}
            </span>
            <div>
              <div className="text-lg sm:text-xl font-display font-semibold tabular-nums leading-none">
                {formattedTime}
              </div>
            </div>
          </div>
        )}

        {spec.kind === 'obsidian-dial' && (
          <div className="absolute inset-0 p-2.5 flex flex-col justify-between text-white">
            <div className="w-6 h-6 rounded-full border border-white/40 relative flex items-center justify-center">
              <div
                className="absolute w-[1.5px] h-2 bg-white origin-bottom"
                style={{ bottom: '50%', transform: `rotate(${secondsAngle}deg)` }}
              />
            </div>
            <div>
              <div className="text-base sm:text-lg font-display font-semibold tabular-nums leading-none">
                {spec.previewValues.temp || '14°'}
              </div>
              {!compact && (
                <div className="text-[10px] text-white/75 mt-0.5">
                  {spec.previewValues.city || 'Clear Night'}
                </div>
              )}
            </div>
          </div>
        )}

        {spec.kind === 'dune-date' && (
          <div className="absolute inset-0 p-3 flex items-end justify-between text-white">
            <div>
              <div className="text-[9px] font-mono tracking-widest opacity-80">
                {now.toLocaleDateString([], { month: 'short' }).toUpperCase()}
              </div>
              <div className="text-xl font-display font-semibold tabular-nums leading-none">
                {String(now.getDate()).padStart(2, '0')}
              </div>
            </div>
            {!compact && (
              <div className="text-[10px] font-medium text-white/85">
                {now.toLocaleDateString([], { weekday: 'long' })}
              </div>
            )}
          </div>
        )}

        {spec.kind === 'studio-pulse' && (
          <div className="absolute inset-0 p-3 flex items-end justify-between gap-2 text-white">
            <div className="min-w-0">
              <div className="text-xs font-display font-semibold truncate">
                {spec.previewValues.track || 'Glass & Refraction'}
              </div>
              {!compact && (
                <div className="text-[10px] text-white/75 truncate">
                  {spec.previewValues.artist || 'Studio Session'}
                </div>
              )}
            </div>
            <div className="flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
              {[0.4, 0.9, 0.6, 1, 0.5].map((h, idx) => (
                <motion.span
                  key={idx}
                  animate={{ scaleY: [h, 0.35, h] }}
                  transition={{
                    duration: 1.1 + idx * 0.15,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{ originY: 1 }}
                  className="w-0.5 h-full bg-white rounded-full"
                />
              ))}
            </div>
          </div>
        )}

        {(spec.kind === 'monolith-strip' || spec.kind === 'paper-solar' || spec.kind === 'custom-image') && (
          <div className="absolute inset-0 px-3 py-2 flex items-center justify-between text-white">
            <span className="text-[11px] font-display font-medium truncate">
              {spec.kind === 'custom-image' ? title : spec.previewValues.phrase || spec.previewValues.phase || title}
            </span>
            <span className="text-xs font-mono tabular-nums shrink-0">
              {formattedTime}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
