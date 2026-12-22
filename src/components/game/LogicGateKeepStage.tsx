'use client';

import React from 'react';
import {
  GATEHOUSE_ANCHORS,
  LOGIC_GATE_SETTINGS,
  LogicGateSettingId,
} from '@/lib/game-engine/logic-gate-keep-settings';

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
  /** Highlight & rotate the Golden (TRUE) or Crimson (FALSE) balcony lever around its base pivot */
  activeLever?: 'none' | 'golden' | 'red';
  /** Screen shake on boss blast or citadel verdict */
  shaking?: boolean;
  /** Optional custom border override (e.g. Boss red border) */
  borderClassOverride?: string;
  /** Layer 5: Student Avatar on balcony (rendered BEHIND the pixel-exact stone railing mask) */
  balconyLayer?: React.ReactNode;
  /** Layer 8: Active NPC, spy, 3x boss, judge, or descending hero on the bridge */
  bridgeLayer?: React.ReactNode;
  /** Layer 9: Environmental VFX (arcane beam, judgment strike) */
  vfxLayer?: React.ReactNode;
  /** Layer 10: Floating gameplay status indicators, banners, skip buttons */
  overlayLayer?: React.ReactNode;
}

/**
 * Shared 16:9 Royal Gatehouse Stage Renderer for ALL 4 settings (Dusk, Dread, Blight, Eden).
 * Implements the strict 10-layer back-to-front rendering stack:
 *   1. Castle background (z-0) + setting ambient atmosphere (z-5/z-6)
 *   2. Dark gateway interior (z-10)
 *   3. Sliding iron portcullis sprite (z-11)
 *   4. Balcony levers (z-14)
 *   5. Student Avatar (z-18)
 *   6. Balcony railing foreground mask (z-22)
 *   7. Embedded perspective bridge trapdoor + anchored pit splash (z-24)
 *   8. Active NPC or enemy (z-26)
 *   9. Environmental VFX (z-30)
 *  10. Floating gameplay status indicators (z-35)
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

  return (
    <div
      className={`relative w-full overflow-hidden border-2 bg-[#070a12] ${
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

      <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
        {/* ── LAYER 1 (Z-0): SETTING BACKGROUND ARTWORK (1344x756 exact 16:9) ── */}
        <img
          src={setting.bgPath}
          alt={setting.subtitle}
          className="absolute inset-0 z-0 h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Setting-specific ambient atmosphere (fireflies / storm rain / embers / golden motes) */}
        <SettingAmbientOverlay effect={setting.ambientEffect} />

        {/* Subtle setting-tuned vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[6]"
          style={{ background: setting.vignetteCss }}
        />

        {/* ── LAYER 2 (Z-10) & LAYER 3 (Z-11): DARK GATEWAY INTERIOR + SLIDING IRON PORTCULLIS ── */}
        <div
          className="pointer-events-none absolute z-10 overflow-hidden"
          style={{
            left: `${GATEHOUSE_ANCHORS.portcullis.leftPct}%`,
            bottom: `${GATEHOUSE_ANCHORS.portcullis.bottomPct}%`,
            width: `${GATEHOUSE_ANCHORS.portcullis.widthPct}%`,
            height: `${GATEHOUSE_ANCHORS.portcullis.heightPct}%`,
            borderRadius: '50% 50% 0 0 / 28% 28% 0 0',
          }}
        >
          {/* Layer 2: Dark castle doorway interior behind the iron grate (NO teal rectangle!) */}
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

        {/* ── LAYER 4 (Z-14): ANIMATED BALCONY LEVERS (GOLDEN LEFT & RED RIGHT) ── */}
        {/* Golden Lever (TRUE / OPEN GATE) — rotates downward around its base pivot */}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: '51.9%',
            bottom: '69.8%',
            width: '1.8%',
            height: '4.6%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'golden' ? 'rotate(46deg)' : 'rotate(-16deg)',
              opacity: activeLever === 'golden' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-1 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.95)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-amber-900 bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,1)]" />
          </div>
        </div>

        {/* Red Lever (FALSE / TRAPDOOR) — slams downward around its base pivot */}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: '71.5%',
            bottom: '68.8%',
            width: '1.8%',
            height: '4.6%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'red' ? 'rotate(-46deg)' : 'rotate(16deg)',
              opacity: activeLever === 'red' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-1 rounded-full bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.95)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-red-950 bg-red-400 shadow-[0_0_12px_rgba(248,113,113,1)]" />
          </div>
        </div>

        {/* ── LAYER 5 (Z-18): STUDENT AVATAR ON BALCONY (BEHIND RAILING MASK) ── */}
        {balconyLayer && (
          <div className="pointer-events-none absolute inset-0 z-[18]">{balconyLayer}</div>
        )}

        {/* ── LAYER 6 (Z-22): PIXEL-EXACT FOREGROUND BALCONY RAILING MASK (ALL 4 SETTINGS!) ── */}
        <img
          src={setting.bgPath}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[22] h-full w-full object-cover"
          style={{
            imageRendering: 'pixelated',
            clipPath: GATEHOUSE_ANCHORS.railingClipInset,
          }}
        />

        {/* ── LAYER 7 (Z-24): EMBEDDED PERSPECTIVE BRIDGE TRAPDOOR + ANCHORED PIT SPLASH ── */}
        {/* Strictly clipped to the bridge's exact perspective trapdoor polygon — ZERO exposed corners! */}
        <div
          className="pointer-events-none absolute inset-0 z-[24]"
          style={{
            clipPath: GATEHOUSE_ANCHORS.trapdoorClipPolygon,
          }}
        >
          {/* Dark moat drop pit revealed strictly inside the stone/iron frame when open */}
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: trapdoorOpen ? 1 : 0,
              background:
                'linear-gradient(180deg, rgba(2,6,14,0.98) 0%, rgba(8,18,30,0.95) 68%, rgba(14,34,52,0.92) 100%)',
              boxShadow: 'inset 0 6px 14px rgba(0,0,0,0.98)',
            }}
          />

          {/* Hinged left wooden trapdoor leaf swinging downward into the pit */}
          <div
            className="absolute transition-all duration-300 ease-in"
            style={{
              left: `${GATEHOUSE_ANCHORS.trapdoorPitBox.leftPct}%`,
              top: `${GATEHOUSE_ANCHORS.trapdoorPitBox.topPct}%`,
              width: `${GATEHOUSE_ANCHORS.trapdoorPitBox.widthPct / 2}%`,
              height: `${GATEHOUSE_ANCHORS.trapdoorPitBox.heightPct}%`,
              transformOrigin: 'left center',
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.18) skewY(18deg)' : 'scaleX(1)',
              background: setting.trapdoorLeafBg,
              borderRight: '2px solid #1e140c',
            }}
          />

          {/* Hinged right wooden trapdoor leaf swinging downward into the pit */}
          <div
            className="absolute transition-all duration-300 ease-in"
            style={{
              left: `${
                GATEHOUSE_ANCHORS.trapdoorPitBox.leftPct +
                GATEHOUSE_ANCHORS.trapdoorPitBox.widthPct / 2
              }%`,
              top: `${GATEHOUSE_ANCHORS.trapdoorPitBox.topPct}%`,
              width: `${GATEHOUSE_ANCHORS.trapdoorPitBox.widthPct / 2}%`,
              height: `${GATEHOUSE_ANCHORS.trapdoorPitBox.heightPct}%`,
              transformOrigin: 'right center',
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.18) skewY(-18deg)' : 'scaleX(1)',
              background: setting.trapdoorLeafBg,
              borderLeft: '2px solid #1e140c',
            }}
          />

          {/* Anchored Water Splash VFX strictly inside the open trapdoor pit (ZERO bounce, clean alpha!) */}
          {trapdoorOpen && showPitSplash && (
            <img
              key={splashKey}
              src="/images/logic-gate-keep/vfx-water-splash.png"
              alt="Moat Splash"
              className="pointer-events-none absolute h-auto"
              style={{
                left: '52.2%',
                bottom: '8.2%',
                width: '10.5%',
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
          <div className="pointer-events-none absolute inset-0 z-[26]">{bridgeLayer}</div>
        )}

        {/* ── LAYER 9 (Z-30): TRANSPARENT ENVIRONMENTAL VFX LAYER ── */}
        {vfxLayer && (
          <div className="pointer-events-none absolute inset-0 z-[30]">{vfxLayer}</div>
        )}

        {/* ── LAYER 10 (Z-35): FLOATING GAMEPLAY STATUS INDICATORS & CONTROLS ── */}
        {overlayLayer && <div className="absolute inset-0 z-[35]">{overlayLayer}</div>}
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
          { left: '14%', top: '58%', delay: '0s' },
          { left: '24%', top: '66%', delay: '0.9s' },
          { left: '32%', top: '52%', delay: '1.7s' },
          { left: '88%', top: '62%', delay: '0.5s' },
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
          { left: '18%', top: '44%', delay: '0.2s' },
          { left: '29%', top: '60%', delay: '1.1s' },
          { left: '42%', top: '34%', delay: '0.6s' },
          { left: '84%', top: '48%', delay: '1.4s' },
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

  // Eden golden sunlit motes
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {[
        { left: '16%', top: '36%', delay: '0.3s' },
        { left: '34%', top: '28%', delay: '1.2s' },
        { left: '78%', top: '32%', delay: '0.8s' },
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
