'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  LOGIC_GATE_SETTINGS,
  LogicGateSettingId,
  SceneAnchorsConfig,
  normYToBottomPct,
  toClipInsetCss,
  toClipPolygonCss,
} from '@/lib/game-engine/logic-gate-keep-settings';

export interface SceneMetrics {
  /** Live rendered width of the scenery coordinate space in CSS pixels */
  width: number;
  /** Live rendered height of the scenery coordinate space in CSS pixels */
  height: number;
  /** Detected natural width of the loaded scenery artwork */
  naturalWidth: number;
  /** Detected natural height of the loaded scenery artwork */
  naturalHeight: number;
  /** Active setting's normalized [0..1] structural anchors */
  anchors: SceneAnchorsConfig;
  /** Compute proportional BattlePixelHero scale (60px base canvas height) from a normalized height fraction */
  heroScaleForNormHeight: (heightNorm: number) => number;
}

type SceneLayerProp = React.ReactNode | ((metrics: SceneMetrics) => React.ReactNode);

interface LogicGateKeepStageProps {
  settingId: LogicGateSettingId;
  /** Portcullis state: slides the real iron portcullis sprite smoothly UP when true, DOWN when false */
  portcullisOpen?: boolean;
  /** Trapdoor state: swings embedded perspective wooden double doors open downward when true */
  trapdoorOpen?: boolean;
  /** Anchored one-shot water splash inside the open trapdoor pit (never bounces, never on closed doors) */
  showPitSplash?: boolean;
  /** Unique key to replay the one-shot splash cleanly per encounter */
  splashKey?: number;
  /** Physically pivot the Golden (TRUE) or Crimson (FALSE) mechanical lever handle */
  activeLever?: 'none' | 'golden' | 'red';
  /** Screen shake on boss blast or citadel verdict */
  shaking?: boolean;
  /** Optional custom border override (e.g. Boss red border) */
  borderClassOverride?: string;
  /** Layer 5: Student Avatar on balcony (rendered BEHIND the foreground balustrade railing mask) */
  balconyLayer?: SceneLayerProp;
  /** Layer 8: Active NPC, spy, 3x boss, judge, or descending hero on the bridge */
  bridgeLayer?: SceneLayerProp;
  /** Layer 9: Environmental VFX (arcane beam, judgment strike) */
  vfxLayer?: SceneLayerProp;
  /** Layer 10: Floating gameplay status indicators, banners, skip buttons */
  overlayLayer?: SceneLayerProp;
}

/**
 * Hybrid Responsive Scene Renderer for Logic Gate Keep (Dusk, Dread, Blight, Eden).
 *
 * Automatically detects the scenery's natural dimensions & aspect ratio on load and tracks
 * live rendered bounds via ResizeObserver so every character, lever, chain, portcullis,
 * trapdoor, and VFX adapts automatically to any viewport size or scenery replacement.
 */
export function LogicGateKeepStage({
  settingId,
  portcullisOpen = false,
  trapdoorOpen = false,
  showPitSplash = false,
  splashKey = 0,
  activeLever = 'none',
  shaking = false,
  borderClassOverride,
  balconyLayer,
  bridgeLayer,
  vfxLayer,
  overlayLayer,
}: LogicGateKeepStageProps) {
  const setting = LOGIC_GATE_SETTINGS[settingId];
  const { anchors } = setting;

  const sceneBoxRef = useRef<HTMLDivElement | null>(null);
  const [naturalSize, setNaturalSize] = useState({
    width: anchors.defaultNaturalWidth,
    height: anchors.defaultNaturalHeight,
  });
  const [renderedSize, setRenderedSize] = useState({
    width: 1024,
    height: Math.round(1024 / (anchors.defaultNaturalWidth / anchors.defaultNaturalHeight)),
  });

  // Reset natural fallback when switching settings until the new image fires onLoad
  useEffect(() => {
    setNaturalSize({
      width: anchors.defaultNaturalWidth,
      height: anchors.defaultNaturalHeight,
    });
  }, [anchors.defaultNaturalWidth, anchors.defaultNaturalHeight, setting.bgPath]);

  // Automatically track live rendered scenery dimensions on resize
  useEffect(() => {
    const el = sceneBoxRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setRenderedSize({ width: rect.width, height: rect.height });
      }
    };
    update();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const aspectRatio = naturalSize.width / Math.max(1, naturalSize.height);

  const metrics: SceneMetrics = {
    width: renderedSize.width,
    height: renderedSize.height,
    naturalWidth: naturalSize.width,
    naturalHeight: naturalSize.height,
    anchors,
    heroScaleForNormHeight: (heightNorm: number) => {
      // BattlePixelHero canvas height is 60px with feet flush at GROUND_Y=58
      const raw = (renderedSize.height * heightNorm) / 60;
      return Math.max(0.68, Math.min(2.6, Number(raw.toFixed(2))));
    },
  };

  const renderLayer = (layer?: SceneLayerProp) =>
    typeof layer === 'function' ? layer(metrics) : layer;

  const trapdoorPolyCss = toClipPolygonCss(anchors.trapdoor.polygon);
  const railingClipCss = toClipInsetCss(anchors.railingInset);

  return (
    <div
      className={`relative flex w-full justify-center overflow-hidden border-2 bg-[#060911] ${
        borderClassOverride ?? setting.stageBorderClass
      } ${shaking ? 'animate-[shake_0.35s_ease-in-out_1]' : ''}`}
    >
      {/* Inline scoped keyframes for restrained one-shot anchored moat splash (zero bouncing!) */}
      <style jsx>{`
        @keyframes lgkMoatSplashOnce {
          0% {
            opacity: 0;
            transform: translate(-50%, 35%) scale(0.82);
          }
          22% {
            opacity: 1;
            transform: translate(-50%, 0%) scale(1);
          }
          68% {
            opacity: 0.95;
            transform: translate(-50%, -4%) scale(1.03);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, 8%) scale(0.96);
          }
        }
      `}</style>

      {/* Scene Coordinate Container: strictly locked to the loaded scenery's natural aspect ratio */}
      <div
        ref={sceneBoxRef}
        className="relative w-full overflow-hidden select-none"
        style={{
          aspectRatio: `${aspectRatio}`,
          maxHeight: 'clamp(255px, 42vh, 360px)',
        }}
      >
        {/* ── LAYER 1 (Z-0): SETTING BACKGROUND ARTWORK ── */}
        <img
          src={setting.bgPath}
          alt={setting.subtitle}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
            }
          }}
          className="absolute inset-0 z-0 h-full w-full object-fill"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Setting-specific ambient atmosphere (fireflies / storm rain / embers / golden motes) */}
        <SettingAmbientOverlay effect={setting.ambientEffect} />

        {/* Subtle setting-tuned vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[6]"
          style={{ background: setting.vignetteCss }}
        />

        {/* ── CONNECTED MOVING CHAINS (PER-SETTING NORMALIZED ANCHORS, Z-8) ── */}
        <div className="pointer-events-none absolute inset-0 z-[8]">
          {anchors.chains.map((chain, idx) => {
            const active = chain.linkedTo === 'portcullis' ? portcullisOpen : trapdoorOpen;
            return (
              <div
                key={`chain-${settingId}-${idx}`}
                className="absolute w-[3px] overflow-hidden opacity-85"
                style={{
                  left: `${(chain.x * 100).toFixed(2)}%`,
                  top: `${(chain.topY * 100).toFixed(2)}%`,
                  height: `${(chain.height * 100).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                <div
                  className="h-[180%] w-full"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(180deg, #94a3b8 0px, #94a3b8 3px, #1e293b 3px, #1e293b 6px)',
                    transform: active ? 'translateY(-35%)' : 'translateY(0%)',
                    transition:
                      chain.linkedTo === 'portcullis'
                        ? 'transform 600ms ease-in-out'
                        : 'transform 350ms ease-in-out',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* ── CONNECTED INTERLOCKING GEARS (ROTATE WITH PORTCULLIS & TRAPDOOR, Z-9) ── */}
        {anchors.gears.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-[9]">
            {anchors.gears.map((gear, idx) => {
              const active =
                gear.linkedTo === 'both'
                  ? portcullisOpen || trapdoorOpen
                  : gear.linkedTo === 'portcullis'
                    ? portcullisOpen
                    : trapdoorOpen;
              const angle = active ? gear.direction * 180 : 0;
              return (
                <img
                  key={`gear-${settingId}-${idx}`}
                  src={gear.spritePath}
                  alt=""
                  aria-hidden="true"
                  className="absolute aspect-square rounded-full"
                  style={{
                    left: `${(gear.x * 100).toFixed(2)}%`,
                    top: `${(gear.y * 100).toFixed(2)}%`,
                    height: `${(gear.diameterNormY * 100).toFixed(2)}%`,
                    width: 'auto',
                    imageRendering: 'pixelated',
                    transform: `translate(-50%, -50%) rotate(${angle}deg)`,
                    transition: 'transform 680ms cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                />
              );
            })}
          </div>
        )}

        {/* ── LAYER 2 (Z-10) & LAYER 3 (Z-11): DARK GATEWAY INTERIOR + SLIDING IRON PORTCULLIS ── */}
        <div
          className="pointer-events-none absolute z-10 overflow-hidden"
          style={{
            left: `${(anchors.portcullis.left * 100).toFixed(2)}%`,
            top: `${(anchors.portcullis.top * 100).toFixed(2)}%`,
            width: `${(anchors.portcullis.width * 100).toFixed(2)}%`,
            height: `${(anchors.portcullis.height * 100).toFixed(2)}%`,
            borderRadius: '50% 50% 0 0 / 32% 32% 0 0',
          }}
        >
          {/* Layer 2: Dark castle doorway interior behind the iron grate */}
          <div
            className="absolute inset-0"
            style={{
              background: setting.archTunnelBg,
            }}
          />

          {/* Layer 3: Actual extracted iron portcullis sprite sliding smoothly upward */}
          <img
            src="/images/logic-gate-keep/prop-portcullis.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 z-[11] h-full w-full object-fill"
            style={{
              imageRendering: 'pixelated',
              transition: 'transform 600ms ease-in-out',
              transform: portcullisOpen ? 'translateY(-90%)' : 'translateY(0%)',
            }}
          />
        </div>

        {/* ── LAYER 4 (Z-14): PHYSICALLY PIVOTING GOLDEN & RED LEVERS (NORMALIZED ANCHORS) ── */}
        {activeLever === 'golden' && (
          <div
            className="pointer-events-none absolute z-[13]"
            style={{
              left: `${(anchors.goldenLever.mask.left * 100).toFixed(2)}%`,
              top: `${(anchors.goldenLever.mask.top * 100).toFixed(2)}%`,
              width: `${(anchors.goldenLever.mask.width * 100).toFixed(2)}%`,
              height: `${(anchors.goldenLever.mask.height * 100).toFixed(2)}%`,
              background: setting.leverBackdropColor,
              opacity: 0.92,
              borderRadius: '2px',
            }}
          />
        )}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: `${(anchors.goldenLever.pivotX * 100).toFixed(2)}%`,
            bottom: `${normYToBottomPct(anchors.goldenLever.pivotY).toFixed(2)}%`,
            width: '1.0%',
            height: `${(anchors.goldenLever.lengthNorm * 100).toFixed(2)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'golden' ? 'rotate(44deg)' : 'rotate(-28deg)',
              opacity: activeLever === 'golden' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-[3px] rounded-full border border-amber-950 bg-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-amber-950 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)]" />
          </div>
        </div>

        {activeLever === 'red' && (
          <div
            className="pointer-events-none absolute z-[13]"
            style={{
              left: `${(anchors.redLever.mask.left * 100).toFixed(2)}%`,
              top: `${(anchors.redLever.mask.top * 100).toFixed(2)}%`,
              width: `${(anchors.redLever.mask.width * 100).toFixed(2)}%`,
              height: `${(anchors.redLever.mask.height * 100).toFixed(2)}%`,
              background: setting.leverBackdropColor,
              opacity: 0.92,
              borderRadius: '2px',
            }}
          />
        )}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: `${(anchors.redLever.pivotX * 100).toFixed(2)}%`,
            bottom: `${normYToBottomPct(anchors.redLever.pivotY).toFixed(2)}%`,
            width: '1.0%',
            height: `${(anchors.redLever.lengthNorm * 100).toFixed(2)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'red' ? 'rotate(-44deg)' : 'rotate(28deg)',
              opacity: activeLever === 'red' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-[3px] rounded-full border border-red-950 bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.9)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-red-950 bg-red-500 shadow-[0_0_8px_rgba(248,113,113,0.95)]" />
          </div>
        </div>

        {/* ── LAYER 5 (Z-18): STUDENT AVATAR ON BALCONY (BEHIND RAILING MASK) ── */}
        {balconyLayer && (
          <div className="pointer-events-none absolute inset-0 z-[18]">
            {renderLayer(balconyLayer)}
          </div>
        )}

        {/* ── LAYER 6 (Z-22): FOREGROUND BALCONY RAILING MASK (PER-SETTING NORMALIZED INSET!) ── */}
        <img
          src={setting.bgPath}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[22] h-full w-full object-fill"
          style={{
            imageRendering: 'pixelated',
            clipPath: railingClipCss,
          }}
        />

        {/* ── LAYER 7 (Z-24): EMBEDDED PERSPECTIVE BRIDGE TRAPDOOR + ANCHORED PIT SPLASH ── */}
        <div
          className="pointer-events-none absolute inset-0 z-[24]"
          style={{
            clipPath: trapdoorPolyCss,
          }}
        >
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: trapdoorOpen ? 1 : 0,
              background:
                'linear-gradient(180deg, rgba(2,6,14,0.98) 0%, rgba(8,18,30,0.95) 68%, rgba(14,34,52,0.92) 100%)',
              boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.98)',
            }}
          />

          <div
            className="absolute transition-all duration-300 ease-in"
            style={{
              left: `${(anchors.trapdoor.pitBounds.left * 100).toFixed(2)}%`,
              top: `${(anchors.trapdoor.pitBounds.top * 100).toFixed(2)}%`,
              width: `${((anchors.trapdoor.pitBounds.width / 2) * 100).toFixed(2)}%`,
              height: `${(anchors.trapdoor.pitBounds.height * 100).toFixed(2)}%`,
              transformOrigin: 'left center',
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.16) skewY(18deg)' : 'scaleX(1)',
              background: setting.trapdoorLeafBg,
              borderRight: '2px solid #1e140c',
            }}
          />

          <div
            className="absolute transition-all duration-300 ease-in"
            style={{
              left: `${(
                (anchors.trapdoor.pitBounds.left + anchors.trapdoor.pitBounds.width / 2) *
                100
              ).toFixed(2)}%`,
              top: `${(anchors.trapdoor.pitBounds.top * 100).toFixed(2)}%`,
              width: `${((anchors.trapdoor.pitBounds.width / 2) * 100).toFixed(2)}%`,
              height: `${(anchors.trapdoor.pitBounds.height * 100).toFixed(2)}%`,
              transformOrigin: 'right center',
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.16) skewY(-18deg)' : 'scaleX(1)',
              background: setting.trapdoorLeafBg,
              borderLeft: '2px solid #1e140c',
            }}
          />

          {trapdoorOpen && showPitSplash && (
            <img
              key={splashKey}
              src="/images/logic-gate-keep/vfx-water-splash.png"
              alt="Moat Splash"
              className="pointer-events-none absolute h-auto"
              style={{
                left: `${(anchors.trapdoor.splashX * 100).toFixed(2)}%`,
                bottom: `${normYToBottomPct(anchors.trapdoor.splashBottomY).toFixed(2)}%`,
                width: `${(anchors.trapdoor.splashWidthNorm * 100).toFixed(2)}%`,
                imageRendering: 'pixelated',
                filter: setting.splashFilter,
                opacity: setting.splashOpacity,
                animation: 'lgkMoatSplashOnce 720ms ease-out forwards',
              }}
            />
          )}
        </div>

        {/* ── LAYER 8 (Z-26): ACTIVE BRIDGE ACTORS (NPCs, SPIES, 3x BOSSES, JUDGE, HERO) ── */}
        {bridgeLayer && (
          <div className="pointer-events-none absolute inset-0 z-[26]">
            {renderLayer(bridgeLayer)}
          </div>
        )}

        {/* ── LAYER 9 (Z-30): TRANSPARENT ENVIRONMENTAL VFX LAYER ── */}
        {vfxLayer && (
          <div className="pointer-events-none absolute inset-0 z-[30]">
            {renderLayer(vfxLayer)}
          </div>
        )}

        {/* ── LAYER 10 (Z-35): FLOATING GAMEPLAY STATUS INDICATORS & CONTROLS ── */}
        {overlayLayer && (
          <div className="absolute inset-0 z-[35]">{renderLayer(overlayLayer)}</div>
        )}
      </div>
    </div>
  );
}

function SettingAmbientOverlay({
  effect,
}: {
  effect: 'fireflies' | 'storm_rain' | 'blood_embers' | 'golden_motes';
}) {
  if (effect === 'fireflies') {
    return (
      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {[
          { left: '12%', top: '58%', delay: '0s' },
          { left: '24%', top: '62%', delay: '0.9s' },
          { left: '76%', top: '56%', delay: '1.7s' },
          { left: '89%', top: '60%', delay: '0.5s' },
        ].map((f, i) => (
          <span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full bg-amber-300/90 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse"
            style={{ left: f.left, top: f.top, animationDelay: f.delay }}
          />
        ))}
      </div>
    );
  }

  if (effect === 'storm_rain') {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-[5] opacity-25"
        style={{
          backgroundImage:
            'repeating-linear-gradient(108deg, transparent 0px, transparent 18px, rgba(196,181,253,0.45) 18px, rgba(196,181,253,0.45) 19px)',
        }}
      />
    );
  }

  if (effect === 'blood_embers') {
    return (
      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {[
          { left: '15%', top: '44%', delay: '0.2s' },
          { left: '28%', top: '56%', delay: '1.1s' },
          { left: '72%', top: '38%', delay: '0.6s' },
          { left: '86%', top: '50%', delay: '1.4s' },
        ].map((e, i) => (
          <span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full bg-orange-400/90 shadow-[0_0_8px_rgba(239,68,68,0.95)] animate-ping"
            style={{ left: e.left, top: e.top, animationDelay: e.delay, animationDuration: '2.4s' }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {[
        { left: '14%', top: '32%', delay: '0.3s' },
        { left: '30%', top: '26%', delay: '1.2s' },
        { left: '76%', top: '30%', delay: '0.8s' },
      ].map((m, i) => (
        <span
          key={i}
          className="absolute h-1.5 w-1.5 rounded-full bg-yellow-200/90 shadow-[0_0_10px_rgba(253,224,71,0.9)] animate-pulse"
          style={{ left: m.left, top: m.top, animationDelay: m.delay }}
        />
      ))}
    </div>
  );
}
