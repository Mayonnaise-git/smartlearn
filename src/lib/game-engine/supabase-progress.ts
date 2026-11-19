
import { createClient } from '../supabase/client';
import type { SavedRealmProgress } from './types';
import { normalizeBestScore } from './progress';

interface RealmProgressRow {
    scenario_id: string;
    progress: SavedRealmProgress | null;
}

const LEGACY_STORAGE_PREFIX = 'smartlearn-game-progress:';
/**
 * Canonical Adventure Mode scenarios use the cp1_, ds_, and dbm_ prefixes.
 * Older generic scenario IDs (arrays, loops, sequential, etc.) are retained
 * for historical compatibility but are not included in current Adventure XP.
 */
export function isCanonicalAdventureScenario(scenarioId: string): boolean {
    const id = String(scenarioId || '').toLowerCase();
    return id.startsWith('cp1_') || id.startsWith('ds_') || id.startsWith('dbm_');
}

export function calculateCanonicalAdventureXp(
    progressByScenario: Record<string, SavedRealmProgress>
): number {
    return Object.entries(progressByScenario).reduce((total, [scenarioId, progress]) => {
        if (!isCanonicalAdventureScenario(scenarioId)) return total;
        return total + Math.max(0, Number(progress?.xp) || 0);
    }, 0);
}


/**
 * Count relics only for the canonical Adventure Mode realm/difficulty pairs.
 * Legacy generic scenario IDs are intentionally excluded so all screens show
 * the same current collection total without deleting historical progress.
 */
export function calculateCanonicalAdventureRelicCount(
    progressByScenario: Record<string, SavedRealmProgress>,
    scenarios: Array<{ id: string; difficultyTier: 'easy' | 'intermediate' | 'advanced' }>
): number {
    const tierSuffix: Record<'easy' | 'intermediate' | 'advanced', string> = {
        easy: 'struggling',
        intermediate: 'moderate',
        advanced: 'confident',
    };

    return scenarios.filter((scenario) => {
        const difficultyProgress =
            progressByScenario[`${scenario.id}::${tierSuffix[scenario.difficultyTier]}`];
        const legacyScenarioProgress = progressByScenario[scenario.id];
        return Boolean(
            (difficultyProgress || legacyScenarioProgress)?.relicUnlocked
        );
    }).length;
}


function sanitizeProgress(
    value: SavedRealmProgress | null | undefined
): SavedRealmProgress | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    return {
        ...value,
        bestScore: normalizeBestScore(value),
        xp: Math.max(0, Number(value.xp) || 0),
        stars: Math.max(0, Math.min(3, Number(value.stars) || 0)),
        attempts: Math.max(0, Number(value.attempts) || 0),
        completed: Boolean(value.completed),
        relicUnlocked: Boolean(value.relicUnlocked),
    };
}

function mergeProgress(
    cloud: SavedRealmProgress,
    legacy: SavedRealmProgress
): SavedRealmProgress {
    const cloudScore = normalizeBestScore(cloud);
    const legacyScore = normalizeBestScore(legacy);

    const useLegacyRelic =
        legacy.relicUnlocked && !cloud.relicUnlocked;

    return {
        ...cloud,
        completed: Boolean(cloud.completed || legacy.completed),
        bestScore: Math.max(cloudScore, legacyScore),
        xp: Math.max(Number(cloud.xp) || 0, Number(legacy.xp) || 0),
        stars: Math.max(Number(cloud.stars) || 0, Number(legacy.stars) || 0),
        attempts: Math.max(Number(cloud.attempts) || 0, Number(legacy.attempts) || 0),
        relicUnlocked: Boolean(cloud.relicUnlocked || legacy.relicUnlocked),
        relicName: useLegacyRelic
            ? legacy.relicName
            : cloud.relicName || legacy.relicName,
        lastPlayedAt:
            (cloud.lastPlayedAt || '') >= (legacy.lastPlayedAt || '')
                ? cloud.lastPlayedAt
                : legacy.lastPlayedAt,
    };
}

function loadLegacyProgress(
    profileId: string
): Record<string, SavedRealmProgress> {
    if (typeof window === 'undefined') return {};

    try {
        const raw = localStorage.getItem(
            `${LEGACY_STORAGE_PREFIX}${profileId}`
        );

        if (!raw) return {};

        const parsed: unknown = JSON.parse(raw);

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return {};
        }

        const result: Record<string, SavedRealmProgress> = {};

        for (const [scenarioId, value] of Object.entries(parsed)) {
            const progress = sanitizeProgress(value as SavedRealmProgress);

            if (scenarioId && progress) {
                result[scenarioId] = progress;
            }
        }

        return result;
    } catch (error) {
        console.warn('Could not read legacy realm progress:', error);
        return {};
    }
}

export async function loadRealmProgressFromSupabase(
    profileId: string
): Promise<Record<string, SavedRealmProgress>> {
    if (!profileId) {
        throw new Error('A signed-in student profile is required.');
    }

    const supabase = createClient();

    const { data, error } = await supabase
        .from('student_realm_progress')
        .select('scenario_id, progress')
        .eq('student_id', profileId);

    if (error) {
        throw new Error(
            `Could not load realm progress from Supabase: ${error.message}`
        );
    }

    const result: Record<string, SavedRealmProgress> = {};

    for (const row of (data ?? []) as RealmProgressRow[]) {
        if (!row.scenario_id) continue;

        const progress = sanitizeProgress(row.progress);

        if (progress) {
            result[row.scenario_id] = progress;
        }
    }

    // Merge older browser-local records without replacing better cloud records.
    const legacy = loadLegacyProgress(profileId);
    const merged = { ...result };
    const rowsToSave: {
        student_id: string;
        scenario_id: string;
        progress: SavedRealmProgress;
        updated_at: string;
    }[] = [];

    for (const [scenarioId, oldProgress] of Object.entries(legacy)) {
        const cloudProgress = merged[scenarioId];

        const combined = cloudProgress
            ? mergeProgress(cloudProgress, oldProgress)
            : oldProgress;

        merged[scenarioId] = combined;

        if (
            !cloudProgress ||
            JSON.stringify(combined) !== JSON.stringify(cloudProgress)
        ) {
            rowsToSave.push({
                student_id: profileId,
                scenario_id: scenarioId,
                progress: combined,
                updated_at: new Date().toISOString(),
            });
        }
    }

    if (rowsToSave.length > 0) {
        const { error: saveError } = await supabase
            .from('student_realm_progress')
            .upsert(rowsToSave, {
                onConflict: 'student_id,scenario_id',
            });

        if (saveError) {
            throw new Error(
                `Could not migrate older realm progress to Supabase: ${saveError.message}`
            );
        }
    }

    return merged;
}

export async function saveRealmProgressToSupabase(
    profileId: string,
    scenarioId: string,
    progress: SavedRealmProgress
): Promise<void> {
    if (!profileId || !scenarioId) {
        throw new Error(
            'Student profile and realm scenario are required to save progress.'
        );
    }

    const safeProgress = sanitizeProgress(progress);

    if (!safeProgress) {
        throw new Error('Realm progress data is invalid.');
    }

    const supabase = createClient();

    const { error } = await supabase
        .from('student_realm_progress')
        .upsert(
            {
                student_id: profileId,
                scenario_id: scenarioId,
                progress: safeProgress,
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'student_id,scenario_id' }
        );

    if (error) {
        throw new Error(
            `Could not save realm progress to Supabase: ${error.message}`
        );
    }
}
