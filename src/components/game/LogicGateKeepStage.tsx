'use client';

import React from 'react';
import {
  GATEHOUSE_ANCHORS,
  LOGIC_GATE_SETTINGS,
  LogicGateSettingId,
} from '@/lib/game-engine/logic-gate-keep-settings';

interface LogicGateKeepStageProps {
  settingId: LogicGateSettingId;
  /** Portcullis state: slides iron grate smoothly UP when true, DOWN when false */
  portcullisOpen?: boolean;
  /** Trapdoor state: swings double wooden leaves open when true */
  trapdoorOpen?: boolean;
  /** Highlight & tilt the Golden (TRUE) or Crimson (FALSE) lever on the balcony */
  activeLever?: 'none' | 'golden' | 'red';
  /** Screen shake on gate smash or boss blast */
  shaking?: boolean;
  /** Optional custom border override (e.g. Boss red border) */
  borderClassOverride?: string;
  /** Balcony actors (rendered BEHIND the pixel-exact setting balustrade mask!) */
  balconyLayer?: React.ReactNode;
  /** Bridge actors (travelers, bosses, judge, descending hero) */
  bridgeLayer?: React.ReactNode;
  /** Transparent VFX layer (moat water splash, impact starburst, arcane beam) */
  vfxLayer?: React.ReactNode;
  /** Floating badges, rune banners, skip buttons */
  overlayLayer?: React.ReactNode;
}

/**
 * Shared 16:9 Gatehouse Stage Renderer for ALL 4 settings (Dusk, Dread, Blight, Eden).
 * Enforces responsive viewport sizing, strict Z-index layering, pixel-exact balcony railing masking,
 * animated portcullis & wooden trapdoor, lever feedback, and per-setting atmosphere.
 */
export function LogicGateKeepStage({
  settingId,
  portcullisOpen = false,
  trapdoorOpen = false,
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
      className={`relative mx-auto w-full overflow-hidden rounded-sm border-2 bg-[#070a12] ${
        borderClassOverride ?? setting.stageBorderClass
      } ${shaking ? 'animate-[shake_0.35s_ease-in-out_1]' : ''}`}
      style={{
        // Responsive viewport cap so HUD + Stage + Dialogue + C++ Terminal fit cleanly on desktop screens
        maxWidth: 'min(100%, calc(52vh * 16 / 9))',
      }}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
        {/* ── Z-0: SETTING BACKGROUND ARTWORK (1344x756 exact 16:9) ── */}
        <img
          src={setting.bgPath}
          alt={setting.subtitle}
          className="absolute inset-0 z-0 h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* ── Z-5: SETTING-SPECIFIC AMBIENT ATMOSPHERE ── */}
        <SettingAmbientOverlay effect={setting.ambientEffect} />

        {/* Subtle setting-tuned vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[6]"
          style={{ background: setting.vignetteCss }}
        />

        {/* ── Z-10: ANIMATED PORTCULLIS ARCHWAY (OPENS & CLOSES SMOOTHLY) ── */}
        <div
          className="pointer-events-none absolute z-10 overflow-hidden"
          style={{
            left: `${GATEHOUSE_ANCHORS.portcullis.leftPct}%`,
            bottom: `${GATEHOUSE_ANCHORS.portcullis.bottomPct}%`,
            width: `${GATEHOUSE_ANCHORS.portcullis.widthPct}%`,
            height: `${GATEHOUSE_ANCHORS.portcullis.heightPct}%`,
            borderRadius: '50% 50% 2px 2px / 30% 30% 2px 2px',
          }}
        >
          {/* Dark castle interior tunnel revealed when portcullis lifts */}
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background: setting.archTunnelBg,
              boxShadow: portcullisOpen ? setting.archInnerGlow : 'none',
              opacity: portcullisOpen ? 1 : 0,
            }}
          />
          {/* Sliding iron portcullis bars */}
          <div
            className="absolute inset-0 transition-transform duration-700 ease-in-out"
            style={{
              transform: portcullisOpen ? 'translateY(-88%)' : 'translateY(0%)',
              opacity: portcullisOpen ? 0.95 : 0,
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(15,23,42,0.92) 0px, rgba(15,23,42,0.92) 3px, rgba(71,85,105,0.7) 3px, rgba(71,85,105,0.7) 5px, transparent 5px, transparent 13px), repeating-linear-gradient(0deg, rgba(15,23,42,0.92) 0px, rgba(15,23,42,0.92) 3px, rgba(71,85,105,0.65) 3px, rgba(71,85,105,0.65) 5px, transparent 5px, transparent 16px)',
              borderBottom: '3px solid #1e293b',
            }}
          />
        </div>

        {/* ── Z-12: ANIMATED DOUBLE-LEAF WOODEN TRAPDOOR ── */}
        <div
          className="pointer-events-none absolute z-[12] overflow-hidden"
          style={{
            left: `${GATEHOUSE_ANCHORS.trapdoor.leftPct}%`,
            bottom: `${GATEHOUSE_ANCHORS.trapdoor.bottomPct}%`,
            width: `${GATEHOUSE_ANCHORS.trapdoor.widthPct}%`,
            height: `${GATEHOUSE_ANCHORS.trapdoor.heightPct}%`,
          }}
        >
          {/* Dark moat drop pit revealed when leaves swing open */}
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: trapdoorOpen ? 1 : 0,
              background:
                'linear-gradient(180deg, rgba(3,7,18,0.96) 0%, rgba(12,24,38,0.92) 100%)',
              boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.95)',
              border: '1px solid rgba(120,53,15,0.85)',
            }}
          />
          {/* Left hinged wooden trapdoor leaf */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 origin-left transition-all duration-300"
            style={{
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.24) skewY(16deg)' : 'scaleX(1)',
              background: 'linear-gradient(90deg, #5c3a21 0%, #7c4f2b 75%, #3f2614 100%)',
              borderRight: '2px solid #1f2937',
              borderTop: '2px solid #92400e',
            }}
          />
          {/* Right hinged wooden trapdoor leaf */}
          <div
            className="absolute inset-y-0 right-0 w-1/2 origin-right transition-all duration-300"
            style={{
              opacity: trapdoorOpen ? 1 : 0,
              transform: trapdoorOpen ? 'scaleX(0.24) skewY(-16deg)' : 'scaleX(1)',
              background: 'linear-gradient(270deg, #5c3a21 0%, #7c4f2b 75%, #3f2614 100%)',
              borderLeft: '2px solid #1f2937',
              borderTop: '2px solid #92400e',
            }}
          />
        </div>

        {/* ── Z-14: ANIMATED GOLDEN & RED LEVER INDICATORS ON BALCONY ── */}
        {/* Golden Lever (TRUE / OPEN GATE) */}
        <div
          className="pointer-events-none absolute z-[14] transition-all duration-300"
          style={{
            left: '51.6%',
            bottom: '66.8%',
            width: '2.4%',
            height: '6.5%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300"
            style={{
              transform: activeLever === 'golden' ? 'rotate(48deg) scale(1.12)' : 'rotate(-18deg)',
              opacity: activeLever === 'golden' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-1 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,1)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-amber-900 bg-amber-300 shadow-[0_0_14px_rgba(251,191,36,1)]" />
          </div>
        </div>

        {/* Red Lever (FALSE / TRAPDOOR) */}
        <div
          className="pointer-events-none absolute z-[14] transition-all duration-300"
          style={{
            left: '70.8%',
            bottom: '66.8%',
            width: '2.4%',
            height: '6.5%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300"
            style={{
              transform: activeLever === 'red' ? 'rotate(-48deg) scale(1.12)' : 'rotate(18deg)',
              opacity: activeLever === 'red' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-1 rounded-full bg-red-400 shadow-[0_0_12px_rgba(248,113,113,1)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-red-950 bg-red-400 shadow-[0_0_14px_rgba(248,113,113,1)]" />
          </div>
        </div>

        {/* ── Z-18: BALCONY AVATAR LAYER (BEHIND RAILING MASK) ── */}
        {balconyLayer && (
          <div className="pointer-events-none absolute inset-0 z-[18]">{balconyLayer}</div>
        )}

        {/* ── Z-22: PIXEL-EXACT FOREGROUND BALCONY RAILING MASK (ALL 4 SETTINGS!) ── */}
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

        {/* ── Z-25: BRIDGE ACTORS LAYER (TRAVELERS, 3x BOSSES, JUDGE, HERO) ── */}
        {bridgeLayer && (
          <div className="pointer-events-none absolute inset-0 z-[25]">{bridgeLayer}</div>
        )}

        {/* ── Z-30: TRANSPARENT VFX LAYER ── */}
        {vfxLayer && (
          <div className="pointer-events-none absolute inset-0 z-[30]">{vfxLayer}</div>
        )}

        {/* ── Z-35: FLOATING OVERLAYS (RUNES, BOSS BANNER, SKIP BUTTONS) ── */}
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
