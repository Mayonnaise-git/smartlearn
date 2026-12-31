'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCompanionAnimationConfig,
  type CompanionAnimCategory,
  type CompanionAnimState,
  type SpriteSheetTrack,
  type WorldChoreoStep,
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
  /**
   * Optional world-space stage-percentage choreography (takes precedence over local px choreography).
   * Continuously drives onWorldPositionChange(xPct, yPct) for real melee approach & dynamic Y-axis depth sorting!
   */
  worldChoreography?: WorldChoreoStep[];
  /** Called at 60fps whenever ground-plane (xPct, yPct) changes during world choreography */
  onWorldPositionChange?: (xPct: number, yPct: number) => void;
  /** Fired ONCE on the exact weapon-impact / projectile-release animation frame */
  onImpact?: () => void;
  /** Optional combat-ready stance highlight (e.g. hover in battle) */
  combatReady?: boolean;
  /** Incrementing trigger ID so a new attack/jump can start cleanly after the previous completes */
  actionTriggerKey?: number;
  /** Incrementing trigger ID for damage events so HURT plays once per hit without restarting mid-hurt */
  hurtTriggerKey?: number;
  /** Width multiplier (defaults to classProfile.bodyBuild.widthMult) */
  widthMult?: number;
  /** Optional CSS filter (drop-shadow / hover glow) */
  filter?: string;
  /** Embed a tight ground contact shadow directly beneath the companion's boots that tracks movement & jumps */
  showGroundShadow?: boolean;
  /** Optional glow color for the embedded ground shadow when hovered/attacking */
  shadowGlowRgba?: string;
  /** Called when a non-looping ATTACKING, JUMPING, or HURT animation finishes */
  onActionComplete?: (completedState: 'ATTACKING' | 'JUMPING' | 'HURT') => void;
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
    case 'HURT':
      return 'hurt';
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
  worldChoreography,
  onWorldPositionChange,
  onImpact,
  combatReady = false,
  actionTriggerKey = 0,
  hurtTriggerKey = 0,
  widthMult,
  filter,
  showGroundShadow = false,
  shadowGlowRgba,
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
  const lockedActionRef = useRef<'ATTACKING' | 'JUMPING' | 'HURT' | null>(null);
  const lastTriggerKeyRef = useRef<number>(actionTriggerKey);
  const lastHurtTriggerKeyRef = useRef<number>(hurtTriggerKey);
  const rafRef = useRef<number | null>(null);
  const onActionCompleteRef = useRef(onActionComplete);
  const onWorldPositionChangeRef = useRef(onWorldPositionChange);
  const onImpactRef = useRef(onImpact);
  const worldChoreoRef = useRef(worldChoreography);
  onActionCompleteRef.current = onActionComplete;
  onWorldPositionChangeRef.current = onWorldPositionChange;
  onImpactRef.current = onImpact;
  worldChoreoRef.current = worldChoreography;

  requestedStateRef.current = requestedState;

  // State-transition arbiter with priority enforcement
  useEffect(() => {
    const locked = lockedActionRef.current;

    // ATTACKING has highest priority: never interrupted by idle/walk/run/hurt, never restarts mid-attack
    if (locked === 'ATTACKING') {
      return;
    }

    // HURT completes its full 8-frame supplied cycle without restarting on consecutive hits or being overridden by idle
    if (locked === 'HURT') {
      return;
    }

    // JUMPING completes its full lifecycle without restarting midair (ATTACKING or HURT may preempt)
    if (locked === 'JUMPING' && requestedState !== 'ATTACKING' && requestedState !== 'HURT') {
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

    if (requestedState === 'HURT') {
      // Prevent re-triggering the same damage event once completed
      if (hurtTriggerKey > 0 && lastHurtTriggerKeyRef.current === hurtTriggerKey) {
        return;
      }
      lastHurtTriggerKeyRef.current = hurtTriggerKey;
      lockedActionRef.current = 'HURT';
      activeStateRef.current = 'HURT';
      setActiveState('HURT');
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
  }, [requestedState, actionTriggerKey, hurtTriggerKey]);

  // 60fps requestAnimationFrame playback engine with smooth sub-frame choreography interpolation
  useEffect(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (!config) return;

    let cancelled = false;
    const category = stateToCategory(activeState);
    const track = config.animations[category];

    // Grounded combat-ready stance on hover (attack col 0)
    if (activeState === 'WIELDING_IDLE' && combatReady && config.animations.attack) {
      setPlayback({ category: 'attack', frameCol: 0, dx: 0, dy: 0 });
      return;
    }

    // Multi-phase world-space battle choreography (real melee approach, jump attacks, dynamic Y-depth, synced onImpact)
    if (
      activeState === 'ATTACKING' &&
      useBattleChoreography &&
      worldChoreoRef.current &&
      worldChoreoRef.current.length > 0 &&
      config.animations.attack
    ) {
      const steps = worldChoreoRef.current;
      const totalMs = steps.reduce((acc, s) => acc + s.durationMs, 0);
      const impactStepIdx = steps.findIndex((s) => s.isImpactFrame);
      const startTime = performance.now();
      let impactFired = false;

      const tickWorldChoreo = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        if (elapsed >= totalMs) {
          if (!impactFired && impactStepIdx >= 0) {
            impactFired = true;
            onImpactRef.current?.();
          }
          const last = steps[steps.length - 1];
          onWorldPositionChangeRef.current?.(last.xPct, last.yPct);
          setPlayback({ category: 'wielding_idle', frameCol: 0, dx: 0, dy: 0 });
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

        let accum = 0;
        let stepIdx = 0;
        for (let i = 0; i < steps.length; i++) {
          if (elapsed < accum + steps[i].durationMs) {
            stepIdx = i;
            break;
          }
          accum += steps[i].durationMs;
        }

        const step = steps[stepIdx];
        const prevStep = stepIdx > 0 ? steps[stepIdx - 1] : step;
        const localT = Math.min(1, Math.max(0, (elapsed - accum) / Math.max(1, step.durationMs)));

        const xPct = prevStep.xPct + (step.xPct - prevStep.xPct) * localT;
        const yPct = prevStep.yPct + (step.yPct - prevStep.yPct) * localT;
        const jumpDyPx = prevStep.jumpDyPx + (step.jumpDyPx - prevStep.jumpDyPx) * localT;

        // Fire synchronized onImpact ONCE as soon as we reach (or pass) the impact frame — never skipped on lag spikes
        if (!impactFired && impactStepIdx >= 0 && stepIdx >= impactStepIdx) {
          impactFired = true;
          onImpactRef.current?.();
        }

        // Continuously update battlefield ground position & Y-axis depth sorting
        onWorldPositionChangeRef.current?.(xPct, yPct);

        // Local dx stays 0 (stage wrapper moves cleanly in % coordinates); dy applies airborne jump arc only!
        setPlayback((prev) =>
          prev.category === step.category &&
          prev.frameCol === step.frameCol &&
          prev.dx === 0 &&
          Math.abs(prev.dy - jumpDyPx) < 0.25
            ? prev
            : { category: step.category, frameCol: step.frameCol, dx: 0, dy: jumpDyPx }
        );
        rafRef.current = window.requestAnimationFrame(tickWorldChoreo);
      };

      rafRef.current = window.requestAnimationFrame(tickWorldChoreo);
      return () => {
        cancelled = true;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    // Multi-phase class battle choreography with continuous 60fps dx/dy interpolation (local fallback)
    if (
      activeState === 'ATTACKING' &&
      useBattleChoreography &&
      config.animations.attack
    ) {
      const steps = config.classProfile.choreography;
      const totalMs = steps.reduce((acc, s) => acc + s.durationMs, 0);
      const startTime = performance.now();

      const tickChoreo = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        if (elapsed >= totalMs) {
          setPlayback({ category: 'wielding_idle', frameCol: 0, dx: 0, dy: 0 });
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

        let accum = 0;
        let stepIdx = 0;
        for (let i = 0; i < steps.length; i++) {
          if (elapsed < accum + steps[i].durationMs) {
            stepIdx = i;
            break;
          }
          accum += steps[i].durationMs;
        }

        const step = steps[stepIdx];
        const prevDx = stepIdx > 0 ? steps[stepIdx - 1].dx : 0;
        const prevDy = stepIdx > 0 ? steps[stepIdx - 1].dy : 0;
        const localT = Math.min(1, Math.max(0, (elapsed - accum) / Math.max(1, step.durationMs)));
        const dx = prevDx + (step.dx - prevDx) * localT;
        const dy = prevDy + (step.dy - prevDy) * localT;

        setPlayback((prev) =>
          prev.category === step.category &&
          prev.frameCol === step.frameCol &&
          Math.abs(prev.dx - dx) < 0.25 &&
          Math.abs(prev.dy - dy) < 0.25
            ? prev
            : { category: step.category, frameCol: step.frameCol, dx, dy }
        );
        rafRef.current = window.requestAnimationFrame(tickChoreo);
      };

      rafRef.current = window.requestAnimationFrame(tickChoreo);
      return () => {
        cancelled = true;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    // Standard track playback (WIELDING_IDLE, WALKING, RUNNING, JUMPING, HURT, or in-place ATTACKING)
    if (!track || failedSrcs[track.src]) {
      setPlayback({ category, frameCol: 0, dx: 0, dy: 0 });
      if (activeState === 'ATTACKING' || activeState === 'JUMPING' || activeState === 'HURT') {
        const doneState = activeState;
        const fallbackMs = activeState === 'ATTACKING' ? 760 : activeState === 'HURT' ? 640 : 560;
        const startTime = performance.now();
        const tickFallback = (now: number) => {
          if (cancelled) return;
          if (now - startTime >= fallbackMs) {
            lockedActionRef.current = null;
            const nextState =
              requestedStateRef.current === doneState
                ? 'WIELDING_IDLE'
                : requestedStateRef.current;
            activeStateRef.current = nextState;
            setActiveState(nextState);
            onActionCompleteRef.current?.(doneState);
            return;
          }
          rafRef.current = window.requestAnimationFrame(tickFallback);
        };
        rafRef.current = window.requestAnimationFrame(tickFallback);
      }
      return () => {
        cancelled = true;
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    const totalTrackMs = track.frames.reduce(
      (sum, _, i) => sum + (track.durationsMs[i] ?? track.durationsMs[track.durationsMs.length - 1] ?? 100),
      0
    );
    const startTime = performance.now();

    const tickTrack = (now: number) => {
      if (cancelled) return;
      let elapsed = now - startTime;

      if (!track.loop && elapsed >= totalTrackMs) {
        const doneState: 'ATTACKING' | 'JUMPING' | 'HURT' =
          activeState === 'ATTACKING'
            ? 'ATTACKING'
            : activeState === 'HURT'
              ? 'HURT'
              : 'JUMPING';
        lockedActionRef.current = null;
        const nextState =
          requestedStateRef.current === doneState
            ? 'WIELDING_IDLE'
            : requestedStateRef.current;
        activeStateRef.current = nextState;
        setActiveState(nextState);
        onActionCompleteRef.current?.(doneState);
        return;
      }

      if (track.loop && totalTrackMs > 0) {
        elapsed = elapsed % totalTrackMs;
      }

      let accum = 0;
      let frameCol = track.frames[0] ?? 0;
      for (let i = 0; i < track.frames.length; i++) {
        const d = track.durationsMs[i] ?? track.durationsMs[track.durationsMs.length - 1] ?? 100;
        if (elapsed < accum + d || i === track.frames.length - 1) {
          frameCol = track.frames[i] ?? 0;
          break;
        }
        accum += d;
      }

      setPlayback((prev) =>
        prev.category === category && prev.frameCol === frameCol && prev.dx === 0 && prev.dy === 0
          ? prev
          : { category, frameCol, dx: 0, dy: 0 }
      );
      rafRef.current = window.requestAnimationFrame(tickTrack);
    };

    rafRef.current = window.requestAnimationFrame(tickTrack);
    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [config, activeState, combatReady, useBattleChoreography, failedSrcs]);

  if (!config) return null;

  const effectiveWidthMult = widthMult ?? config.classProfile.bodyBuild.widthMult;
  const activeTrack: SpriteSheetTrack | undefined = config.animations[playback.category];
  const canRenderSheet = Boolean(activeTrack && !failedSrcs[activeTrack.src]);

  // ── ANIMATED SPRITE SHEET RENDERER (Embedded Ground Shadow + Zero Weapon Duplication) ──
  if (canRenderSheet && activeTrack) {
    const { row, cols, totalRows, bottomPadPct } = activeTrack;
    const jumpShadowScale = Math.max(0.55, 1 + playback.dy / 85);
    return (
      <div className={`relative aspect-square h-full ${className}`}>
        {/* Embedded Contact Shadow locked tightly under both boots, tracking dx & shrinking on jump dy */}
        {showGroundShadow && (
          <div
            className="pointer-events-none absolute bottom-[-2px] left-1/2 z-0 rounded-full"
            style={{
              width: `${Math.round(54 * effectiveWidthMult)}%`,
              height: '9.5%',
              transform: `translate3d(calc(-50% + ${playback.dx.toFixed(1)}px), 0, 0) scale(${jumpShadowScale.toFixed(3)})`,
              background: shadowGlowRgba
                ? `radial-gradient(ellipse at center, ${shadowGlowRgba} 0%, rgba(0,0,0,0.45) 55%, transparent 78%)`
                : 'radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.38) 52%, transparent 78%)',
              filter: shadowGlowRgba ? 'blur(1px)' : 'blur(1.5px)',
              willChange: 'transform',
            }}
          />
        )}

        <div
          className="relative z-10 h-full w-full overflow-hidden"
          style={{
            transform: `translate3d(${playback.dx.toFixed(1)}px, ${playback.dy.toFixed(1)}px, 0) translateY(${bottomPadPct.toFixed(2)}%)${
              effectiveWidthMult !== 1 ? ` scaleX(${effectiveWidthMult})` : ''
            }`,
            transformOrigin: 'bottom center',
            filter,
            willChange: 'transform',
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
              transform: `translate3d(-${(playback.frameCol * 100) / cols}%, -${(row * 100) / totalRows}%, 0)`,
              willChange: 'transform',
            }}
          />
        </div>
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
