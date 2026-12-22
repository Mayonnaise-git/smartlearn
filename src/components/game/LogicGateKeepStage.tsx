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
  /** Physically pivot the Golden (TRUE) or Crimson (FALSE) mechanical lever handle */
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
 * Shared Royal Gatehouse Stage Renderer for ALL 4 settings (Dusk, Dread, Blight, Eden).
 * Matches the compact height & full-width framing of SmartLearn's first game (Syntax Valley)
 * so HUD + Stage + Dialogue + C++ Terminal ALL fit on one PC screen at 100% browser zoom!
 *
 * Mechanical linkage:
 *   - Golden Lever (TRUE) <-> Interlocking Gears & Pulleys <-> Counterweight Chains <-> Iron Portcullis
 *   - Red Lever (FALSE)   <-> Left Gear Cluster & Trapdoor Chain <-> Perspective Double-Leaf Trapdoor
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

  // Connected mechanism rotation angles:
  // Portcullis drives BOTH gear clusters + pulleys + counterweights;
  // Trapdoor drives the left gear cluster + trapdoor vertical chain!
  const gateTurns = portcullisOpen ? 180 : 0;
  const trapTurns = trapdoorOpen ? -210 : 0;
  const leftGearDeg = gateTurns + trapTurns;
  const rightGearDeg = -gateTurns + (trapdoorOpen ? 90 : 0);

  return (
    <div
      className={`relative flex w-full justify-center overflow-hidden border-2 bg-[#060911] ${
        borderClassOverride ?? setting.stageBorderClass
      } ${shaking ? 'animate-[shake_0.35s_ease-in-out_1]' : ''}`}
      style={{
        // Compact height matching Syntax Valley so HUD + Stage + Dialogue + C++ Terminal fit on 1 screen!
        height: 'clamp(265px, 41vh, 345px)',
      }}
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

      {/* Seamless full-width atmospheric wings matching the active setting so the stage fills 100% width like Game 1 */}
      <img
        src={setting.bgPath}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-sm"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(5,8,16,0.85) 0%, rgba(5,8,16,0.18) 18%, rgba(5,8,16,0.18) 82%, rgba(5,8,16,0.85) 100%)',
        }}
      />

      {/* Centered Pixel-Exact 16:9 Royal Gatehouse Viewport */}
      <div className="relative h-full aspect-[16/9] max-w-full shrink-0 overflow-hidden select-none shadow-[0_0_28px_rgba(0,0,0,0.85)]">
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

        {/* ── CONNECTED MECHANICAL GEARS, PULLEYS & CHAINS (Z-8) ── */}
        <div className="pointer-events-none absolute inset-0 z-[8]">
          {/* Left Pulley Wheel (x=547, y=378, d=62) */}
          <img
            src="/images/logic-gate-keep/pulley-left.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '40.70%',
              top: '50.00%',
              width: '4.61%',
              height: '8.20%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${leftGearDeg}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />
          {/* Left Big Gear (x=615, y=412, d=56) */}
          <img
            src="/images/logic-gate-keep/gear-left-big.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '45.76%',
              top: '54.50%',
              width: '4.17%',
              height: '7.41%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${-leftGearDeg * 1.15}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />
          {/* Left Small Upper Gear (x=657, y=384, d=38) */}
          <img
            src="/images/logic-gate-keep/gear-left-small.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '48.88%',
              top: '50.79%',
              width: '2.83%',
              height: '5.03%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${leftGearDeg * 1.5}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />
          {/* Right Big Gear (x=1016, y=366, d=72) */}
          <img
            src="/images/logic-gate-keep/gear-right-big.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '75.60%',
              top: '48.41%',
              width: '5.36%',
              height: '9.52%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${rightGearDeg}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />
          {/* Right Lower Gear (x=1066, y=428, d=56) */}
          <img
            src="/images/logic-gate-keep/gear-right-lower.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '79.32%',
              top: '56.61%',
              width: '4.17%',
              height: '7.41%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${-rightGearDeg * 1.25}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />
          {/* Right Pulley Wheel (x=1124, y=378, d=62) */}
          <img
            src="/images/logic-gate-keep/pulley-right.png"
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              left: '83.63%',
              top: '50.00%',
              width: '4.61%',
              height: '8.20%',
              imageRendering: 'pixelated',
              transform: `translate(-50%, -50%) rotate(${rightGearDeg}deg)`,
              transition: 'transform 620ms ease-in-out',
            }}
          />

          {/* Connected Moving Chain Links (Left Portcullis Chain, Right Portcullis Chain, Trapdoor Vertical Chain) */}
          <div
            className="absolute w-[3px] overflow-hidden"
            style={{
              left: '58.55%',
              top: '46.0%',
              height: '12.5%',
            }}
          >
            <div
              className="h-[180%] w-full"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(180deg, #94a3b8 0px, #94a3b8 3px, #1e293b 3px, #1e293b 6px)',
                transform: portcullisOpen ? 'translateY(-35%)' : 'translateY(0%)',
                transition: 'transform 600ms ease-in-out',
              }}
            />
          </div>
          <div
            className="absolute w-[3px] overflow-hidden"
            style={{
              left: '68.30%',
              top: '46.0%',
              height: '12.5%',
            }}
          >
            <div
              className="h-[180%] w-full"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(180deg, #94a3b8 0px, #94a3b8 3px, #1e293b 3px, #1e293b 6px)',
                transform: portcullisOpen ? 'translateY(-35%)' : 'translateY(0%)',
                transition: 'transform 600ms ease-in-out',
              }}
            />
          </div>
          {/* Trapdoor Vertical Release Chain (links Left Gear Cluster straight to Bridge Trapdoor!) */}
          <div
            className="absolute w-[3px] overflow-hidden"
            style={{
              left: '49.15%',
              top: '55.5%',
              height: '21.5%',
            }}
          >
            <div
              className="h-[180%] w-full"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(180deg, #cbd5e1 0px, #cbd5e1 3px, #0f172a 3px, #0f172a 6px)',
                transform: trapdoorOpen ? 'translateY(-32%)' : 'translateY(0%)',
                transition: 'transform 350ms ease-in-out',
              }}
            />
          </div>
        </div>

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

        {/* ── LAYER 4 (Z-14): PHYSICALLY PIVOTING GOLDEN & RED LEVERS ── */}
        {/* Masks the static painted lever stick ONLY while pulled, replacing it with a physically rotating mechanical handle */}
        {activeLever === 'golden' && (
          <div
            className="pointer-events-none absolute z-[13]"
            style={{
              left: '51.2%',
              top: '25.5%',
              width: '2.3%',
              height: '4.6%',
              background: '#4f4a4c',
              opacity: 0.94,
              borderRadius: '2px',
            }}
          />
        )}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: '52.5%',
            bottom: '68.6%',
            width: '1.2%',
            height: '5.2%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'golden' ? 'rotate(42deg)' : 'rotate(-24deg)',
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
              left: '70.8%',
              top: '26.2%',
              width: '2.4%',
              height: '4.8%',
              background: '#4f4a4c',
              opacity: 0.94,
              borderRadius: '2px',
            }}
          />
        )}
        <div
          className="pointer-events-none absolute z-[14]"
          style={{
            left: '72.2%',
            bottom: '67.8%',
            width: '1.2%',
            height: '5.2%',
          }}
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-300 ease-out"
            style={{
              transform: activeLever === 'red' ? 'rotate(42deg)' : 'rotate(-24deg)',
              opacity: activeLever === 'red' ? 1 : 0,
            }}
          >
            <div className="mx-auto h-full w-[3px] rounded-full border border-red-950 bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.9)]" />
            <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-red-950 bg-red-500 shadow-[0_0_8px_rgba(248,113,113,0.95)]" />
          </div>
        </div>

        {/* ── LAYER 5 (Z-18): STUDENT AVATAR ON BALCONY (BEHIND RAILING MASK, CLEARLY VISIBLE!) ── */}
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
        <div
          className="pointer-events-none absolute inset-0 z-[24]"
          style={{
            clipPath: GATEHOUSE_ANCHORS.trapdoorClipPolygon,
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
