'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCompanionAnimationConfig,
  type CompanionAnimCategory,
  type CompanionAnimState,
  type SpriteSheetTrack,
} from '@/lib/game-engine/companion-animation-registry';
import type { BossWeaponClass } from '@/lib/game-engine/boss-fight-data';

/**
 * Fallback weapon grip anchoring used ONLY when rendering a companion's static
 * idle/attack sprite (never rendered when the companion's animated sheet already
 * embeds the weapon natively in its hands).
 */
export function getStaticWeaponHoldStyle(
  weaponClass: BossWeaponClass,
  isAttacking: boolean
): React.CSSProperties {
  switch (weaponClass) {
    case 'sword':
      return {
        left: isAttacking ? '74%' : '68%',
        top: isAttacking ? '44%' : '57%',
        height: '28%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '18% 52%',
        transform: isAttacking ? 'rotate(10deg) scale(1.08)' : 'rotate(-42deg)',
      };
    case 'staff':
      return {
        left: isAttacking ? '68%' : '58%',
        top: isAttacking ? '38%' : '50%',
        height: '32%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '42% 50%',
        transform: isAttacking ? 'rotate(-22deg) scale(1.06)' : 'rotate(-78deg)',
      };
    case 'bow':
      return {
        left: isAttacking ? '66%' : '54%',
        top: isAttacking ? '38%' : '45%',
        height: '32%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '50% 50%',
        transform: isAttacking ? 'rotate(90deg) scale(1.06)' : 'rotate(82deg)',
      };
    case 'dagger':
      return {
        left: isAttacking ? '76%' : '70%',
        top: isAttacking ? '48%' : '61%',
        height: '20%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '20% 52%',
        transform: isAttacking ? 'rotate(8deg) scale(1.1)' : 'rotate(-26deg)',
      };
    case 'axe':
      return {
        left: isAttacking ? '68%' : '60%',
        top: isAttacking ? '42%' : '52%',
        height: '36%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '22% 52%',
        transform: isAttacking ? 'rotate(24deg) scale(1.1)' : 'rotate(-54deg)',
      };
  }
}

export interface CompanionAnimatorProps {
  /** Registered character ID (0..19 or any future dynamically registered companion) */
  characterId: number;
  /** Desired animation state driven by gameplay events */
  requestedState: CompanionAnimState;
  /**
   * When true and requestedState === 'ATTACKING', plays the full multi-phase
   * class battle choreography (approach -> attack -> recovery/return).
   * When false, plays the standalone 8-frame attack animation in place.
   */
  useBattleChoreography?: boolean;
  /** Optional combat-ready stance highlight (e.g. hover in battle) */
  combatReady?: boolean;
  /** Incrementing trigger ID so a new attack/jump can start cleanly after the previous completes */
  actionTriggerKey?: number;
  /** Width multiplier (defaults to classProfile.bodyBuild.widthMult) */
  widthMult?: number;
  /** Optional CSS filter (drop-shadow / hover glow) */
  filter?: string;
  /** Called when a non-looping ATTACKING or JUMPING animation finishes */
  onActionComplete?: (completedState: 'ATTACKING' | 'JUMPING') => void;
  className?: string;
}

interface PlaybackFrame {
  category: CompanionAnimCategory;
  frameCol: number;
  dx: number;
  dy: number;
}

function stateToCategory(state: CompanionAnimState): CompanionAnimCategory {
  switch (state) {
    case 'WALKING':
      return 'walk';
    case 'RUNNING':
      return 'run';
    case 'JUMPING':
      return 'jump';
    case 'ATTACKING':
      return 'attack';
    case 'WIELDING_IDLE':
    default:
      return 'wielding_idle';
  }
}

/**
 * Centralized Data-Driven Companion Animation Renderer & State Machine.
 * - Reads all animation tracks, frame dimensions, class timings, and weapon rules
 *   directly from the companion animation registry.
 * - Enforces strict state priorities (ATTACKING cannot be interrupted by idle/walk;
 *   JUMPING never restarts midair).
 * - Never duplicates weapons when the active sheet embeds them natively.
 * - Falls back cleanly to the companion's own static sprite if an animation sheet
 *   is missing or fails to load (never substituting another companion's sprite).
 */
export function CompanionAnimator({
  characterId,
  requestedState,
  useBattleChoreography = false,
  combatReady = false,
  actionTriggerKey = 0,
  widthMult,
  filter,
  onActionComplete,
  className = '',
}: CompanionAnimatorProps) {
  const config = useMemo(() => getCompanionAnimationConfig(characterId), [characterId]);

  const [activeState, setActiveState] = useState<CompanionAnimState>(requestedState);
  const [playback, setPlayback] = useState<PlaybackFrame>({
    category: stateToCategory(requestedState),
    frameCol: 0,
    dx: 0,
    dy: 0,
  });
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  // Refs for strict state-machine priority & zero timer accumulation
  const activeStateRef = useRef<CompanionAnimState>(activeState);
  const requestedStateRef = useRef<CompanionAnimState>(requestedState);
  const lockedActionRef = useRef<'ATTACKING' | 'JUMPING' | null>(null);
  const lastTriggerKeyRef = useRef<number>(actionTriggerKey);
  const timerRef = useRef<number | null>(null);
  const onActionCompleteRef = useRef(onActionComplete);
  onActionCompleteRef.current = onActionComplete;

  requestedStateRef.current = requestedState;

  // State-transition arbiter with priority enforcement
  useEffect(() => {
    const locked = lockedActionRef.current;

    // ATTACKING has highest priority: never interrupted by idle/walk/run, never restarts mid-attack
    if (locked === 'ATTACKING') {
      return;
    }

    // JUMPING completes its full lifecycle without restarting midair (only ATTACKING may preempt)
    if (locked === 'JUMPING' && requestedState !== 'ATTACKING') {
      return;
    }

    if (requestedState === 'ATTACKING') {
      // Prevent re-triggering if already attacking with the same trigger key
      if (activeStateRef.current === 'ATTACKING' && lastTriggerKeyRef.current === actionTriggerKey) {
        return;
      }
      lastTriggerKeyRef.current = actionTriggerKey;
      lockedActionRef.current = 'ATTACKING';
      activeStateRef.current = 'ATTACKING';
      setActiveState('ATTACKING');
      return;
    }

    if (requestedState === 'JUMPING') {
      if (activeStateRef.current === 'JUMPING' && lastTriggerKeyRef.current === actionTriggerKey) {
        return;
      }
      lastTriggerKeyRef.current = actionTriggerKey;
      lockedActionRef.current = 'JUMPING';
      activeStateRef.current = 'JUMPING';
      setActiveState('JUMPING');
      return;
    }

    // Normal transitions between WIELDING_IDLE, WALKING, RUNNING
    if (activeStateRef.current !== requestedState) {
      activeStateRef.current = requestedState;
      setActiveState(requestedState);
    }
  }, [requestedState, actionTriggerKey]);

  // Frame-playback engine for the active state
  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!config) return;

    let cancelled = false;
    const category = stateToCategory(activeState);
    const track = config.animations[category];

    // If combat-ready hover stance is active while in WIELDING_IDLE and attack track exists,
    // hold grounded combat-ready frame (attack col 0) cleanly without bouncing
    if (activeState === 'WIELDING_IDLE' && combatReady && config.animations.attack) {
      setPlayback({ category: 'attack', frameCol: 0, dx: 0, dy: 0 });
      return;
    }

    // Multi-phase class battle choreography when ATTACKING in battle
    if (
      activeState === 'ATTACKING' &&
      useBattleChoreography &&
      config.animations.attack
    ) {
      const steps = config.classProfile.choreography;
      let idx = 0;

      const tickChoreo = () => {
        if (cancelled) return;
        const step = steps[idx];
        if (!step) {
          lockedActionRef.current = null;
          const nextState =
            requestedStateRef.current === 'ATTACKING'
              ? 'WIELDING_IDLE'
              : requestedStateRef.current;
          activeStateRef.current = nextState;
          setActiveState(nextState);
          onActionCompleteRef.current?.('ATTACKING');
          return;
        }
        setPlayback({
          category: step.category,
          frameCol: step.frameCol,
          dx: step.dx,
          dy: step.dy,
        });
        idx += 1;
        timerRef.current = window.setTimeout(tickChoreo, step.durationMs);
      };

      tickChoreo();
      return () => {
        cancelled = true;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }

    // Standard track playback (WIELDING_IDLE, WALKING, RUNNING, JUMPING, or in-place ATTACKING)
    if (!track || failedSrcs[track.src]) {
      // No animated sheet for this category — static fallback; release lock cleanly if action state
      setPlayback({ category, frameCol: 0, dx: 0, dy: 0 });
      if (activeState === 'ATTACKING' || activeState === 'JUMPING') {
        const doneState = activeState;
        const fallbackMs = activeState === 'ATTACKING' ? 760 : 560;
        timerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          lockedActionRef.current = null;
          const nextState =
            requestedStateRef.current === doneState
              ? 'WIELDING_IDLE'
              : requestedStateRef.current;
          activeStateRef.current = nextState;
          setActiveState(nextState);
          onActionCompleteRef.current?.(doneState);
        }, fallbackMs);
      }
      return () => {
        cancelled = true;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
    }

    let idx = 0;
    const tickTrack = () => {
      if (cancelled) return;
      const frameCol = track.frames[idx] ?? 0;
      const durationMs = track.durationsMs[idx] ?? track.durationsMs[track.durationsMs.length - 1] ?? 100;

      setPlayback({ category, frameCol, dx: 0, dy: 0 });
      idx += 1;

      if (idx < track.frames.length) {
        timerRef.current = window.setTimeout(tickTrack, durationMs);
      } else if (track.loop) {
        idx = 0;
        timerRef.current = window.setTimeout(tickTrack, durationMs);
      } else {
        // Non-looping action (ATTACKING or JUMPING) completed full sequence including recovery frames
        timerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          const doneState = activeState === 'ATTACKING' ? 'ATTACKING' : 'JUMPING';
          lockedActionRef.current = null;
          const nextState =
            requestedStateRef.current === doneState
              ? 'WIELDING_IDLE'
              : requestedStateRef.current;
          activeStateRef.current = nextState;
          setActiveState(nextState);
          onActionCompleteRef.current?.(doneState);
        }, durationMs);
      }
    };

    tickTrack();
    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [config, activeState, combatReady, useBattleChoreography, failedSrcs]);

  if (!config) return null;

  const effectiveWidthMult = widthMult ?? config.classProfile.bodyBuild.widthMult;
  const activeTrack: SpriteSheetTrack | undefined = config.animations[playback.category];
  const canRenderSheet = Boolean(activeTrack && !failedSrcs[activeTrack.src]);

  // ── ANIMATED SPRITE SHEET RENDERER (Zero Weapon Duplication) ──
  if (canRenderSheet && activeTrack) {
    const { row, cols, totalRows, bottomPadPct } = activeTrack;
    return (
      <div
        className={`relative aspect-square h-full overflow-hidden ${className}`}
        style={{
          transform: `translate(${playback.dx}px, ${playback.dy}px) translateY(${bottomPadPct.toFixed(2)}%)${
            effectiveWidthMult !== 1 ? ` scaleX(${effectiveWidthMult})` : ''
          }`,
          transformOrigin: 'bottom center',
          transition:
            activeState === 'ATTACKING' && useBattleChoreography
              ? 'transform 65ms linear, filter 120ms ease-out'
              : 'filter 150ms ease-out',
          filter,
        }}
      >
        <img
          src={activeTrack.src}
          alt={config.name}
          draggable={false}
          onError={() =>
            setFailedSrcs((prev) =>
              prev[activeTrack.src] ? prev : { ...prev, [activeTrack.src]: true }
            )
          }
          className="pixel-crisp pointer-events-none block max-w-none select-none"
          style={{
            width: `${cols * 100}%`,
            height: `${totalRows * 100}%`,
            transform: `translate(-${(playback.frameCol * 100) / cols}%, -${(row * 100) / totalRows}%)`,
          }}
        />
      </div>
    );
  }

  // ── CHARACTER-SPECIFIC STATIC FALLBACK (Never substitutes another companion) ──
  const isAttackVisual = activeState === 'ATTACKING';
  return (
    <div
      className={`relative inline-flex h-full items-end justify-center transition-all duration-150 ${className}`}
      style={{
        transform: effectiveWidthMult !== 1 ? `scaleX(${effectiveWidthMult})` : undefined,
        transformOrigin: 'bottom center',
        filter,
      }}
    >
      <img
        src={isAttackVisual ? config.staticSprites.attack : config.staticSprites.idle}
        alt={config.name}
        className="pixel-crisp block h-full w-auto max-w-none object-contain"
        draggable={false}
      />
      <img
        src={config.staticSprites.weapon}
        alt={`${config.name} ${config.weaponClass}`}
        style={getStaticWeaponHoldStyle(config.weaponClass, isAttackVisual)}
        className="pixel-crisp pointer-events-none absolute object-contain"
        draggable={false}
      />
    </div>
  );
}
