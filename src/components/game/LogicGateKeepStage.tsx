'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RealmAspectStageShell } from '@/components/game/RealmUiStandard';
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
      {/* Inline scoped keyframes for restrained one-shot anchored moat splash + mechanical lever lock-in feedback */}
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
        @keyframes lgkGoldenLeverPull {
          0% {
            transform: translate(-50%, 7.5%) rotate(-32deg);
          }
          72% {
            transform: translate(-50%, 7.5%) rotate(45deg);
          }
          86% {
            transform: translate(-50%, 7.5%) rotate(40.5deg);
          }
          100% {
            transform: translate(-50%, 7.5%) rotate(42deg);
          }
        }
        @keyframes lgkRedLeverPull {
          0% {
            transform: translate(-50%, 7.6%) rotate(32deg);
          }
          72% {
            transform: translate(-50%, 7.6%) rotate(-45deg);
          }
          86% {
            transform: translate(-50%, 7.6%) rotate(-40.5deg);
          }
          100% {
            transform: translate(-50%, 7.6%) rotate(-42deg);
          }
        }
      `}</style>

      {/* Scene Coordinate Container: exact natural 1820:512 ratio (zero stretching, zero left/right voids) */}
      <RealmAspectStageShell
        ambientBgSrc={setting.bgPath}
        aspectW={naturalSize.width}
        aspectH={naturalSize.height}
        bgClass="bg-[#070d18]"
        borderClass=""
      >
        <div
          ref={sceneBoxRef}
          className="relative w-full overflow-hidden select-none"
          style={{ aspectRatio: `${aspectRatio}` }}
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

        {/* ── LAYER 5 (Z-18): STUDENT AVATAR ON BALCONY (BEHIND RAILING MASK) ── */}
        {balconyLayer && (
          <div className="pointer-events-none absolute inset-0 z-[18]">
            {renderLayer(balconyLayer)}
          </div>
        )}

        {/* ── LAYER 5B (Z-19): MECHANICALLY ANIMATED GOLDEN (LEFT/TRUE) & RED (RIGHT/FALSE) LEVER SPRITES ── */}
        {/* Exact measured circular pivot center: Golden (49.54%, 92.59%), Red (50.00%, 92.43%).
            Base pin stays 100% locked inside the balcony housing behind the foreground railing mask (Z-22). */}
        <div
          className="pointer-events-none absolute z-[19]"
          style={{
            left: `${(anchors.goldenLever.pivotX * 100).toFixed(2)}%`,
            bottom: `${normYToBottomPct(anchors.goldenLever.pivotY).toFixed(2)}%`,
            height: `${(anchors.goldenLever.lengthNorm * 116).toFixed(2)}%`,
            width: 'auto',
            transformOrigin: '49.54% 92.59%',
            transform:
              activeLever === 'golden'
                ? 'translate(-50%, 7.5%) rotate(42deg)'
                : 'translate(-50%, 7.5%) rotate(-32deg)',
            animation:
              activeLever === 'golden'
                ? 'lgkGoldenLeverPull 360ms cubic-bezier(0.35, 0, 0.25, 1) forwards'
                : undefined,
            transition:
              activeLever === 'golden'
                ? undefined
                : 'transform 420ms cubic-bezier(0.4, 0, 0.2, 1)',
            filter:
              activeLever === 'golden'
                ? 'drop-shadow(0 0 6px rgba(251,191,36,0.9)) drop-shadow(0 2px 3px rgba(0,0,0,0.75))'
                : 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))',
          }}
        >
          <img
            src="/images/logic-gate-keep/prop-lever-golden.png"
            alt="Golden Gate Lever"
            draggable={false}
            className="h-full w-auto max-w-none select-none object-contain"
          />
        </div>

        <div
          className="pointer-events-none absolute z-[19]"
          style={{
            left: `${(anchors.redLever.pivotX * 100).toFixed(2)}%`,
            bottom: `${normYToBottomPct(anchors.redLever.pivotY).toFixed(2)}%`,
            height: `${(anchors.redLever.lengthNorm * 116).toFixed(2)}%`,
            width: 'auto',
            transformOrigin: '50% 92.43%',
            transform:
              activeLever === 'red'
                ? 'translate(-50%, 7.6%) rotate(-42deg)'
                : 'translate(-50%, 7.6%) rotate(32deg)',
            animation:
              activeLever === 'red'
                ? 'lgkRedLeverPull 360ms cubic-bezier(0.35, 0, 0.25, 1) forwards'
                : undefined,
            transition:
              activeLever === 'red'
                ? undefined
                : 'transform 420ms cubic-bezier(0.4, 0, 0.2, 1)',
            filter:
              activeLever === 'red'
                ? 'drop-shadow(0 0 6px rgba(248,113,113,0.92)) drop-shadow(0 2px 3px rgba(0,0,0,0.75))'
                : 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))',
          }}
        >
          <img
            src="/images/logic-gate-keep/prop-lever-red.png"
            alt="Crimson Trapdoor Lever"
            draggable={false}
            className="h-full w-auto max-w-none select-none object-contain"
          />
        </div>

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
        </div>

        {/* Unclipped Moat Water Splash erupting UP out of the open trapdoor pit (Z-25) */}
        {trapdoorOpen && showPitSplash && (
          <img
            key={splashKey}
            src="/images/logic-gate-keep/vfx-water-splash.png"
            alt="Moat Splash"
            className="pointer-events-none absolute z-[25] h-auto"
            style={{
              left: `${(anchors.trapdoor.splashX * 100).toFixed(2)}%`,
              bottom: `${normYToBottomPct(anchors.trapdoor.splashBottomY).toFixed(2)}%`,
              width: `${Math.max(10.5, anchors.trapdoor.splashWidthNorm * 160).toFixed(2)}%`,
              imageRendering: 'pixelated',
              filter: setting.splashFilter,
              opacity: setting.splashOpacity,
              animation: 'lgkMoatSplashOnce 780ms ease-out forwards',
            }}
          />
        )}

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
      </RealmAspectStageShell>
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
    const rainDrops = [
      { left: '4%', delay: '0s', dur: '0.62s', h: 22, op: 0.55 },
      { left: '9%', delay: '0.31s', dur: '0.58s', h: 18, op: 0.45 },
      { left: '14%', delay: '0.12s', dur: '0.66s', h: 26, op: 0.6 },
      { left: '19%', delay: '0.45s', dur: '0.54s', h: 20, op: 0.5 },
      { left: '24%', delay: '0.22s', dur: '0.64s', h: 24, op: 0.55 },
      { left: '29%', delay: '0.52s', dur: '0.59s', h: 18, op: 0.45 },
      { left: '34%', delay: '0.08s', dur: '0.68s', h: 25, op: 0.55 },
      { left: '39%', delay: '0.37s', dur: '0.56s', h: 19, op: 0.48 },
      { left: '44%', delay: '0.18s', dur: '0.63s', h: 23, op: 0.52 },
      { left: '49%', delay: '0.49s', dur: '0.60s', h: 21, op: 0.5 },
      { left: '54%', delay: '0.05s', dur: '0.65s', h: 25, op: 0.55 },
      { left: '59%', delay: '0.33s', dur: '0.57s', h: 19, op: 0.48 },
      { left: '64%', delay: '0.15s', dur: '0.67s', h: 26, op: 0.58 },
      { left: '69%', delay: '0.42s', dur: '0.55s', h: 20, op: 0.48 },
      { left: '74%', delay: '0.26s', dur: '0.62s', h: 24, op: 0.55 },
      { left: '79%', delay: '0.55s', dur: '0.58s', h: 18, op: 0.45 },
      { left: '84%', delay: '0.10s', dur: '0.66s', h: 25, op: 0.58 },
      { left: '89%', delay: '0.39s', dur: '0.56s', h: 20, op: 0.5 },
      { left: '94%', delay: '0.20s', dur: '0.64s', h: 24, op: 0.55 },
      { left: '98%', delay: '0.47s', dur: '0.59s', h: 19, op: 0.45 },
      // Secondary staggered layer for dense realistic rainfall
      { left: '7%', delay: '0.19s', dur: '0.78s', h: 14, op: 0.32 },
      { left: '17%', delay: '0.58s', dur: '0.74s', h: 15, op: 0.34 },
      { left: '27%', delay: '0.34s', dur: '0.80s', h: 14, op: 0.3 },
      { left: '37%', delay: '0.62s', dur: '0.76s', h: 16, op: 0.34 },
      { left: '47%', delay: '0.25s', dur: '0.82s', h: 15, op: 0.32 },
      { left: '57%', delay: '0.51s', dur: '0.75s', h: 14, op: 0.3 },
      { left: '67%', delay: '0.29s', dur: '0.79s', h: 16, op: 0.35 },
      { left: '77%', delay: '0.64s', dur: '0.74s', h: 15, op: 0.32 },
      { left: '87%', delay: '0.16s', dur: '0.81s', h: 14, op: 0.3 },
      { left: '96%', delay: '0.44s', dur: '0.77s', h: 15, op: 0.34 },
    ];

    return (
      <div className="pointer-events-none absolute inset-0 z-[28] overflow-hidden">
        <style jsx>{`
          @keyframes lgkRainDropFall {
            0% {
              top: -12%;
              transform: translateX(24px) rotate(16deg);
              opacity: 0;
            }
            8% {
              opacity: 1;
            }
            90% {
              opacity: 1;
            }
            100% {
              top: 108%;
              transform: translateX(-76px) rotate(16deg);
              opacity: 0;
            }
          }
          @keyframes lgkLightningBoltLeft {
            0%, 72%, 100% { opacity: 0; }
            74% { opacity: 0.95; }
            76% { opacity: 0.15; }
            78% { opacity: 1; }
            82% { opacity: 0; }
          }
          @keyframes lgkLightningBoltRight {
            0%, 34%, 100% { opacity: 0; }
            36% { opacity: 0.9; }
            38% { opacity: 0.2; }
            40% { opacity: 1; }
            44% { opacity: 0; }
          }
          @keyframes lgkSkyFlash {
            0%, 34%, 44%, 72%, 82%, 100% { opacity: 0; }
            36%, 40% { opacity: 0.22; }
            74%, 78% { opacity: 0.28; }
          }
        `}</style>

        {/* Periodic storm sky flash synced with lightning strikes */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-violet-200/80 via-purple-300/30 to-transparent"
          style={{ animation: 'lgkSkyFlash 6.4s linear infinite' }}
        />

        {/* Animated jagged purple-white lightning bolt (left sky) */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute left-[8%] top-0 h-[52%] w-[16%]"
          style={{
            animation: 'lgkLightningBoltLeft 6.4s linear infinite',
            filter: 'drop-shadow(0 0 8px rgba(192,132,252,0.95)) drop-shadow(0 0 16px rgba(255,255,255,0.85))',
          }}
        >
          <polyline
            points="58,0 44,24 55,28 36,56 48,60 28,96"
            fill="none"
            stroke="#c084fc"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="58,0 44,24 55,28 36,56 48,60 28,96"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Animated jagged purple-white lightning bolt (right sky) */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute right-[5%] top-0 h-[48%] w-[14%]"
          style={{
            animation: 'lgkLightningBoltRight 6.4s linear infinite',
            filter: 'drop-shadow(0 0 8px rgba(192,132,252,0.95)) drop-shadow(0 0 16px rgba(255,255,255,0.85))',
          }}
        >
          <polyline
            points="42,0 56,26 46,30 62,62 50,66 68,96"
            fill="none"
            stroke="#c084fc"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="42,0 56,26 46,30 62,62 50,66 68,96"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Continuously falling diagonal rain streaks across the full stage */}
        {rainDrops.map((d, i) => (
          <span
            key={`rain-${i}`}
            className="absolute w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-violet-200 to-sky-100"
            style={{
              left: d.left,
              top: '-12%',
              height: `${d.h}px`,
              opacity: d.op,
              animation: `lgkRainDropFall ${d.dur} linear ${d.delay} infinite`,
            }}
          />
        ))}
      </div>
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
