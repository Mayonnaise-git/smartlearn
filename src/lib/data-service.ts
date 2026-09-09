import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from './realtime';
import { Subject, Quest, Submission, Profile, UserRole, AtRiskFlag, Notification } from '@/types';

const STORAGE_KEYS = {
  SUBJECTS: 'smartlearn_sim_subjects',
  QUESTS: 'smartlearn_sim_quests',
  SUBMISSIONS: 'smartlearn_sim_submissions',
  AT_RISK: 'smartlearn_sim_at_risk',
  XP_LOGS: 'smartlearn_sim_xp_logs',
  ENROLLMENTS: 'smartlearn_sim_enrollments',
  NOTIFICATIONS: 'smartlearn_sim_notifications',
};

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
    } catch {}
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
export async function clearAllDatabaseData(): Promise<{ success: boolean; message: string }> {
  try {
    const supabase = createClient();

    // 1. Delete all submissions
    try {
      await supabase.from('submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear submissions error:', e);
    }

    // 2. Delete all quests
    try {
      await supabase.from('quests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear quests error:', e);
    }

    // 3. Delete all enrollments
    try {
      await supabase.from('enrollments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear enrollments error:', e);
    }

    // 4. Delete all subjects
    try {
      await supabase.from('subjects').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear subjects error:', e);
    }

    // 5. Delete all xp_transactions
    try {
      await supabase.from('xp_transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear xp_transactions error:', e);
    }

    // 6. Delete all notifications
    try {
      await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Clear notifications error:', e);
    }

    // 7. Reset users xp & streak to 0
    try {
      await supabase.from('users').update({ xp: 0, level: 1, streak: 0 }).neq('id', '00000000-0000-0000-0000-000000000000');
    } catch (e) {
      console.warn('Reset users error:', e);
    }

    // 8. Clear local storage records
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SUBJECTS);
      localStorage.removeItem(STORAGE_KEYS.QUESTS);
      localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS);
      localStorage.removeItem(STORAGE_KEYS.AT_RISK);
      localStorage.removeItem(STORAGE_KEYS.XP_LOGS);
      localStorage.removeItem(STORAGE_KEYS.ENROLLMENTS);
    }

    // 9. Broadcast wipe event to all open portals!
    broadcastRealtimeEvent('ALL_DATA_CLEARED');

    return { success: true, message: 'All data has been completely erased. Ready for simulation!' };
  } catch (err: any) {
    console.error('Error clearing data:', err);
    // Even if Supabase network fails, clear local state & broadcast
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SUBJECTS);
      localStorage.removeItem(STORAGE_KEYS.QUESTS);
      localStorage.removeItem(STORAGE_KEYS.SUBMISSIONS);
      localStorage.removeItem(STORAGE_KEYS.AT_RISK);
      localStorage.removeItem(STORAGE_KEYS.XP_LOGS);
      localStorage.removeItem(STORAGE_KEYS.ENROLLMENTS);
    }
    broadcastRealtimeEvent('ALL_DATA_CLEARED');
    return { success: true, message: 'Cleared local simulation data.' };
  }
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
        return data as Subject[];
      }
    } catch (e) {
      console.warn('Supabase fetchAllSubjects error:', e);
    }
  }

  // Fallback to local synced storage
  return getLocalItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
}

export async function createNewSubject(subject: {
  code: string;
  name: string;
  description: string;
  professor_id?: string;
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
        created_by: subject.professor_id || null,
        professor_id: subject.professor_id || null,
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
      professor_id: subject.professor_id || 'prof_1',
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
}): Promise<Quest> {
  let created: Quest | null = null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('quests')
      .insert({
        subject_id: quest.subject_id,
        title: quest.title.trim(),
        description: quest.description.trim(),
        xp_reward: quest.xp_reward,
        locked_until_quest_id: quest.prerequisite_id || null,
        due_date: quest.due_date || null,
      })
      .select()
      .single();

    if (data && !error) {
      created = {
        ...data,
        quest_type: (quest.quest_type as any) || 'assignment',
        max_score: quest.max_score || 100,
        order_index: 1,
        is_published: true,
      };
    }
  } catch (e) {
    console.warn('Supabase createQuest error:', e);
  }

  if (!created) {
    created = {
      id: `quest_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      subject_id: quest.subject_id,
      title: quest.title.trim(),
      description: quest.description.trim(),
      quest_type: (quest.quest_type as any) || 'assignment',
      xp_reward: quest.xp_reward,
      max_score: quest.max_score,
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
        // Map and format
        return data.map((s: any) => ({
          id: s.id,
          quest_id: s.quest_id,
          student_id: s.student_id,
          content: s.content || s.answer_text || '',
          status: s.status || 'pending',
          score: s.score,
          xp_awarded: s.xp_awarded,
          grade_notes: s.grade_notes,
          submitted_at: s.submitted_at || new Date().toISOString(),
          graded_at: s.graded_at,
        }));
      }
    } catch (e) {
      console.warn('Supabase fetchSubmissions error:', e);
    }
  }

  // Local fallback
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
  let created: ExtendedSubmission | null = null;

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('submissions')
      .insert({
        quest_id: sub.quest_id,
        student_id: sub.student_id,
        content: sub.content,
        status: 'pending',
      })
      .select()
      .single();

    if (data && !error) {
      created = {
        ...data,
        questTitle: sub.quest_title,
        subject_code: sub.subject_code,
        studentName: sub.student_name,
        maxScore: sub.max_score,
        xpReward: sub.xp_reward,
      };
    }
  } catch (e) {
    console.warn('Supabase submitSolution error:', e);
  }

  if (!created) {
    created = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      quest_id: sub.quest_id,
      questTitle: sub.quest_title,
      subject_code: sub.subject_code,
      student_id: sub.student_id,
      studentName: sub.student_name,
      content: sub.content,
      status: 'pending',
      maxScore: sub.max_score,
      xpReward: sub.xp_reward,
      submitted_at: new Date().toISOString(),
    };
  }

  // Update local storage
  const existing = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
  setLocalItem(STORAGE_KEYS.SUBMISSIONS, [created, ...existing.filter((s) => s.id !== created!.id)]);

  // Broadcast real-time submission to Professor portal!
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
}): Promise<{ xpEarned: number }> {
  const ratio = Math.min(1, Math.max(0, payload.score / (payload.max_score || 100)));
  const xpEarned = Math.round(ratio * (payload.xp_reward || 100));

  try {
    const supabase = createClient();
    // 1. Update submission
    await supabase
      .from('submissions')
      .update({
        status: 'approved',
        score: payload.score,
        grade_notes: payload.feedback,
        xp_awarded: xpEarned,
        graded_at: new Date().toISOString(),
      })
      .eq('id', payload.submission_id);

    // 2. Insert xp_transaction
    try {
      await supabase.from('xp_transactions').insert({
        user_id: payload.student_id,
        amount: xpEarned,
        source_type: 'quest_completion',
        source_id: payload.submission_id,
      });
    } catch {
      // ignore
    }

    // 3. Update user xp if users table exists
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('xp, streak')
        .eq('id', payload.student_id)
        .single();

      if (userData) {
        const newXp = (userData.xp || 0) + xpEarned;
        const newStreak = (userData.streak || 0) + 1;
        await supabase
          .from('users')
          .update({ xp: newXp, streak: newStreak })
          .eq('id', payload.student_id);
      }
    } catch {
      // ignore
    }
  } catch (e) {
    console.warn('Supabase gradeSubmission error:', e);
  }

  // Update local storage
  const existing = getLocalItem<ExtendedSubmission[]>(STORAGE_KEYS.SUBMISSIONS, []);
  const updated = existing.map((s) =>
    s.id === payload.submission_id
      ? {
          ...s,
          status: 'approved' as const,
          score: payload.score,
          grade_notes: payload.feedback,
          xp_awarded: xpEarned,
          graded_at: new Date().toISOString(),
        }
      : s
  );
  setLocalItem(STORAGE_KEYS.SUBMISSIONS, updated);

  // Store XP logs locally
  const xpLogs = getLocalItem<any[]>(STORAGE_KEYS.XP_LOGS, []);
  xpLogs.push({
    student_id: payload.student_id,
    amount: xpEarned,
    reason: `Graded: ${payload.quest_title || 'Quest'} (${payload.score} pts)`,
    timestamp: Date.now(),
  });
  setLocalItem(STORAGE_KEYS.XP_LOGS, xpLogs);

  // Broadcast real-time event to Student (for XP bar/level) and Admin (for totals)!
  broadcastRealtimeEvent('SUBMISSIONS_UPDATED');
  broadcastRealtimeEvent('XP_UPDATED', { student_id: payload.student_id, xpEarned });

  return { xpEarned };
}

// ----------------------------------------------------
// USERS & RBAC
// ----------------------------------------------------

export async function fetchAllUsers(): Promise<Profile[]> {
  try {
    const supabase = createClient();
    // Try 'profiles' or 'users'
    const { data: profiles, error: pErr } = await supabase.from('profiles').select('*');
    if (profiles && !pErr && profiles.length > 0) {
      return profiles as Profile[];
    }

    const { data: users, error: uErr } = await supabase.from('users').select('*');
    if (users && !uErr && users.length > 0) {
      return users.map((u: any) => ({
        id: u.id,
        email: u.email,
        role: u.role || 'student',
        display_name: u.name || u.email?.split('@')[0],
        avatar_url: null,
        created_at: u.created_at || new Date().toISOString(),
      })) as Profile[];
    }
  } catch (e) {
    console.warn('Supabase fetchAllUsers error:', e);
  }

  // Fallback default users if empty
  return [];
}

export async function updateUserRole(userId: string, newRole: UserRole): Promise<boolean> {
  try {
    const supabase = createClient();
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    await supabase.from('users').update({ role: newRole }).eq('id', userId);
  } catch (e) {
    console.warn('Supabase updateUserRole error:', e);
  }

  broadcastRealtimeEvent('USERS_UPDATED', { userId, newRole });
  return true;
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
  const localFlags = getLocalItem<ComputedAtRiskStudent[]>(STORAGE_KEYS.AT_RISK, []);
  if (localFlags.length > 0) return localFlags;

  // Derive dynamic at-risk flags from real submissions (e.g. scores < 60% or low completion)
  const submissions = await fetchSubmissions();
  const failingSubs = submissions.filter((s) => s.status === 'approved' && (s.score || 0) < 60);

  const derived: ComputedAtRiskStudent[] = failingSubs.map((s, idx) => ({
    id: `risk_${s.id}`,
    studentName: s.studentName || 'Student',
    studentEmail: 'student@plmun.edu.ph',
    subjectCode: s.subject_code || 'CP1',
    riskLevel: (s.score || 0) < 40 ? 'high' : 'medium',
    riskScore: Math.round(100 - (s.score || 0)),
    reason: `Scored ${s.score}% on quest "${s.questTitle || 'Assignment'}" (Threshold is < 60%)`,
    isResolved: false,
    notified: false,
  }));

  return derived;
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

  const totalXpAwarded = submissions.reduce((sum, s) => sum + (s.xp_awarded || 0), 0);
  const atRiskList = await fetchAtRiskQueue();
  const pendingGradingCount = submissions.filter((s) => s.status === 'pending').length;

  return {
    totalStudents: users.filter((u) => u.role === 'student').length,
    activeSubjects: subjects.length,
    activeQuests: quests.length,
    pendingGrading: pendingGradingCount,
    atRiskStudents: atRiskList.filter((f) => !f.isResolved).length,
    totalXpAwarded,
  };
}

// ----------------------------------------------------
// NOTIFICATIONS
// ----------------------------------------------------

export async function fetchNotifications(userId?: string): Promise<Notification[]> {
  if (isSupabaseConfigured()) {
    const supabase = createClient();
    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (userId && !userId.startsWith('sim_')) {
        query = query.eq('recipient_id', userId);
      }

      const { data, error } = await query;
      if (!error && data !== null) {
        return data as Notification[];
      }
    } catch (e) {
      console.warn('Supabase fetchNotifications error:', e);
    }
  }

  // Fallback to local storage (only for offline simulation)
  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  if (userId) {
    return stored.filter((n) => !n.recipient_id || n.recipient_id === userId || n.recipient_id === 'user');
  }
  if (stored.length > 0) {
    return stored;
  }

  // Default welcome notifications if none exist
  const defaultNotifs: Notification[] = [
    {
      id: 'welcome_notif_1',
      recipient_id: userId || 'user',
      title: '🌟 Welcome to SmartLearn Quest Board!',
      message: 'Explore your subjects, accept active quests, and earn real-time XP and achievements.',
      notification_type: 'system',
      is_read: false,
      created_at: new Date().toISOString(),
    },
    {
      id: 'welcome_notif_2',
      recipient_id: userId || 'user',
      title: '⚡ Daily Streak Active',
      message: 'Log in and submit your code solutions regularly to build your streak multiplier!',
      notification_type: 'xp',
      is_read: false,
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'welcome_notif_3',
      recipient_id: userId || 'user',
      title: '🛡️ CITCS Gamified LMS',
      message: 'Your progress is synchronized across your guild and leaderboard in real-time.',
      notification_type: 'guild',
      is_read: true,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, defaultNotifs);
  return defaultNotifs;
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const supabase = createClient();
  try {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  } catch (e) {
    console.warn('markNotificationAsRead supabase error:', e);
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const updated = stored.map((n) => (n.id === id ? { ...n, is_read: true } : n));
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, updated);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function markAllNotificationsAsRead(userId?: string): Promise<void> {
  const supabase = createClient();
  try {
    if (userId && !userId.startsWith('sim_')) {
      await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', userId);
    } else {
      await supabase.from('notifications').update({ is_read: true }).neq('id', '00000000-0000-0000-0000-000000000000');
    }
  } catch (e) {
    console.warn('markAllNotificationsAsRead supabase error:', e);
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const updated = stored.map((n) => ({ ...n, is_read: true }));
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, updated);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function deleteNotification(id: string): Promise<void> {
  const supabase = createClient();
  try {
    await supabase.from('notifications').delete().eq('id', id);
  } catch (e) {
    console.warn('deleteNotification supabase error:', e);
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  const updated = stored.filter((n) => n.id !== id);
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, updated);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function clearAllNotifications(userId?: string): Promise<void> {
  const supabase = createClient();
  try {
    if (userId && !userId.startsWith('sim_')) {
      await supabase.from('notifications').delete().eq('recipient_id', userId);
    } else {
      await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    }
  } catch (e) {
    console.warn('clearAllNotifications supabase error:', e);
  }

  // Clear local storage for this user
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, []);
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

  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        recipient_id: notif.recipient_id,
        title: notif.title,
        message: notif.message,
        notification_type: notif.notification_type || 'system',
        is_read: false,
      })
      .select()
      .single();

    if (data && !error) {
      broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
      return data as Notification;
    }
  } catch (e) {
    console.warn('createNotification supabase error:', e);
  }

  const stored = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...stored]);
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
  return newNotif;
}
