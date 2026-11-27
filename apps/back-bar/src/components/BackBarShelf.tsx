/**
 * Bespoke SVG Centrepiece: The Back-Bar Shelf.
 * Three lit glass shelves with warm under-shelf glow, per-kind bottle silhouettes,
 * live liquid levels, brass par ticks, actual-pour ghost lines, dry-before-close tags,
 * mirror timeline scrubber, and a bar-top bartender & queue strip.
 */
import { useId, useMemo } from 'react';

import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import type { ProductKind } from '../model';
import { formatClock, type PlanSummary, type ProductLiveMetrics } from '../domain/rules';

export type BackBarLens = 'remaining' | 'par' | 'cost' | 'kind' | 'burn';

interface BackBarShelfProps {
  summary: PlanSummary;
  lens: BackBarLens;
  viewRole: 'manager' | 'bartender';
  scrubHour: number;
  onScrubHour: (h: number) => void;
  focusedProductId: string | null;
  onFocusProduct: (id: string | null) => void;
}

const KIND_LABELS: Record<ProductKind, string> = {
  beer: 'Beer',
  wine: 'Wine',
  sparkling: 'Sparkling',
  spirit: 'Spirit',
  mixer: 'Mixer',
  soft: 'Soft',
  water: 'Water',
};

function bottlePath(kind: ProductKind): { outline: string; interior: string; cap: string; spout?: string; punt?: string } {
  switch (kind) {
    case 'beer':
      return {
        outline: 'M 22 10 L 28 10 L 29 28 L 36 40 L 36 86 Q 36 90 32 90 L 18 90 Q 14 90 14 86 L 14 40 L 21 28 Z',
        interior: 'M 15.5 41 L 21.8 29 L 28.2 29 L 34.5 41 L 34.5 85.5 Q 34.5 88.5 31.5 88.5 L 18.5 88.5 Q 15.5 88.5 15.5 85.5 Z',
        cap: 'M 21 7 L 29 7 L 29 11 L 21 11 Z',
      };
    case 'wine':
      return {
        outline: 'M 21 8 L 29 8 L 29 26 Q 37 33 37 44 L 37 87 Q 37 90 33 90 L 17 90 Q 13 90 13 87 L 13 44 Q 13 33 21 26 Z',
        interior: 'M 14.5 44 Q 14.5 34.5 22 27.5 L 28 27.5 Q 35.5 34.5 35.5 44 L 35.5 86 Q 35.5 88.5 32.5 88.5 L 17.5 88.5 Q 14.5 88.5 14.5 86 Z',
        cap: 'M 20.5 7 L 29.5 7 L 29.5 16 L 20.5 16 Z',
        punt: 'M 19 89 Q 25 81 31 89',
      };
    case 'sparkling':
      return {
        outline: 'M 21 6 L 29 6 L 30 24 Q 38 35 38 50 L 38 87 Q 38 90 34 90 L 16 90 Q 12 90 12 87 L 12 50 Q 12 35 20 24 Z',
        interior: 'M 13.5 50 Q 13.5 36.5 21.2 25.5 L 28.8 25.5 Q 36.5 36.5 36.5 50 L 36.5 86 Q 36.5 88.5 33.5 88.5 L 16.5 88.5 Q 13.5 88.5 13.5 86 Z',
        cap: 'M 20 5 L 30 5 L 30.5 19 L 19.5 19 Z',
        punt: 'M 18 89 Q 25 80 32 89',
      };
    case 'spirit':
      return {
        outline: 'M 21 16 L 29 16 L 29 28 L 38 32 L 38 86 Q 38 90 34 90 L 16 90 Q 12 90 12 86 L 12 32 L 21 28 Z',
        interior: 'M 13.5 33.5 L 21.8 29.5 L 28.2 29.5 L 36.5 33.5 L 36.5 85.5 Q 36.5 88.5 33.5 88.5 L 16.5 88.5 Q 13.5 88.5 13.5 85.5 Z',
        cap: 'M 20 14 L 30 14 L 30 18 L 20 18 Z',
        spout: 'M 25 14 L 25 5 L 31 2',
      };
    case 'mixer':
      return {
        outline: 'M 22 14 L 28 14 L 29 28 L 35 36 L 35 87 Q 35 90 32 90 L 18 90 Q 15 90 15 87 L 15 36 L 21 28 Z',
        interior: 'M 16.5 37 L 22 29.5 L 28 29.5 L 33.5 37 L 33.5 86 Q 33.5 88.5 31.5 88.5 L 18.5 88.5 Q 16.5 88.5 16.5 86 Z',
        cap: 'M 21.5 11 L 28.5 11 L 28.5 15 L 21.5 15 Z',
      };
    default:
      return {
        outline: 'M 21 18 L 29 18 L 30 30 L 35 38 L 35 87 Q 35 90 32 90 L 18 90 Q 15 90 15 87 L 15 38 L 20 30 Z',
        interior: 'M 16.5 39 L 21.5 31 L 28.5 31 L 33.5 39 L 33.5 86 Q 33.5 88.5 31.5 88.5 L 18.5 88.5 Q 16.5 88.5 16.5 86 Z',
        cap: 'M 20.5 15 L 29.5 15 L 29.5 19 L 20.5 19 Z',
      };
  }
}

export function BackBarShelf({
  summary,
  lens,
  viewRole,
  scrubHour,
  onScrubHour,
  focusedProductId,
  onFocusProduct,
}: BackBarShelfProps) {
  const uid = useId().replace(/:/g, '');
  const reduced = useReducedMotion();
  useThemeColors();
  const isDark =
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
      document.documentElement.dataset.theme === 'dark' ||
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  // Filter for bartender speed-rail mode vs full bar-manager back bar
  const visibleProducts = useMemo(() => {
    if (viewRole === 'bartender') {
      return summary.products.filter(
        (p) =>
          p.product.kind === 'spirit' ||
          p.product.kind === 'mixer' ||
          p.burnStatus !== 'ok' ||
          p.product.kind === 'wine',
      );
    }
    return summary.products;
  }, [summary.products, viewRole]);

  // Distribute bottles across 3 shelves (top: spirits & sparkling, mid: wine & beer, bottom: mixers, soft & water)
  const shelves = useMemo(() => {
    const top: ProductLiveMetrics[] = [];
    const mid: ProductLiveMetrics[] = [];
    const bot: ProductLiveMetrics[] = [];
    for (const item of visibleProducts) {
      if (item.product.kind === 'spirit' || item.product.kind === 'sparkling') {
        top.push(item);
      } else if (item.product.kind === 'wine' || item.product.kind === 'beer') {
        mid.push(item);
      } else {
        bot.push(item);
      }
    }
    // If bartender mode leaves a shelf empty, still show 3 clean architectural shelves
    return [
      { label: 'Top shelf — Spirits & Sparkling', items: top, y: 172 },
      { label: 'Middle shelf — Wine & Beer', items: mid, y: 302 },
      { label: 'Speed rail — Mixers, Soft & Water', items: bot, y: 428 },
    ];
  }, [visibleProducts]);

  const maxOrderCost = useMemo(
    () => Math.max(1, ...summary.products.map((p) => p.orderCost)),
    [summary.products],
  );

  const startMs = new Date(summary.plan.startsAt).getTime();
  const totalHours = Math.max(1, summary.throughput.totalHours);
  const scrubbedMs = startMs + scrubHour * 3_600_000;

  // Palette adapted cleanly for both dark timber and light oak/brass themes
  const wallBg = isDark ? '#14110f' : '#f4efe7';
  const mirrorBg = isDark ? '#1d1814' : '#fbf8f2';
  const timberFrame = isDark ? '#2b211a' : '#d6c5ae';
  const shelfGlass = isDark ? 'rgba(255, 224, 178, 0.22)' : 'rgba(180, 130, 60, 0.24)';
  const brass = isDark ? '#d9a441' : '#9a6b1e';
  const textPrimary = isDark ? '#f5efe6' : '#241b12';
  const textMuted = isDark ? '#b5a695' : '#6b5a47';

  function liquidColor(item: ProductLiveMetrics): string {
    if (item.burnStatus === 'dry' || item.burnStatus === 'dry-before-close') {
      return isDark ? '#e07a22' : '#c25e0a';
    }
    if (lens === 'cost') {
      const ratio = item.orderCost / maxOrderCost;
      return ratio > 0.65 ? '#d97706' : ratio > 0.3 ? '#b48a4e' : '#78909c';
    }
    if (lens === 'par') {
      return item.casesToOrder > 0 ? '#d97706' : '#5f8575';
    }
    if (lens === 'burn') {
      return item.ratePerMin > 0.35 ? '#d97706' : '#6d8299';
    }
    // Kind / remaining natural beverage tones (warm, festive, zero red+green clash)
    switch (item.product.kind) {
      case 'beer':
        return '#d4942a';
      case 'wine':
        return '#8c3b4a';
      case 'sparkling':
        return '#e2c275';
      case 'spirit':
        return '#b86b28';
      case 'mixer':
        return '#6b949e';
      case 'soft':
        return '#c96f44';
      case 'water':
        return '#7ea6b8';
    }
  }

  const queueStools = Math.min(10, Math.max(2, Math.round(summary.throughput.expectedQueueWaitMin)));

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none">
      {/* Main architectural SVG back-bar */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center px-3 pt-14 pb-2 md:px-6">
        <svg
          viewBox="0 0 920 530"
          className="h-full max-h-[560px] w-full max-w-[980px]"
          role="img"
          aria-label={`Back-bar shelf for ${summary.plan.planName} at ${formatClock(scrubbedMs)}`}
        >
          <defs>
            <linearGradient id={`${uid}-glow`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={isDark ? '0.32' : '0.20'} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${uid}-mirror`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={mirrorBg} stopOpacity="1" />
              <stop offset="50%" stopColor={isDark ? '#241e18' : '#ffffff'} stopOpacity="0.95" />
              <stop offset="100%" stopColor={mirrorBg} stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Back-bar timber cabinet */}
          <rect x="16" y="12" width="888" height="506" rx="14" fill={wallBg} stroke={timberFrame} strokeWidth="3" />
          {/* Inset mirror panel */}
          <rect x="34" y="28" width="852" height="404" rx="8" fill={`url(#${uid}-mirror)`} stroke={timberFrame} strokeWidth="1.5" />

          {/* Subtle mirror sheen diagonal */}
          <path d="M 110 28 L 195 28 L 80 432 L 34 432 Z" fill={isDark ? '#ffffff' : '#d9a441'} opacity={isDark ? 0.025 : 0.04} />

          {/* Mirror header: plan clock & active lens */}
          <text x="52" y="48" fill={textMuted} fontSize="10.5" fontWeight="600" letterSpacing="0.08em">
            {viewRole === 'bartender' ? 'SPEED RAIL FOCUS' : 'BACK BAR ELEVATION'} · {summary.plan.planName.toUpperCase()}
          </text>
          <text x="868" y="48" textAnchor="end" fill={brass} fontSize="12.5" fontWeight="700" fontFamily="monospace">
            {formatClock(scrubbedMs)} ({scrubHour.toFixed(1)}h / {totalHours.toFixed(1)}h)
          </text>

          {/* Three lit glass shelves */}
          {shelves.map((shelf, shelfIdx) => {
            const count = shelf.items.length;
            const slotWidth = count > 0 ? Math.min(138, 780 / Math.max(count, 1)) : 120;
            const totalW = count * slotWidth;
            const startX = 460 - totalW / 2;

            return (
              <g key={shelf.label}>
                {/* Warm under-shelf glow */}
                <rect x="44" y={shelf.y - 4} width="832" height="24" fill={`url(#${uid}-glow)`} />
                {/* Glass shelf ledge */}
                <rect x="44" y={shelf.y - 4} width="832" height="6" rx="2" fill={shelfGlass} stroke={brass} strokeOpacity="0.45" strokeWidth="1" />
                {/* Shelf label */}
                <text x="54" y={shelf.y - 78} fill={textMuted} fontSize="9.5" fontWeight="600" opacity="0.75">
                  {shelf.label}
                </text>

                {shelf.items.map((item, idx) => {
                  const cx = startX + idx * slotWidth + slotWidth / 2;
                  const bx = cx - 25;
                  const by = shelf.y - 96;
                  const shape = bottlePath(item.product.kind);
                  const clipId = `${uid}-clip-${shelfIdx}-${idx}`;

                  const frac = item.projectedRemainingFractionAt(scrubHour);
                  const liquidHeight = Math.round(58 * frac);
                  const liquidY = 89 - liquidHeight;

                  // Actual pour ghost level (only when night pours exist)
                  const actualFrac =
                    item.onHandServes > 0 ? Math.max(0, Math.min(1, item.remainingServesActual / item.onHandServes)) : 0;
                  const ghostY = 89 - Math.round(58 * actualFrac);

                  // Brass par tick
                  const maxScale = Math.max(item.parUnits, item.product.onHand, 1);
                  const parFrac = Math.max(0.1, Math.min(0.95, item.parUnits / maxScale));
                  const parTickY = 89 - Math.round(58 * parFrac);

                  const isFocused = focusedProductId === item.product.id;
                  const isDry = item.burnStatus === 'dry' || item.burnStatus === 'dry-before-close';
                  const fill = liquidColor(item);

                  const metricLabel =
                    lens === 'cost'
                      ? `$${item.orderCost.toFixed(0)}`
                      : lens === 'par'
                        ? `${item.product.onHand}/${item.parUnits}`
                        : lens === 'kind'
                          ? KIND_LABELS[item.product.kind]
                          : lens === 'burn'
                            ? `${(item.ratePerMin * 60).toFixed(0)}/h`
                            : `${Math.round(frac * 100)}%`;

                  return (
                    <g
                      key={item.product.id}
                      transform={`translate(${bx}, ${by})`}
                      onClick={() => onFocusProduct(isFocused ? null : item.product.id)}
                      style={{ cursor: 'pointer' }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${item.product.name}: ${Math.round(frac * 100)}% remaining`}
                      data-testid={`bottle-${item.product.id}`}
                      data-remaining={Math.round(frac * 100)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onFocusProduct(isFocused ? null : item.product.id);
                        }
                      }}
                    >
                      <defs>
                        <clipPath id={clipId}>
                          <path d={shape.interior} />
                        </clipPath>
                      </defs>

                      {/* Focus halo */}
                      {isFocused && (
                        <rect
                          x="-6"
                          y="-4"
                          width="62"
                          height="104"
                          rx="8"
                          fill={brass}
                          fillOpacity="0.14"
                          stroke={brass}
                          strokeWidth="1.5"
                        />
                      )}

                      {/* Bottle glass body */}
                      <path
                        d={shape.outline}
                        fill={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,22,14,0.06)'}
                        stroke={isDry ? '#f59e0b' : isDark ? 'rgba(255,245,230,0.42)' : 'rgba(60,45,30,0.42)'}
                        strokeWidth={isFocused || isDry ? '1.6' : '1.1'}
                      />

                      {/* Liquid fill clipped to bottle interior */}
                      <g clipPath={`url(#${clipId})`}>
                        <rect
                          x="10"
                          y={liquidY}
                          width="30"
                          height={liquidHeight + 2}
                          fill={fill}
                          fillOpacity={isDry ? 0.55 : 0.88}
                          style={reduced ? undefined : { transition: 'y 220ms ease, height 220ms ease' }}
                        />
                        {/* Liquid meniscus highlight */}
                        {liquidHeight > 2 && (
                          <line x1="12" y1={liquidY} x2="38" y2={liquidY} stroke="#fff" strokeOpacity="0.45" strokeWidth="1" />
                        )}
                      </g>

                      {/* Cap & optional spirit pourer spout */}
                      <path d={shape.cap} fill={brass} fillOpacity="0.85" />
                      {shape.spout && <path d={shape.spout} fill="none" stroke={brass} strokeWidth="1.8" strokeLinecap="round" />}
                      {shape.punt && (
                        <path d={shape.punt} fill="none" stroke={isDark ? '#ffffff44' : '#00000033'} strokeWidth="1" />
                      )}

                      {/* Brass par tick on right edge */}
                      <line x1="38" y1={parTickY} x2="44" y2={parTickY} stroke={brass} strokeWidth="1.8" />

                      {/* Actual-pour ghost line in night mode */}
                      {item.pouredServes > 0 && (
                        <line
                          x1="12"
                          y1={ghostY}
                          x2="38"
                          y2={ghostY}
                          stroke={isDark ? '#fef3c7' : '#78350f'}
                          strokeDasharray="2 2"
                          strokeWidth="1.2"
                        />
                      )}

                      {/* Dry-before-close amber tag */}
                      {isDry && (
                        <g transform="translate(-4, 24)">
                          <rect x="0" y="0" width="58" height="16" rx="4" fill="#d97706" />
                          <text
                            x="29"
                            y="11"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            {item.burnStatus === 'dry'
                              ? 'DRY NOW'
                              : `dry ${item.projectedDryAtMs ? formatClock(item.projectedDryAtMs) : 'soon'}`}
                          </text>
                        </g>
                      )}

                      {/* Metric readout above cap */}
                      <text
                        x="25"
                        y="-2"
                        textAnchor="middle"
                        fill={isDry ? '#f59e0b' : textMuted}
                        fontSize="9.5"
                        fontWeight="600"
                        fontFamily="monospace"
                      >
                        {metricLabel}
                      </text>

                      {/* Short product name on shelf edge */}
                      <text x="25" y="104" textAnchor="middle" fill={textPrimary} fontSize="9.5" fontWeight="500">
                        {item.product.name.length > 15 ? `${item.product.name.slice(0, 14)}…` : item.product.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Bar-top strip: bartenders (lit glasses) + first-hour queue (stools) */}
          <g transform="translate(34, 444)">
            <rect x="0" y="0" width="852" height="58" rx="8" fill={isDark ? '#1c1612' : '#ece3d5'} stroke={timberFrame} strokeWidth="1.2" />

            {/* Bartenders as lit cocktail glasses */}
            <text x="16" y="22" fill={textMuted} fontSize="10" fontWeight="600" letterSpacing="0.06em">
              BARTENDERS ({summary.throughput.bartendersAssigned}/{summary.throughput.bartendersNeeded} NEEDED)
            </text>
            <g transform="translate(16, 28)">
              {Array.from({ length: Math.max(summary.throughput.bartendersNeeded, summary.throughput.bartendersAssigned) }).map(
                (_, i) => {
                  const staffed = i < summary.throughput.bartendersAssigned;
                  const x = i * 28;
                  return (
                    <g key={i} transform={`translate(${x}, 0)`}>
                      <path
                        d="M 4 2 L 18 2 L 11 11 L 11 20 M 7 20 L 15 20"
                        fill={staffed ? '#f59e0b' : 'none'}
                        fillOpacity={staffed ? 0.35 : 0}
                        stroke={staffed ? '#f59e0b' : textMuted}
                        strokeDasharray={staffed ? undefined : '2 2'}
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                },
              )}
            </g>

            {/* First-hour queue as tiny bar stools */}
            <text x="310" y="22" fill={summary.throughput.queueWarning ? '#f59e0b' : textMuted} fontSize="10" fontWeight="600" letterSpacing="0.06em">
              FIRST-HOUR QUEUE · ~{summary.throughput.expectedQueueWaitMin} MIN WAIT{' '}
              {summary.throughput.queueWarning ? '(SHORT-STAFFED)' : '(UNDER 5 MIN)'}
            </text>
            <g transform="translate(310, 30)">
              {Array.from({ length: queueStools }).map((_, i) => {
                const x = i * 24;
                const warn = summary.throughput.queueWarning && i >= 5;
                return (
                  <g key={i} transform={`translate(${x}, 0)`}>
                    <rect x="2" y="2" width="14" height="4" rx="2" fill={warn ? '#f59e0b' : brass} />
                    <line x1="5" y1="6" x2="3" y2="18" stroke={textMuted} strokeWidth="1.3" />
                    <line x1="13" y1="6" x2="15" y2="18" stroke={textMuted} strokeWidth="1.3" />
                    <line x1="4" y1="13" x2="14" y2="13" stroke={textMuted} strokeWidth="1" />
                  </g>
                );
              })}
            </g>

            {/* Ice & order totals on right */}
            <text x="836" y="24" textAnchor="end" fill={textPrimary} fontSize="11" fontWeight="700" fontFamily="monospace">
              {summary.totalCases} cases · ${summary.totalOrderCost.toFixed(0)}
            </text>
            <text x="836" y="42" textAnchor="end" fill={textMuted} fontSize="10" fontFamily="monospace">
              Ice: {summary.throughput.iceKg} kg ({summary.throughput.iceBags} bags)
            </text>
          </g>
        </svg>
      </div>

      {/* Mirror timeline scrubber bar */}
      <div className="mx-auto mb-14 flex w-full max-w-[680px] items-center gap-3 rounded-xl border border-border/70 bg-surface/90 px-4 py-2 backdrop-blur-md">
        <span className="text-xs font-medium text-muted whitespace-nowrap">Timeline</span>
        <input
          type="range"
          min={0}
          max={totalHours}
          step={0.25}
          value={scrubHour}
          onChange={(e) => onScrubHour(Number(e.target.value))}
          aria-label="Scrub service timeline"
          data-testid="timeline-slider"
          className="h-2 flex-1 cursor-pointer accent-accent-9"
        />
        <span className="font-mono text-xs font-semibold text-fg whitespace-nowrap" data-testid="timeline-clock">
          {formatClock(scrubbedMs)}
        </span>
      </div>
    </div>
  );
}
