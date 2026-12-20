import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from './realtime';
import { Subject, Quest, Submission, Profile, UserRole, AtRiskFlag, Notification, Enrollment, Guild } from '@/types';

const STORAGE_KEYS = {
  SUBJECTS: 'smartlearn_sim_subjects',
  QUESTS: 'smartlearn_sim_quests',
  SUBMISSIONS: 'smartlearn_sim_submissions',
  AT_RISK: 'smartlearn_sim_at_risk',
  XP_LOGS: 'smartlearn_sim_xp_logs',
  ENROLLMENTS: 'smartlearn_sim_enrollments',
  NOTIFICATIONS: 'smartlearn_sim_notifications',
  CHARACTER: 'smartlearn_student_character',
  GUILDS: 'smartlearn_sim_guilds_v4',
};

export async function updateStudentEquippedReward(
  userId: string,
  rewardType: string | null,
  rewardId: string | null
): Promise<{ success: boolean; message?: string }> {
  if (!userId) return { success: false, message: 'Student account is unavailable.' };
  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({ equipped_reward_type: rewardType, equipped_reward_id: rewardId })
      .eq('id', userId);
    if (error) throw error;
    broadcastRealtimeEvent('EQUIPPED_REWARD_UPDATED', { userId, rewardType, rewardId });
    return { success: true };
  } catch (error) {
    console.error('Could not save equipped reward:', error);
    return { success: false, message: error instanceof Error ? error.message : 'Could not save equipped reward.' };
  }
}

export async function updateStudentCharacterAvatar(userId: string, charConfig: any): Promise<void> {
  const avatarStr = `character:${JSON.stringify(charConfig)}`;
  setLocalItem(STORAGE_KEYS.CHARACTER, avatarStr);

  try {
    const supabase = createClient();
    if (userId) {
      await supabase
        .from('profiles')
        .update({ avatar_url: avatarStr })
        .eq('id', userId);
    }
  } catch (err) {
    console.warn('Supabase character avatar update note:', err);
  }

  broadcastRealtimeEvent('XP_UPDATED');
}

// Safe local storage helpers
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return Boolean(url && !url.includes('placeholder-project') && !url.includes('your-supabase-url'));
}

export function clearLocalSimulationCache(): void {
  if (typeof window === 'undefined') return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch { }
  });
}

function getLocalItem<T>(key: string, defaultVal: T): T {
  if (typeof window === 'undefined') return defaultVal;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function setLocalItem<T>(key: string, val: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
}

/**
 * Completely wipe ALL existing data from Supabase & local storage
 * so the user can start from a 100% clean slate!
 */
/**
 * Database wipe is disabled for safety.
 * This compatibility function remains available to existing imports,
 * but it cannot delete database records or clear local storage.
 */
export async function clearAllDatabaseData(): Promise<{
  success: boolean;
  message: string;
}> {
  console.warn('Database wipe is disabled.');
  return {
    success: false,
    message: 'Database wipe is permanently disabled for safety.',
  };
}

// ----------------------------------------------------
// SUBJECTS
// ----------------------------------------------------

export async function fetchAllSubjects(): Promise<Subject[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data !== null) {
        // SmartLearn is focused exclusively on CP1 (Computer Programming 1).
        // Keep historical subjects archived in the database without exposing them in UI lists.
        return (data as any[]).filter((subject) =>
          subject.is_active !== false &&
          String(subject.code || '').trim().toUpperCase() === 'CP1'
        ) as Subject[];
      }
    } catch (e) {
      console.warn('Supabase fetchAllSubjects error:', e);
    }
  }

  // Fallback to local synced storage; keep active catalog scoped to CP1.
  return getLocalItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []).filter((subject) =>
    String(subject.code || '').trim().toUpperCase() === 'CP1'
  );
}

export async function createNewSubject(subject: {
  code: string;
  name: string;
  description: string;
  created_by?: string | null;
}): Promise<Subject> {
  const cleanCode = subject.code.trim().toUpperCase();
  const cleanName = subject.name.trim();
  const cleanDesc = subject.description.trim();

  let created: Subject | null = null;

  try {
    const supabase = createClient();
    // Try inserting into Supabase
    const { data, error } = await supabase
      .from('subjects')
      .insert({
        code: cleanCode,
        name: cleanName,
        description: cleanDesc,
        created_by: subject.created_by ?? null,
      })
      .select()
      .single();

    if (data && !error) {
      created = data as Subject;
    }
  } catch (err) {
    console.warn('Supabase insert subject error:', err);
  }

  if (!created) {
    created = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      code: cleanCode,
      name: cleanName,
      description: cleanDesc,
      created_by: subject.created_by ?? null,
      created_at: new Date().toISOString(),
    };
  }

  // Save to local cache
  const existing = getLocalItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
  const updated = [created, ...existing.filter((s) => s.code !== cleanCode)];
  setLocalItem(STORAGE_KEYS.SUBJECTS, updated);

  // Broadcast real-time change to all portals!
  broadcastRealtimeEvent('SUBJECTS_UPDATED', created);

  return created;
}

export async function deleteSubjectById(subjectId: string, subjectCode?: string): Promise<boolean> {
  try {
    const supabase = createClient();
    await supabase.from('subjects').delete().eq('id', subjectId);
  } catch (e) {
    console.warn('Supabase delete subject error:', e);
  }

  // Update local
  const existing = getLocalItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
  const updated = existing.filter((s) => s.id !== subjectId && (!subjectCode || s.code !== subjectCode));
  setLocalItem(STORAGE_KEYS.SUBJECTS, updated);

  // Broadcast
  broadcastRealtimeEvent('SUBJECTS_UPDATED');
  return true;
}

// ----------------------------------------------------
// QUESTS
// ----------------------------------------------------

export async function fetchQuestsForSubject(subjectCodeOrId?: string): Promise<Quest[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      let query = supabase.from('quests').select('*').order('created_at', { ascending: true });

      const { data, error } = await query;
      if (!error && data !== null) {
        if (subjectCodeOrId) {
          // Find subject id for this code if needed
          const allSubs = await fetchAllSubjects();
          const matched = allSubs.find(
            (s) => s.id === subjectCodeOrId || s.code.toLowerCase() === subjectCodeOrId.toLowerCase()
          );
          if (matched) {
            return (data as any[]).filter(
              (q) => q.subject_id === matched.id || q.subject_id === matched.code
            ) as Quest[];
          }
          return (data as any[]).filter(
            (q) => q.subject_id === subjectCodeOrId
          ) as Quest[];
        }
        return data as Quest[];
      }
    } catch (e) {
      console.warn('Supabase fetchQuests error:', e);
    }
  }

  // Local fallback
  const localQuests = getLocalItem<Quest[]>(STORAGE_KEYS.QUESTS, []);
  if (!subjectCodeOrId) return localQuests;

  return localQuests.filter(
    (q) =>
      q.subject_id?.toLowerCase() === subjectCodeOrId.toLowerCase() ||
      (q as any).subject_code?.toLowerCase() === subjectCodeOrId.toLowerCase()
  );
}

export async function createNewQuest(quest: {
  subject_id: string;
  subject_code?: string;
  title: string;
  description: string;
  quest_type: string;
  xp_reward: number;
  max_score: number;
  due_date?: string | null;
  prerequisite_id?: string | null;
  interactive_data?: Quest['interactive_data'] | null;
  expected_output?: string | null;
}): Promise<Quest> {
  const maxScore = Number.isFinite(quest.max_score) && quest.max_score > 0
    ? Math.round(quest.max_score)
    : 100;
  const xpReward = Number.isFinite(quest.xp_reward) && quest.xp_reward >= 0
    ? Math.round(quest.xp_reward)
    : 100;
  let created: Quest | null = null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('quests')
      .insert({
        subject_id: quest.subject_id,
        title: quest.title.trim(),
        description: quest.description.trim(),
        quest_type: quest.quest_type || 'assignment',
        interactive_data: quest.interactive_data || null,
        xp_reward: xpReward,
        max_score: maxScore,
        locked_until_quest_id: quest.prerequisite_id || null,
        due_date: quest.due_date || null,
      })
      .select()
      .single();

    if (data && !error) {
      created = {
        ...data,
        quest_type: (quest.quest_type as any) || 'assignment',
        max_score: maxScore,
        order_index: 1,
        is_published: true,
      };

      // Store the grading reference in a separate professor-only table.
      // Never put the expected answer in quests.interactive_data, which students can read.
      if (quest.expected_output?.trim()) {
        const { error: referenceError } = await supabase
          .from('quest_grading_references')
          .upsert({
            quest_id: data.id,
            expected_output: quest.expected_output.trim(),
          }, { onConflict: 'quest_id' });
        if (referenceError) {
          await supabase.from('quests').delete().eq('id', data.id);
          throw new Error(`Could not save the professor-only expected output: ${referenceError.message}`);
        }
      }
    }
  } catch (e) {
    console.warn('Supabase createQuest error:', e);
    if (quest.expected_output?.trim()) {
      throw e instanceof Error ? e : new Error('Could not save the professor-only expected output.');
    }
  }

  if (!created && quest.expected_output?.trim()) {
    throw new Error('Supabase must be connected to securely save a professor-only expected output. Configure Supabase and apply migration 23, then try again.');
  }

  if (!created) {
    created = {
      id: `quest_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      subject_id: quest.subject_id,
      title: quest.title.trim(),
      description: quest.description.trim(),
      quest_type: (quest.quest_type as any) || 'assignment',
      interactive_data: quest.interactive_data || null,
      xp_reward: xpReward,
      max_score: maxScore,
      due_date: quest.due_date || null,
      order_index: 1,
      is_published: true,
      created_at: new Date().toISOString(),
      prerequisites: quest.prerequisite_id ? [quest.prerequisite_id] : [],
    };
  }

  // Store local
  const existing = getLocalItem<any[]>(STORAGE_KEYS.QUESTS, []);
  setLocalItem(STORAGE_KEYS.QUESTS, [...existing, { ...created, subject_code: quest.subject_code }]);

  // Broadcast real-time
  broadcastRealtimeEvent('QUESTS_UPDATED', created);

  return created;
}

export async function fetchQuestGradingReference(questId: string): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('quest_grading_references')
    .select('expected_output')
    .eq('quest_id', questId)
    .maybeSingle();
  if (error) throw new Error(`Could not load the professor-only expected output: ${error.message}`);
  return data?.expected_output || '';
}

export async function updateAcademicQuest(questId: string, input: {
  title: string;
  description: string;
  max_score: number;
  starter_code: string;
  language: string;
  expected_output: string;
}): Promise<void> {
  const supabase = createClient();
  const { data: current, error: currentError } = await supabase
    .from('quests').select('interactive_data').eq('id', questId).single();
  if (currentError || !current) throw new Error(`Could not load quest: ${currentError?.message || 'Quest not found'}`);

  const existingData = (current.interactive_data || {}) as Record<string, any>;
  const existingVerification = (existingData.code_verification || {}) as Record<string, any>;
  const nextInteractiveData = {
    ...existingData,
    concept_summary: input.description.trim(),
    code_verification: {
      ...existingVerification,
      language: input.language,
      starter_code: input.starter_code,
      instructions: input.description.trim(),
    },
  };

  const { error: updateError } = await supabase.from('quests').update({
    title: input.title.trim(),
    description: input.description.trim(),
    max_score: Math.round(input.max_score),
    interactive_data: nextInteractiveData,
  }).eq('id', questId);
  if (updateError) throw new Error(`Could not update activity: ${updateError.message}`);

  if (input.expected_output.trim()) {
    const { error } = await supabase.from('quest_grading_references').upsert({
      quest_id: questId,
      expected_output: input.expected_output.trim(),
    }, { onConflict: 'quest_id' });
    if (error) throw new Error(`Activity saved, but expected output could not be updated: ${error.message}`);
  } else {
    const { error } = await supabase.from('quest_grading_references').delete().eq('quest_id', questId);
    if (error) throw new Error(`Activity saved, but expected output could not be cleared: ${error.message}`);
  }
  broadcastRealtimeEvent('QUESTS_UPDATED', { questId });
}

export async function deleteQuestById(questId: string): Promise<boolean> {
  try {
    const supabase = createClient();
    await supabase.from('quests').delete().eq('id', questId);
  } catch (e) {
    console.warn('Supabase deleteQuest error:', e);
  }

  const existing = getLocalItem<Quest[]>(STORAGE_KEYS.QUESTS, []);
  setLocalItem(
    STORAGE_KEYS.QUESTS,
    existing.filter((q) => q.id !== questId)
  );

  broadcastRealtimeEvent('QUESTS_UPDATED');
  return true;
}

// ----------------------------------------------------
// SUBMISSIONS
// ----------------------------------------------------

export interface ExtendedSubmission {
  id: string;
  quest_id: string;
  questTitle?: string;
  subject_code?: string;
  student_id: string;
  studentName?: string;
  content: string;
  status: 'pending' | 'graded' | 'approved' | 'rejected';
  score?: number | null;
  maxScore?: number;
  xpReward?: number;
  xp_awarded?: number | null;
  grade_notes?: string | null;
  submitted_at: string;
  graded_at?: string | null;
}

export async function fetchSubmissions(subjectCodeOrId?: string, studentId?: string): Promise<ExtendedSubmission[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      let query = supabase
        .from('submissions')
        .select('*')
        .order('submitted_at', { ascending: false });

      if (studentId) {
        query = query.eq('student_id', studentId);
      }

      const { data, error } = await query;

      if (!error && data !== null) {
        // Keep the student-side query restricted to the signed-in student's ID.
        const visibleSubmissions = studentId
          ? data.filter((s: any) => s.student_id === studentId)
          : data;

        // The submissions table stores student_id and quest_id, but the
        // grading screen also needs the related student and quest details.
        const studentIds = Array.from(
          new Set(visibleSubmissions.map((s: any) => s.student_id).filter(Boolean))
        );

        let profileRows: any[] = [];
        let userRows: any[] = [];

        if (studentIds.length > 0) {
          const [profilesResult, usersResult] = await Promise.all([
            supabase.from('profiles').select('*').in('id', studentIds),
            supabase.from('users').select('*').in('id', studentIds),
          ]);

          profileRows = profilesResult.data || [];
          userRows = usersResult.data || [];
        }

        const quests = await fetchQuestsForSubject(subjectCodeOrId);
        const subjectsForCodes = await fetchAllSubjects();
        const subjectsById = new Map((subjectsForCodes as any[]).map((subject: any) => [subject.id, subject]));
        const profilesById = new Map(profileRows.map((profile: any) => [profile.id, profile]));
        const usersById = new Map(userRows.map((user: any) => [user.id, user]));
        const questsById = new Map((quests as any[]).map((quest: any) => [quest.id, quest]));

        // If quest records are available, use them to keep the professor's
        // grading queue limited to the selected subject.
        const subjectSubmissions = subjectCodeOrId && questsById.size > 0
          ? visibleSubmissions.filter((s: any) => questsById.has(s.quest_id))
          : visibleSubmissions;

        return subjectSubmissions.map((s: any) => {
          const profile: any = profilesById.get(s.student_id) || {};
          const user: any = usersById.get(s.student_id) || {};
          const quest: any = questsById.get(s.quest_id) || {};

          const profileFirstLastName = [profile.first_name, profile.last_name]
            .filter(Boolean)
            .join(' ');
          const userFirstLastName = [user.first_name, user.last_name]
            .filter(Boolean)
            .join(' ');

          const studentName =
            s.student_name ||
            s.studentName ||
            profile.display_name ||
            profile.full_name ||
            profile.name ||
            profileFirstLastName ||
            user.display_name ||
            user.full_name ||
            user.name ||
            userFirstLastName ||
            profile.email?.split('@')[0] ||
            user.email?.split('@')[0] ||
            'Student';

          return {
            id: s.id,
            quest_id: s.quest_id,
            questTitle: s.quest_title || s.questTitle || quest.title || 'Quest Submission',
            subject_code:
              s.subject_code ||
              s.subjectCode ||
              quest.subject_code ||
              (subjectsById.get(quest.subject_id) as any)?.code ||
              subjectCodeOrId?.toUpperCase(),
            student_id: s.student_id,
            studentName,
            content: s.content || s.answer_text || '',
            status: s.status || 'pending',
            score: s.score,
            maxScore: s.max_score ?? s.maxScore ?? quest.max_score ?? 100,
            xpReward: s.xp_reward ?? s.xpReward ?? quest.xp_reward ?? 100,
            xp_awarded: s.xp_awarded,
            grade_notes: s.grade_notes,
            submitted_at: s.submitted_at || new Date().toISOString(),
            graded_at: s.graded_at,
          };
        });
      }

      if (error) {
        console.error('Supabase fetchSubmissions error:', error);
        throw new Error(`Could not load submissions from the database: ${error.message}`);
      }
    } catch (e) {
      console.error('Supabase fetchSubmissions error:', e);
      throw e instanceof Error
        ? e
        : new Error('Could not load submissions from the database.');
    }
  }

  // Local fallback is available only when Supabase is not configured (demo mode).
  let localSubs = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
  if (studentId) {
    localSubs = localSubs.filter((s) => s.student_id === studentId);
  }
  if (!subjectCodeOrId) return localSubs;

  return localSubs.filter(
    (s) => !s.subject_code || s.subject_code.toLowerCase() === subjectCodeOrId.toLowerCase()
  );
}

export async function submitStudentQuestSolution(sub: {
  quest_id: string;
  quest_title: string;
  subject_code: string;
  student_id: string;
  student_name: string;
  content: string;
  max_score: number;
  xp_reward: number;
}): Promise<ExtendedSubmission> {
  const maxScore = Number.isFinite(sub.max_score) && sub.max_score > 0
    ? Math.round(sub.max_score)
    : 100;
  // Professor-created academic work never awards Adventure XP.
  const xpReward = 0;

  if (isSupabaseConfigured()) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('submissions')
      .insert({
        quest_id: sub.quest_id,
        student_id: sub.student_id,
        content: sub.content,
        max_score: maxScore,
        xp_reward: 0,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Supabase submitSolution error:', error);
      throw new Error(`Your submission could not be saved: ${error.message}`);
    }

    if (!data) {
      throw new Error('Your submission could not be confirmed by the database. Please try again.');
    }

    const created: ExtendedSubmission = {
      ...data,
      questTitle: sub.quest_title,
      subject_code: sub.subject_code,
      studentName: sub.student_name,
      maxScore,
      xpReward,
    };

    // Cache and broadcast only after Supabase confirms the INSERT.
    const existing = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
    setLocalItem(STORAGE_KEYS.SUBMISSIONS, [
      created,
      ...existing.filter((s) => s.id !== created.id),
    ]);
    broadcastRealtimeEvent('SUBMISSIONS_UPDATED', created);
    return created;
  }

  // Explicit local/demo mode only. Never disguise a failed Supabase write as success.
  const created: ExtendedSubmission = {
    id: `local_sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    quest_id: sub.quest_id,
    questTitle: sub.quest_title,
    subject_code: sub.subject_code,
    student_id: sub.student_id,
    studentName: sub.student_name,
    content: sub.content,
    status: 'pending',
    maxScore,
    xpReward,
    submitted_at: new Date().toISOString(),
  };

  const existing = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
  setLocalItem(STORAGE_KEYS.SUBMISSIONS, [created, ...existing]);
  broadcastRealtimeEvent('SUBMISSIONS_UPDATED', created);
  return created;
}

export async function gradeStudentSubmission(payload: {
  submission_id: string;
  score: number;
  max_score: number;
  xp_reward: number;
  feedback: string;
  student_id: string;
  student_name?: string;
  quest_title?: string;
}): Promise<{ xpEarned: number; warning?: string }> {
  const safeMaxScore = Number.isFinite(payload.max_score) && payload.max_score > 0
    ? Math.round(payload.max_score)
    : 100;
  const safeScore = Number.isFinite(payload.score)
    ? Math.max(0, Math.min(safeMaxScore, payload.score))
    : 0;
  const gradedAt = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = createClient();
    const { error } = await supabase.rpc('grade_submission_and_award_xp_once', {
      p_submission_id: payload.submission_id,
      p_user_id: payload.student_id,
      p_score: safeScore,
      p_max_score: safeMaxScore,
      p_xp_reward: 0,
      p_feedback: payload.feedback || '',
      p_graded_at: gradedAt,
    });
    if (error) {
      console.error('Supabase grade submission failed:', error);
      throw new Error(`The grade could not be saved: ${error.message}`);
    }
  }

  const existing = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
  const updated = existing.map((submission) =>
    submission.id === payload.submission_id
      ? {
          ...submission,
          status: 'approved' as const,
          score: safeScore,
          maxScore: safeMaxScore,
          xpReward: 0,
          xp_awarded: 0,
          grade_notes: payload.feedback,
          graded_at: gradedAt,
        }
      : submission
  );
  setLocalItem(STORAGE_KEYS.SUBMISSIONS, updated);
  broadcastRealtimeEvent('SUBMISSIONS_UPDATED');
  return { xpEarned: 0 };
}

/**
 * Fetch leaderboard rows through a database function. The function returns
 * only students sharing an enrolled subject with the signed-in student, so
 * the app does not need broad SELECT access to the profiles table.
 */
export type StudentLeaderboardEntry = {
  student_id: string;
  display_name: string;
  total_xp: number;
};

export async function fetchStudentLeaderboard(
  subjectCode: string | null = null
): Promise<StudentLeaderboardEntry[]> {
  if (!isSupabaseConfigured()) {
    // Leaderboards are intentionally Adventure-only. Never fall back to
    // graded submissions or professor-posted quest XP in demo/local mode.
    return [];
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_student_leaderboard', {
    p_subject_code: subjectCode,
  });

  if (error) {
    console.error('Supabase fetchStudentLeaderboard error:', error);
    throw new Error(`Could not load the student leaderboard: ${error.message}`);
  }

  return (data || []) as StudentLeaderboardEntry[];
}

export type GuildLeaderboardEntry = {
  guild_id: string;
  guild_name: string;
  subject_code: string;
  member_count: number;
  total_xp: number;
  average_xp: number;
};

/** Adventure-only guild standings ranked by average XP per current member. */
export async function fetchGuildLeaderboard(
  subjectCode: string | null = null
): Promise<GuildLeaderboardEntry[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_guild_leaderboard', {
    p_subject_code: subjectCode,
  });
  if (error) {
    console.error('Supabase fetchGuildLeaderboard error:', error);
    throw new Error(`Could not load guild standings: ${error.message}`);
  }
  return (data || []) as GuildLeaderboardEntry[];
}

// ----------------------------------------------------
// USERS & RBAC
// ----------------------------------------------------

export async function fetchAllUsers(): Promise<Profile[]> {
  // profiles is the authoritative account directory. Do not fall back to the
  // legacy users table: it is a gamification compatibility table and may not
  // represent every account or profile field consistently.
  if (!isSupabaseConfigured()) return [];

  const supabase = createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id,email,role,display_name,avatar_url,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase fetchAllUsers error:', error);
    throw new Error(`Could not load registered profiles: ${error.message}`);
  }

  return (data || []) as Profile[];
}

export async function updateUserRole(userId: string, newRole: UserRole): Promise<boolean> {
  // Route role updates through secure server API that enforces admin authorization,
  // self-demotion prevention, and sole-admin safeguards.
  const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: newRole }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || 'Could not update the user role.');
  }

  broadcastRealtimeEvent('USERS_UPDATED', { userId, newRole });
  return true;
}

export async function createAdminManagedUser(payload: {
  email: string;
  password: string;
  displayName: string;
  role: 'student' | 'professor';
}): Promise<Profile> {
  const response = await fetch('/api/admin/users/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || 'Account creation failed.');
  }

  broadcastRealtimeEvent('USERS_UPDATED', { userId: result.user.id, newRole: result.user.role });
  return result.user as Profile;
}

// ----------------------------------------------------
// AT-RISK SYSTEM
// ----------------------------------------------------

export interface ComputedAtRiskStudent {
  id: string;
  studentName: string;
  studentEmail: string;
  subjectCode: string;
  riskLevel: 'high' | 'medium';
  riskScore: number;
  reason: string;
  isResolved: boolean;
  notified: boolean;
}

export async function fetchAtRiskQueue(): Promise<ComputedAtRiskStudent[]> {
  // Academic at-risk classification is intentionally disabled for the independent-learning model.
  // Voluntary SmartLearn activity must not be interpreted as official grades, failure, or dropout risk.
  // A future learning-support indicator should be based on validated realm/topic activity data.
  return [];
}

export function saveAtRiskQueue(queue: ComputedAtRiskStudent[]): void {
  setLocalItem(STORAGE_KEYS.AT_RISK, queue);
  broadcastRealtimeEvent('AT_RISK_UPDATED');
}

// ----------------------------------------------------
// SYSTEM METRICS & STATS
// ----------------------------------------------------

export async function fetchSystemMetrics() {
  const subjects = await fetchAllSubjects();
  const quests = await fetchQuestsForSubject();
  const submissions = await fetchSubmissions();
  const users = await fetchAllUsers();

  const approvedSubmissions = submissions.filter((s) => s.status === 'approved').length;
  const pendingGradingCount = submissions.filter((s) => s.status === 'pending').length;

  return {
    totalStudents: users.filter((u) => u.role === 'student').length,
    activeSubjects: subjects.length,
    activeQuests: quests.length,
    pendingGrading: pendingGradingCount,
    totalSubmissions: submissions.length,
    approvedSubmissions,
  };
}

// ----------------------------------------------------
// NOTIFICATIONS
// ----------------------------------------------------

// The Supabase notifications table uses: id, user_id, message, read, created_at.
// Convert that database shape into the app's existing Notification interface.
function mapDatabaseNotification(row: any): Notification {
  const message = String(row.message || '');
  const lowerMessage = message.toLowerCase();

  let title = 'SmartLearn Update';
  let notificationType: Notification['notification_type'] = 'system';

  if (
    lowerMessage.includes('guild') ||
    lowerMessage.includes('invitation') ||
    lowerMessage.includes('invited') ||
    lowerMessage.includes('accepted') ||
    lowerMessage.includes('declined')
  ) {
    title = 'Guild Update';
    notificationType = 'guild';
  } else if (lowerMessage.includes('xp') || lowerMessage.includes('experience')) {
    title = 'XP Update';
    notificationType = 'xp';
  } else if (lowerMessage.includes('badge')) {
    title = 'Badge Earned';
    notificationType = 'badge';
  } else if (lowerMessage.includes('risk')) {
    title = 'Student Alert';
    notificationType = 'at_risk';
  }

  if (lowerMessage.includes('invited you') || lowerMessage.includes('you have been invited')) {
    title = 'Guild Invitation';
  } else if (lowerMessage.includes('accepted your invitation')) {
    title = 'Invitation Accepted';
  } else if (lowerMessage.includes('declined your invitation')) {
    title = 'Invitation Declined';
  }

  return {
    id: String(row.id),
    recipient_id: String(row.user_id || ''),
    title,
    message,
    notification_type: notificationType,
    is_read: Boolean(row.read),
    created_at: row.created_at || new Date().toISOString(),
  };
}

export async function fetchNotifications(userId?: string): Promise<Notification[]> {
  if (isSupabaseConfigured() && userId && !userId.startsWith('sim_')) {
    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, user_id, message, read, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase fetchNotifications error:', error);
        // Do not fall back to shared local data for a real account. That can
        // display another account's notifications.
        return [];
      }

      return (data || []).map(mapDatabaseNotification);
    } catch (e) {
      console.error('Supabase fetchNotifications error:', e);
      return [];
    }
  }

  // Local storage is reserved for offline/simulation accounts.
  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  if (userId) {
    return stored.filter((n) =>
      !n.recipient_id || n.recipient_id === userId || n.recipient_id === 'user'
    );
  }
  return stored;
}

export async function markNotificationAsRead(id: string): Promise<void> {
  if (!id) return;

  if (isSupabaseConfigured() && !id.startsWith('notif_') && !id.startsWith('welcome_notif_')) {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id);

    if (error) {
      console.error('markNotificationAsRead Supabase error:', error);
      throw new Error(error.message || 'Unable to mark notification as read.');
    }
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  setLocalItem(
    STORAGE_KEYS.NOTIFICATIONS,
    stored.map((n) => (n.id === id ? { ...n, is_read: true } : n))
  );
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function markAllNotificationsAsRead(userId?: string): Promise<void> {
  if (isSupabaseConfigured() && userId && !userId.startsWith('sim_')) {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId);

    if (error) {
      console.error('markAllNotificationsAsRead Supabase error:', error);
      throw new Error(error.message || 'Unable to mark notifications as read.');
    }
  }

  // Only update local simulation notifications belonging to this user.
  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const updated = userId
    ? stored.map((n) =>
      !n.recipient_id || n.recipient_id === userId || n.recipient_id === 'user'
        ? { ...n, is_read: true }
        : n
    )
    : stored.map((n) => ({ ...n, is_read: true }));

  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, updated);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function deleteNotification(id: string): Promise<void> {
  if (!id) return;

  if (isSupabaseConfigured() && !id.startsWith('notif_') && !id.startsWith('welcome_notif_')) {
    const supabase = createClient();
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) {
      console.error('deleteNotification Supabase error:', error);
      throw new Error(error.message || 'Unable to delete notification.');
    }
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, stored.filter((n) => n.id !== id));
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function clearAllNotifications(userId?: string): Promise<void> {
  if (isSupabaseConfigured() && userId && !userId.startsWith('sim_')) {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', userId);

    if (error) {
      console.error('clearAllNotifications Supabase error:', error);
      throw new Error(error.message || 'Unable to clear notifications.');
    }
  }

  // Do not clear another simulation user's notifications.
  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const remaining = userId
    ? stored.filter((n) =>
      n.recipient_id && n.recipient_id !== userId && n.recipient_id !== 'user'
    )
    : [];
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, remaining);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function createNotification(notif: {
  recipient_id: string;
  title: string;
  message: string;
  notification_type?: Notification['notification_type'];
}): Promise<Notification> {
  const newNotif: Notification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    recipient_id: notif.recipient_id,
    title: notif.title,
    message: notif.message,
    notification_type: notif.notification_type || 'system',
    is_read: false,
    created_at: new Date().toISOString(),
  };

  // Real-account notifications must be created only by authorized database
  // workflows (grading trigger and guild invitation RPCs). Keep simulation
  // notifications in local storage.
  if (isSupabaseConfigured() && !notif.recipient_id.startsWith('sim_')) {
    throw new Error(
      'Direct notification creation is disabled for real accounts. Use an authorized SmartLearn workflow.'
    );
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...stored]);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
  return newNotif;
}


// ----------------------------------------------------

// V4: STUDENT SELF-ENROLLMENT
// ----------------------------------------------------

/**
 * Returns the student IDs enrolled in one subject.
 * The database stores the student reference in enrollments.user_id.
 */
export async function fetchEnrolledStudentIdsForSubject(subjectId: string): Promise<string[]> {
  if (!subjectId) return [];

  if (isSupabaseConfigured()) {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('enrollments')
      .select('user_id')
      .eq('subject_id', subjectId);

    if (error) {
      console.error('Supabase fetchEnrolledStudentIdsForSubject error:', error);
      throw new Error(`Unable to load subject enrollments: ${error.message}`);
    }

    return (data || [])
      .map((row: any) => row.user_id)
      .filter((userId: unknown): userId is string =>
        typeof userId === 'string' && userId.length > 0
      );
  }

  return getLocalItem<Enrollment[]>(STORAGE_KEYS.ENROLLMENTS, [])
    .filter((enrollment) => enrollment.subject_id === subjectId)
    .map((enrollment) => enrollment.student_id);
}

export async function fetchStudentEnrollments(studentId: string): Promise<Enrollment[]> {
  if (!studentId) return [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('enrollments')
        .select('*, subject:subjects(*)')
        .eq('user_id', studentId)
        .order('enrolled_at', { ascending: false });

      if (!error && data) {
        // Database uses user_id; the app's Enrollment type uses student_id.
        return data.map((row: any) => ({
          ...row,
          student_id: row.user_id ?? row.student_id,
        })) as Enrollment[];
      }
      if (error) console.warn('fetchStudentEnrollments:', error.message);
    } catch (e) {
      console.warn('fetchStudentEnrollments error:', e);
    }
  }

  return getLocalItem<Enrollment[]>(STORAGE_KEYS.ENROLLMENTS, []).filter(
    (e) => e.student_id === studentId
  );
}

export async function enrollStudentInSubject(
  studentId: string,
  subject: Subject
): Promise<{ success: boolean; message: string; enrollment?: Enrollment }> {
  if (!studentId || !subject?.id) {
    return { success: false, message: 'Missing student or subject information.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('enrollments')
        .insert({ user_id: studentId, subject_id: subject.id })
        .select('*, subject:subjects(*)')
        .single();

      if (error) {
        if (error.code === '23505') {
          return { success: false, message: 'You are already enrolled in this subject.' };
        }
        return { success: false, message: error.message || 'Unable to enroll in this subject.' };
      }

      // Normalize the database's user_id to the app's student_id field.
      const enrollment = {
        ...data,
        student_id: (data as any).user_id ?? (data as any).student_id,
      } as Enrollment;

      broadcastRealtimeEvent('ENROLLMENTS_UPDATED', enrollment);
      return { success: true, message: `Enrolled in ${subject.code} successfully!`, enrollment };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to enroll in this subject.' };
    }
  }

  const existing = getLocalItem<Enrollment[]>(STORAGE_KEYS.ENROLLMENTS, []);
  if (existing.some((e) => e.student_id === studentId && e.subject_id === subject.id)) {
    return { success: false, message: 'You are already enrolled in this subject.' };
  }

  const enrollment: Enrollment = {
    id: `enroll_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    student_id: studentId,
    subject_id: subject.id,
    enrolled_at: new Date().toISOString(),
    subject,
  };
  setLocalItem(STORAGE_KEYS.ENROLLMENTS, [enrollment, ...existing]);
  broadcastRealtimeEvent('ENROLLMENTS_UPDATED', enrollment);
  return { success: true, message: `Enrolled in ${subject.code} successfully!`, enrollment };
}

export async function dropStudentSubject(studentId: string, subjectId: string): Promise<{ success: boolean; message: string }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('enrollments')
        .delete()
        .eq('user_id', studentId)
        .eq('subject_id', subjectId);
      if (error) return { success: false, message: error.message };
      broadcastRealtimeEvent('ENROLLMENTS_UPDATED');
      return { success: true, message: 'Subject dropped.' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to drop subject.' };
    }
  }

  const existing = getLocalItem<Enrollment[]>(STORAGE_KEYS.ENROLLMENTS, []);
  setLocalItem(STORAGE_KEYS.ENROLLMENTS, existing.filter(
    (e) => !(e.student_id === studentId && e.subject_id === subjectId)
  ));
  broadcastRealtimeEvent('ENROLLMENTS_UPDATED');
  return { success: true, message: 'Subject dropped.' };
}

// ----------------------------------------------------
// V4: GUILD MANAGEMENT
// ----------------------------------------------------

export interface GuildMemberView {
  student_id: string;
  display_name: string;
  email: string;
  joined_at: string;
  is_leader: boolean;
}

export interface GuildWithMembers extends Guild {
  members: GuildMemberView[];
  member_count: number;
  subject?: Subject;
}

export async function fetchGuildsWithMembers(): Promise<GuildWithMembers[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data: guildRows, error } = await supabase
        .from('guilds')
        .select('*, subject:subjects(*)')
        .order('created_at', { ascending: false });

      if (!error && guildRows) {
        const guilds = await Promise.all(
          guildRows.map(async (g: any) => {
            let members: GuildMemberView[] = [];
            try {
              const { data: rpcMembers, error: rpcError } = await supabase.rpc('get_guild_members', {
                p_guild_id: g.id,
              });
              if (!rpcError && rpcMembers) members = rpcMembers as GuildMemberView[];
            } catch { }

            return {
              ...g,
              members,
              member_count: members.length,
            } as GuildWithMembers;
          })
        );
        // Overall guilds have a NULL subject_id after Migration 21.
        // Keep those global guilds visible while hiding archived/unsupported
        // legacy guilds such as INT1.
        return guilds.filter((guild: any) =>
          guild.subject_id == null ||
          ['CP1', 'DS', 'DBM'].includes(
            String(guild.subject?.code || '').trim().toUpperCase()
          )
        );
      }
    } catch (e) {
      console.warn('fetchGuildsWithMembers error:', e);
    }
  }

  return getLocalItem<GuildWithMembers[]>(STORAGE_KEYS.GUILDS, []);
}

export async function createStudentGuild(payload: {
  name: string;
  description: string;
  created_by: string;
  creator_name: string;
  creator_email: string;
}): Promise<{ success: boolean; message: string; guild?: GuildWithMembers }> {
  const cleanName = payload.name.trim();
  if (!cleanName) return { success: false, message: 'Guild name is required.' };

  const currentGuilds = await fetchGuildsWithMembers();
  if (currentGuilds.some((g) => g.name.trim().toLowerCase() === cleanName.toLowerCase())) {
    return { success: false, message: 'That guild name is already taken. Choose another name.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('guilds')
        .insert({
          name: cleanName,
          description: payload.description.trim() || 'PLMun study guild for collaborative missions.',
          created_by: payload.created_by,
          max_members: 5,
        })
        .select('*, subject:subjects(*)')
        .single();

      if (error) {
        if (error.code === '23505') {
          return { success: false, message: 'That guild name is already taken. Choose another name.' };
        }
        return { success: false, message: error.message || 'Unable to create guild.' };
      }

      // The database trigger adds the creator to guild_members immediately
      // after the guild is inserted. Reflect that member in the returned UI
      // object so the count and member list stay consistent without a refetch.
      const creatorMember: GuildMemberView = {
        student_id: payload.created_by,
        display_name: payload.creator_name || payload.creator_email.split('@')[0],
        email: payload.creator_email,
        joined_at: data.created_at || new Date().toISOString(),
        is_leader: true,
      };

      broadcastRealtimeEvent('GUILDS_UPDATED', data);
      return {
        success: true,
        message: 'Guild created successfully!',
        guild: {
          ...data,
          members: [creatorMember],
          member_count: 1,
        } as GuildWithMembers,
      };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to create guild.' };
    }
  }

  const guild: GuildWithMembers = {
    id: `guild_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    description: payload.description.trim() || 'PLMun study guild for collaborative missions.',
    subject_id: null,
    created_by: payload.created_by,
    max_members: 5,
    created_at: new Date().toISOString(),
    member_count: 1,
    members: [{
      student_id: payload.created_by,
      display_name: payload.creator_name,
      email: payload.creator_email,
      joined_at: new Date().toISOString(),
      is_leader: true,
    }],
  };
  setLocalItem(STORAGE_KEYS.GUILDS, [guild, ...currentGuilds]);
  broadcastRealtimeEvent('GUILDS_UPDATED', guild);
  return { success: true, message: 'Guild created successfully!', guild };
}

export interface GuildInvitationView {
  id: string;
  guild_id: string;
  guild_name: string;
  subject_code: string;
  inviter_name: string;
  created_at: string;
}

export async function fetchMyPendingGuildInvitations(): Promise<GuildInvitationView[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_my_guild_invitations');

  if (error) {
    console.error('fetchMyPendingGuildInvitations error:', error);
    throw new Error(error.message || 'Unable to load guild invitations.');
  }

  return (data || []) as GuildInvitationView[];
}


export interface GuildJoinRequestView {
  request_id: string;
  guild_id: string;
  guild_name: string;
  student_id: string;
  student_name: string;
  student_email: string;
  created_at: string;
}

export interface MyGuildJoinRequestView {
  guild_id: string;
  status: string;
}

export async function fetchMyGuildJoinRequests(): Promise<GuildJoinRequestView[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_my_guild_join_requests');
  if (error) throw new Error(error.message || 'Unable to load guild join requests.');
  return (data || []) as GuildJoinRequestView[];
}

export async function fetchMyPendingGuildJoinRequest(): Promise<MyGuildJoinRequestView | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_my_pending_guild_join_request');
  if (error) throw new Error(error.message || 'Unable to load your pending guild request.');
  return ((data || [])[0] || null) as MyGuildJoinRequestView | null;
}

export async function requestToJoinGuild(guildId: string): Promise<{ success: boolean; message: string }> {
  if (!guildId) return { success: false, message: 'Select a guild first.' };
  if (!isSupabaseConfigured()) return { success: false, message: 'Guild join requests require the connected Supabase database.' };
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('request_to_join_guild', { p_guild_id: guildId });
    if (error) return { success: false, message: error.message || 'Unable to send join request.' };
    const result = data as any;
    if (!result?.success) return { success: false, message: result?.message || 'Unable to send join request.' };
    broadcastRealtimeEvent('GUILDS_UPDATED');
    broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
    return { success: true, message: result.message || 'Join request sent.' };
  } catch (error: any) {
    return { success: false, message: error?.message || 'Unable to send join request.' };
  }
}

export async function respondToGuildJoinRequest(
  requestId: string,
  approve: boolean
): Promise<{ success: boolean; message: string }> {
  if (!requestId) return { success: false, message: 'Missing join request.' };
  if (!isSupabaseConfigured()) return { success: false, message: 'Guild join requests require Supabase.' };
  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('respond_to_guild_join_request', {
      p_request_id: requestId,
      p_approve: approve,
    });
    if (error) return { success: false, message: error.message || 'Unable to respond to join request.' };
    const result = data as any;
    if (!result?.success) return { success: false, message: result?.message || 'Unable to respond to join request.' };
    broadcastRealtimeEvent('GUILDS_UPDATED');
    broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
    return { success: true, message: result.message || (approve ? 'Join request approved.' : 'Join request rejected.') };
  } catch (error: any) {
    return { success: false, message: error?.message || 'Unable to respond to join request.' };
  }
}

export async function inviteStudentToGuild(
  guildId: string,
  studentEmail: string
): Promise<{ success: boolean; message: string }> {
  const email = studentEmail.trim().toLowerCase();
  if (!email) return { success: false, message: 'Enter the student email first.' };

  if (!isSupabaseConfigured()) {
    return { success: false, message: 'Guild invitations require Supabase so student accounts can be verified.' };
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('invite_guild_member', {
      p_guild_id: guildId,
      p_student_email: email,
    });

    if (error) return { success: false, message: error.message || 'Unable to send invitation.' };
    const result = data as any;
    if (!result?.success) return { success: false, message: result?.message || 'Unable to send invitation.' };

    broadcastRealtimeEvent('GUILDS_UPDATED');
    broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
    return { success: true, message: result.message || 'Invitation sent. The student must accept before joining.' };
  } catch (e: any) {
    return { success: false, message: e?.message || 'Unable to send invitation.' };
  }
}

export async function respondToGuildInvitation(
  invitationId: string,
  accept: boolean
): Promise<{ success: boolean; message: string }> {
  if (!invitationId) return { success: false, message: 'Missing invitation.' };
  if (!isSupabaseConfigured()) return { success: false, message: 'Guild invitations require Supabase.' };

  try {
    const supabase = createClient();
    const { data, error } = await supabase.rpc(
      accept ? 'accept_guild_invitation' : 'decline_guild_invitation',
      { p_invitation_id: invitationId }
    );

    if (error) return { success: false, message: error.message || 'Unable to respond to invitation.' };
    const result = data as any;
    if (!result?.success) return { success: false, message: result?.message || 'Unable to respond to invitation.' };

    broadcastRealtimeEvent('GUILDS_UPDATED');
    broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
    return { success: true, message: result.message || (accept ? 'Invitation accepted.' : 'Invitation declined.') };
  } catch (e: any) {
    return { success: false, message: e?.message || 'Unable to respond to invitation.' };
  }
}

export async function kickGuildMember(
  guildId: string,
  studentId: string
): Promise<{ success: boolean; message: string }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('guild_members')
        .delete()
        .eq('guild_id', guildId)
        .eq('student_id', studentId);
      if (error) return { success: false, message: error.message || 'Unable to remove member.' };
      broadcastRealtimeEvent('GUILDS_UPDATED');
      return { success: true, message: 'Member removed from guild.' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to remove member.' };
    }
  }

  const guilds = getLocalItem<GuildWithMembers[]>(STORAGE_KEYS.GUILDS, []);
  const updated = guilds.map((g) => g.id === guildId
    ? { ...g, members: g.members.filter((m) => m.student_id !== studentId), member_count: Math.max(0, g.member_count - 1) }
    : g
  );
  setLocalItem(STORAGE_KEYS.GUILDS, updated);
  broadcastRealtimeEvent('GUILDS_UPDATED');
  return { success: true, message: 'Member removed from guild.' };
}

/**
 * Allows an ordinary guild member to leave their guild.
 * Guild leaders must use the separate guild-management flow instead.
 */
export async function leaveStudentGuild(
  guildId: string,
  studentId: string
): Promise<{ success: boolean; message: string }> {
  if (!guildId || !studentId) {
    return { success: false, message: 'A guild and student account are required.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('guild_members')
        .delete()
        .eq('guild_id', guildId)
        .eq('student_id', studentId)
        .select('student_id');

      if (error) {
        return { success: false, message: error.message || 'Unable to leave guild.' };
      }
      if (!data || data.length === 0) {
        return { success: false, message: 'You are not a member of this guild, or leaving is not permitted.' };
      }

      broadcastRealtimeEvent('GUILDS_UPDATED');
      return { success: true, message: 'You have left the guild.' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to leave guild.' };
    }
  }

  const guilds = getLocalItem<GuildWithMembers[]>(STORAGE_KEYS.GUILDS, []);
  const currentGuild = guilds.find((guild) => guild.id === guildId);
  if (!currentGuild || currentGuild.created_by === studentId) {
    return { success: false, message: 'Guild leaders cannot leave their own guild. Delete the guild if it should be closed.' };
  }
  const isMember = currentGuild.members.some((member) => member.student_id === studentId);
  if (!isMember) return { success: false, message: 'You are not a member of this guild.' };

  const updated = guilds.map((guild) => guild.id === guildId
    ? {
        ...guild,
        members: guild.members.filter((member) => member.student_id !== studentId),
        member_count: Math.max(0, guild.member_count - 1),
      }
    : guild
  );
  setLocalItem(STORAGE_KEYS.GUILDS, updated);
  broadcastRealtimeEvent('GUILDS_UPDATED');
  return { success: true, message: 'You have left the guild.' };
}

export async function deleteStudentGuild(guildId: string): Promise<{ success: boolean; message: string }> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createClient();
      const { error } = await supabase.from('guilds').delete().eq('id', guildId);
      if (error) return { success: false, message: error.message || 'Unable to delete guild.' };
      broadcastRealtimeEvent('GUILDS_UPDATED');
      return { success: true, message: 'Guild deleted.' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Unable to delete guild.' };
    }
  }

  const guilds = getLocalItem<GuildWithMembers[]>(STORAGE_KEYS.GUILDS, []);
  setLocalItem(STORAGE_KEYS.GUILDS, guilds.filter((g) => g.id !== guildId));
  broadcastRealtimeEvent('GUILDS_UPDATED');
  return { success: true, message: 'Guild deleted.' };
}


/**
 * Admin-only academic support outreach.
 * Authorization is enforced by the Supabase RPC.
 */
export async function sendLearningSupportMessage(
  studentId: string,
  message: string
): Promise<void> {
  if (!studentId || !message.trim()) {
    throw new Error('A student and message are required.');
  }

  if (!isSupabaseConfigured()) {
    throw new Error(
      'Learning Support messaging requires the connected Supabase database.'
    );
  }

  const supabase = createClient();

  const { error } = await supabase.rpc('admin_send_learning_support_message', {
    p_student_id: studentId,
    p_message: message.trim(),
  });

  if (error) {
    throw new Error(error.message || 'Could not send the support message.');
  }

  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED', {
    recipientId: studentId,
  });
}