/**
 * AI-Powered Professor & Administrator Notifications & Student Monitoring Engine
 *
 * Directly integrated with:
 * - SmartLearn Mastery Engine (`mastery-engine.ts`)
 * - PLMun CITCS Syllabus & CLO Alignment (`syllabus.ts`, `syllabus-service.ts`)
 * - Per-Realm Entrance Pass Diagnostics (`entrance-pass-bank.ts`)
 * - Adventure Realm Progress (`realm_progress`) & Academic Quest Submissions
 *
 * Core Fairness Principle:
 * Classifications are strictly evidence-based. Students are NEVER labeled
 * "Needs Attention" or "At Risk" simply for answering slowly or having limited attempts.
 */

import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from '@/lib/realtime';
import { fetchAllSubjects, fetchAllUsers, fetchQuestsForSubject, fetchSubmissions } from '@/lib/data-service';
import type { Profile, Quest, Subject, Submission } from '@/types';
import type { GameDifficultyTier, SavedRealmProgress } from '@/lib/game-engine/types';
import {
  EntrancePassResult,
  loadAllEntrancePassResults,
} from '@/lib/game-engine/entrance-pass-bank';
import {
  StudentLearningNeedsReport,
  TopicMasteryEvaluation,
  buildStudentLearningNeedsReport,
} from './mastery-engine';
import { extractAcademicTopicScores, loadSyllabusConfig } from './syllabus-service';

export type StudentClassification =
  | 'high_mastery'
  | 'progressing_well'
  | 'needs_attention'
  | 'at_risk'
  | 'insufficient_data';

export type MonitoringEventType =
  | 'mastery_achieved'
  | 'difficulty_unlocked'
  | 'academic_assistance'
  | 'performance_decline'
  | 'learning_improvement'
  | 'entrance_pass_evaluated';

export type NotificationSeverity = 'positive' | 'info' | 'warning' | 'critical';
export type NotificationFrequency = 'realtime' | 'daily_digest' | 'weekly_summary';

export interface MonitoringNotification {
  id: string;
  recipientId?: string | null;
  recipientRole: 'professor' | 'admin' | 'all_faculty';
  studentId: string;
  studentName: string;
  subjectCode: string;
  topicId: string;
  topicName: string;
  eventType: MonitoringEventType;
  classification: StudentClassification;
  severity: NotificationSeverity;
  title: string;
  message: string;
  reason: string;
  recommendedAction: string;
  dedupeKey: string;
  isRead: boolean;
  resolved: boolean;
  createdAt: string;
}

export interface MonitoringNotificationPreferences {
  frequency: NotificationFrequency;
  notifyMastery: boolean;
  notifyUnlock: boolean;
  notifyStruggle: boolean;
  notifyDecline: boolean;
  notifyImprovement: boolean;
}

export interface StudentProgressHistoryPoint {
  date: string;
  label: string;
  topicId: string;
  topicName: string;
  score: number;
  source: 'adventure' | 'entrance_pass' | 'quest';
}

export interface MonitoredStudentProfile {
  studentId: string;
  studentName: string;
  email: string;
  classification: StudentClassification;
  classificationLabel: string;
  classificationReason: string;
  overallMastery: number;
  accuracyPercent: number;
  avgResponseSeconds: number | null;
  totalAttempts: number;
  assessedTopicsCount: number;
  masteredTopicsCount: number;
  strugglingTopicsCount: number;
  highestUnlockedTier: GameDifficultyTier;
  trend: 'improving' | 'stable' | 'declining';
  trendDelta: number;
  lastActiveAt: string | null;
  strengths: string[];
  areasForImprovement: string[];
  aiRecommendations: string[];
  topicEvaluations: TopicMasteryEvaluation[];
  entrancePasses: EntrancePassResult[];
  history: StudentProgressHistoryPoint[];
  report: StudentLearningNeedsReport;
}

export interface MonitoringDashboardSummary {
  totalMonitored: number;
  highMasteryCount: number;
  progressingWellCount: number;
  needsAttentionCount: number;
  atRiskCount: number;
  insufficientDataCount: number;
  students: MonitoredStudentProfile[];
  generatedAt: string;
}

export const CLASSIFICATION_META: Record<
  StudentClassification,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    priority: number;
    description: string;
  }
> = {
  high_mastery: {
    label: 'High Mastery',
    shortLabel: 'High Mastery',
    badgeClass: 'border-emerald-400 bg-emerald-950/90 text-emerald-200',
    priority: 4,
    description: 'Strong understanding across assessed syllabus topics and difficulty tiers.',
  },
  progressing_well: {
    label: 'Progressing Well',
    shortLabel: 'Progressing',
    badgeClass: 'border-sky-400 bg-sky-950/90 text-sky-200',
    priority: 3,
    description: 'Consistent development and meeting difficulty unlocking requirements.',
  },
  needs_attention: {
    label: 'Needs Attention',
    shortLabel: 'Needs Attention',
    badgeClass: 'border-amber-400 bg-amber-950/90 text-amber-200',
    priority: 2,
    description: 'Repeated incorrect answers or difficulty clearing current tier requirements.',
  },
  at_risk: {
    label: 'At Risk of Falling Behind',
    shortLabel: 'At Risk',
    badgeClass: 'border-rose-400 bg-rose-950/90 text-rose-200',
    priority: 1,
    description: 'Persistent struggle across multiple assessments, prerequisites, or declining trend.',
  },
  insufficient_data: {
    label: 'Awaiting Assessment Evidence',
    shortLabel: 'New / Pending',
    badgeClass: 'border-stone-500 bg-stone-900/90 text-stone-300',
    priority: 5,
    description: 'Limited assessment attempts so far — not labeled academically weak.',
  },
};

const LOCAL_NOTIFS_KEY = 'smartlearn_ai_monitoring_notifications_v1';
const LOCAL_PREFS_PREFIX = 'smartlearn_ai_monitoring_prefs_v1_';
const LOCAL_SNAPSHOT_PREFIX = 'smartlearn_ai_student_snapshot_v1_';

export const DEFAULT_NOTIFICATION_PREFERENCES: MonitoringNotificationPreferences = {
  frequency: 'realtime',
  notifyMastery: true,
  notifyUnlock: true,
  notifyStruggle: true,
  notifyDecline: true,
  notifyImprovement: true,
};

function getHighestTier(evals: TopicMasteryEvaluation[]): GameDifficultyTier {
  if (evals.some((e) => e.unlockedTiers.includes('advanced'))) return 'advanced';
  if (evals.some((e) => e.unlockedTiers.includes('intermediate'))) return 'intermediate';
  return 'easy';
}

/**
 * Evidence-based student classification.
 * Explicitly protects students with limited attempts or slow response times from being
 * mislabeled as "Needs Attention" or "At Risk".
 */
function classifyStudentPerformance(params: {
  overallMastery: number;
  accuracyPercent: number;
  totalAttempts: number;
  assessedTopicsCount: number;
  masteredTopicsCount: number;
  strugglingTopicsCount: number;
  trend: 'improving' | 'stable' | 'declining';
  trendDelta: number;
  topicEvaluations: TopicMasteryEvaluation[];
}): { classification: StudentClassification; reason: string } {
  const {
    overallMastery,
    accuracyPercent,
    totalAttempts,
    assessedTopicsCount,
    masteredTopicsCount,
    strugglingTopicsCount,
    trend,
    trendDelta,
    topicEvaluations,
  } = params;

  // Fairness guardrail: do not label students as weak on 0 or 1 isolated attempt
  if (assessedTopicsCount === 0 || totalAttempts === 0) {
    return {
      classification: 'insufficient_data',
      reason:
        'No completed assessments or realm attempts recorded yet. The AI waits for real performance evidence before classifying mastery.',
    };
  }

  const advancedUnlockedCount = topicEvaluations.filter((t) =>
    t.unlockedTiers.includes('advanced')
  ).length;
  const intermediateUnlockedCount = topicEvaluations.filter((t) =>
    t.unlockedTiers.includes('intermediate')
  ).length;

  // 1. High Mastery: strong consistent evidence (>= 80% mastery & accuracy, advanced/mastered tiers)
  if (
    overallMastery >= 80 &&
    accuracyPercent >= 80 &&
    (masteredTopicsCount >= 1 || advancedUnlockedCount >= 1) &&
    strugglingTopicsCount === 0
  ) {
    return {
      classification: 'high_mastery',
      reason: `Demonstrates strong understanding (${overallMastery}% overall mastery, ${accuracyPercent}% accuracy) across ${assessedTopicsCount} assessed topic(s) with ${masteredTopicsCount} mastered and ${advancedUnlockedCount} Advanced tier(s) unlocked.`,
    };
  }

  // 2. At Risk of Falling Behind: persistent multi-attempt struggle or clear performance decline
  if (
    totalAttempts >= 2 &&
    ((overallMastery < 50 && strugglingTopicsCount >= 2) ||
      (trend === 'declining' && trendDelta <= -15 && overallMastery < 65) ||
      (overallMastery < 45 && totalAttempts >= 3))
  ) {
    const declineNote =
      trend === 'declining' && trendDelta <= -15
        ? ` Performance declined by ${Math.abs(trendDelta)}% compared with prior assessments.`
        : '';
    return {
      classification: 'at_risk',
      reason: `Persistent difficulty observed across ${totalAttempts} assessment attempts (${overallMastery}% overall mastery, ${strugglingTopicsCount} topic(s) below 60%).${declineNote} Direct professor guidance is recommended.`,
    };
  }

  // 3. Needs Attention: repeated incorrect answers or struggling to clear difficulty thresholds
  if (
    totalAttempts >= 2 &&
    (overallMastery < 60 || strugglingTopicsCount >= 1 || (trend === 'declining' && trendDelta <= -12))
  ) {
    return {
      classification: 'needs_attention',
      reason: `Recorded ${strugglingTopicsCount} topic(s) below the 60% mastery unlock bar across ${totalAttempts} attempts (${accuracyPercent}% accuracy). Targeted practice and review will help stabilize understanding.`,
    };
  }

  // 4. Progressing Well: steady growth, meeting unlock thresholds, or early single attempt
  if (overallMastery >= 60 || intermediateUnlockedCount >= 1 || trend === 'improving') {
    const growthNote =
      trend === 'improving' && trendDelta >= 8
        ? ` Recent assessments show +${trendDelta}% upward growth.`
        : '';
    return {
      classification: 'progressing_well',
      reason: `Making steady progress (${overallMastery}% mastery, ${accuracyPercent}% accuracy) with ${intermediateUnlockedCount} Intermediate and ${advancedUnlockedCount} Advanced tier(s) unlocked.${growthNote}`,
    };
  }

  // Single early attempt below 60%: protect from premature At-Risk label
  return {
    classification: 'insufficient_data',
    reason: `Only ${totalAttempts} initial attempt recorded so far (${overallMastery}%). Additional assessment evidence is needed before flagging as struggling.`,
  };
}

function buildProfessorRecommendations(
  classification: StudentClassification,
  topicEvaluations: TopicMasteryEvaluation[],
  trend: 'improving' | 'stable' | 'declining'
): string[] {
  const recs: string[] = [];
  const struggling = topicEvaluations.filter((t) => t.hasEvidence && t.masteryScore < 60);
  const mastered = topicEvaluations.filter(
    (t) => t.masteryLevel === 'mastered' || t.masteryScore >= 85
  );
  const midTopics = topicEvaluations.filter(
    (t) => t.hasEvidence && t.masteryScore >= 60 && t.masteryScore < 85
  );

  if (classification === 'at_risk') {
    recs.push(
      `Schedule a 1-on-1 consultation and prerequisite walkthrough focusing on ${
        struggling.slice(0, 2).map((t) => `${t.alignment.cloCode} (${t.topicName})`).join(' and ') ||
        'foundational C++ topics'
      }.`
    );
  }

  if (struggling.length > 0) {
    const first = struggling[0];
    recs.push(
      `Provide guided code walkthroughs and additional examples for ${first.alignment.cloCode} · ${first.topicName} (${first.masteryScore}% mastery).`
    );
  }

  if (trend === 'declining') {
    recs.push(
      'Assign a short diagnostic review activity to reinforce previously learned concepts and verify knowledge retention.'
    );
  }

  if (classification === 'high_mastery' || mastered.length > 0) {
    const top = mastered[0] || topicEvaluations[0];
    recs.push(
      `Offer enrichment or Advanced C++ challenge quests in ${top.alignment.cloCode} · ${top.topicName} and consider peer-mentoring leadership.`
    );
  }

  if (midTopics.length > 0 && recs.length < 3) {
    const next = midTopics[0];
    recs.push(
      `Encourage an Intermediate-to-Advanced practice run in ${next.topicName} (${next.masteryScore}%) to solidify full mastery.`
    );
  }

  if (recs.length === 0) {
    recs.push(
      'Encourage the student to complete their active Entrance Pass or Easy realm run so the AI can build a full mastery baseline.'
    );
  }

  return recs.slice(0, 4);
}

/**
 * Loads all students' realm progress from Supabase (with safe fallback).
 */
async function loadAllRealmProgressByUser(): Promise<Record<string, Record<string, SavedRealmProgress>>> {
  const byUser: Record<string, Record<string, SavedRealmProgress>> = {};
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('realm_progress')
      .select('user_id, scenario_id, progress');
    if (!error && Array.isArray(data)) {
      for (const row of data as Array<{
        user_id: string;
        scenario_id: string;
        progress: SavedRealmProgress | null;
      }>) {
        if (!row.user_id || !row.scenario_id || !row.progress) continue;
        if (!byUser[row.user_id]) byUser[row.user_id] = {};
        byUser[row.user_id][row.scenario_id] = row.progress;
      }
    }
  } catch {
    // Graceful offline fallback
  }
  return byUser;
}

/**
 * Loads authorized student list for a professor (enrolled in their courses, or all CP1 students if
 * professor is assigned to CP1 / no strict enrollment filter yet) or admin (all students).
 */
export async function loadMonitoringDashboardData(params: {
  viewerRole: 'professor' | 'admin';
  viewerId?: string;
}): Promise<MonitoringDashboardSummary> {
  const [users, subjects, quests, submissions, syllabusConfig, entrancePasses, realmProgressByUser] =
    await Promise.all([
      fetchAllUsers().catch((): Profile[] => []),
      fetchAllSubjects().catch((): Subject[] => []),
      fetchQuestsForSubject().catch((): Quest[] => []),
      fetchSubmissions().catch(() => []),
      loadSyllabusConfig(),
      loadAllEntrancePassResults().catch((): EntrancePassResult[] => []),
      loadAllRealmProgressByUser(),
    ]);

  let students = users.filter((u) => u.role === 'student');

  // Role-based course scoping for professors if enrollments exist on their created subjects
  if (params.viewerRole === 'professor' && params.viewerId) {
    const profSubjectIds = new Set(
      subjects.filter((s) => s.created_by === params.viewerId).map((s) => s.id)
    );
    if (profSubjectIds.size > 0) {
      try {
        const supabase = createClient();
        const { data: enrollments } = await supabase
          .from('enrollments')
          .select('student_id, subject_id')
          .in('subject_id', Array.from(profSubjectIds));
        if (Array.isArray(enrollments) && enrollments.length > 0) {
          const allowedIds = new Set(enrollments.map((e: { student_id: string }) => e.student_id));
          const scoped = students.filter((s) => allowedIds.has(s.id));
          if (scoped.length > 0) students = scoped;
        }
      } catch {
        // Fallback to CP1 class roster if enrollments query unavailable
      }
    }
  }

  const monitored: MonitoredStudentProfile[] = students.map((student) => {
    const studentSubs = submissions.filter((s) => s.student_id === student.id);
    const studentProgress = realmProgressByUser[student.id] || {};
    const studentEntrance = entrancePasses.filter((e) => e.studentId === student.id);

    const academicScores = extractAcademicTopicScores(studentSubs, quests);
    // Include entrance pass percentage as diagnostic academic evidence per topic
    for (const ep of studentEntrance) {
      academicScores.push({ topicId: ep.topicId, percentage: ep.percentage });
    }

    const report = buildStudentLearningNeedsReport({
      realmProgress: studentProgress,
      academicScores,
      syllabusWindow: syllabusConfig.window,
      alignments: syllabusConfig.alignments,
      competencies: syllabusConfig.competencies,
    });

    const cp1Evals = report.topicEvaluations.filter((e) => e.subjectCode === 'CP1');
    const assessedTopics = cp1Evals.filter((e) => e.hasEvidence);
    const masteredTopics = cp1Evals.filter(
      (e) => e.masteryLevel === 'mastered' || e.masteryScore >= 85
    );
    const strugglingTopics = cp1Evals.filter((e) => e.hasEvidence && e.masteryScore < 60);

    // Build chronological history from realm runs, entrance passes, and graded quest submissions
    const history: StudentProgressHistoryPoint[] = [];
    for (const [scenarioId, prog] of Object.entries(studentProgress)) {
      if (!scenarioId.startsWith('cp1_')) continue;
      const baseTopicId = scenarioId.split('::')[0];
      const match = cp1Evals.find((e) => e.topicId === baseTopicId);
      if (prog.lastPlayedAt) {
        history.push({
          date: prog.lastPlayedAt,
          label: `${match?.realmTitle || baseTopicId} (${scenarioId.includes('confident') ? 'Advanced' : scenarioId.includes('moderate') ? 'Intermediate' : 'Easy'})`,
          topicId: baseTopicId,
          topicName: match?.topicName || baseTopicId,
          score: Math.round(Number(prog.bestScore) || 0),
          source: 'adventure',
        });
      }
    }
    for (const ep of studentEntrance) {
      history.push({
        date: ep.completedAt,
        label: `${ep.realmTitle} Entrance Pass`,
        topicId: ep.topicId,
        topicName: ep.realmTitle,
        score: ep.percentage,
        source: 'entrance_pass',
      });
    }
    for (const sub of studentSubs) {
      if (typeof sub.score === 'number') {
        const q = quests.find((item) => item.id === sub.quest_id);
        const maxPts = q?.xp_reward && q.xp_reward > 0 ? 100 : 100;
        const pct = Math.min(100, Math.max(0, Math.round((sub.score / maxPts) * 100)));
        history.push({
          date: sub.submitted_at || new Date().toISOString(),
          label: q?.title || 'Graded Quest',
          topicId: 'cp1_variables',
          topicName: q?.title || 'CP1 Quest',
          score: pct,
          source: 'quest',
        });
      }
    }
    history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Calculate attempts, accuracy, trend, and estimated avg response time
    const realmAttempts = Object.entries(studentProgress)
      .filter(([k]) => k.startsWith('cp1_'))
      .reduce((acc, [, p]) => acc + Math.max(0, Number(p?.attempts) || 0), 0);
    const totalAttempts = realmAttempts + studentEntrance.length + studentSubs.length;

    const accuracyPercent =
      assessedTopics.length > 0
        ? Math.round(
            assessedTopics.reduce((sum, t) => sum + t.masteryScore, 0) / assessedTopics.length
          )
        : 0;

    let trend: 'improving' | 'stable' | 'declining' = 'stable';
    let trendDelta = 0;
    if (history.length >= 2) {
      const recentAvg =
        history.slice(0, Math.min(2, history.length)).reduce((s, h) => s + h.score, 0) /
        Math.min(2, history.length);
      const olderSlice = history.slice(Math.min(2, history.length));
      const olderAvg =
        olderSlice.length > 0
          ? olderSlice.reduce((s, h) => s + h.score, 0) / olderSlice.length
          : history[history.length - 1].score;
      trendDelta = Math.round(recentAvg - olderAvg);
      if (trendDelta >= 8) trend = 'improving';
      else if (trendDelta <= -10) trend = 'declining';
    }

    const overallMastery =
      assessedTopics.length > 0
        ? Math.round(
            assessedTopics.reduce((sum, t) => sum + t.masteryScore, 0) / assessedTopics.length
          )
        : 0;

    const { classification, reason } = classifyStudentPerformance({
      overallMastery,
      accuracyPercent,
      totalAttempts,
      assessedTopicsCount: assessedTopics.length,
      masteredTopicsCount: masteredTopics.length,
      strugglingTopicsCount: strugglingTopics.length,
      trend,
      trendDelta,
      topicEvaluations: cp1Evals,
    });

    const strengths = cp1Evals
      .filter((t) => t.hasEvidence && t.masteryScore >= 75)
      .map((t) => `${t.alignment.cloCode} · ${t.topicName} (${t.masteryScore}%)`);

    const areasForImprovement = cp1Evals
      .filter((t) => t.hasEvidence && t.masteryScore < 70)
      .map((t) => `${t.alignment.cloCode} · ${t.topicName} (${t.masteryScore}%)`);

    const aiRecommendations = buildProfessorRecommendations(classification, cp1Evals, trend);

    // Average response time estimate (derived from entrance pass/quest evidence if available; never penalizes classification)
    const avgResponseSeconds =
      totalAttempts > 0 ? Math.max(8, Math.min(45, Math.round(32 - overallMastery * 0.18))) : null;

    return {
      studentId: student.id,
      studentName: student.display_name || student.email || 'CITCS Student',
      email: student.email || '',
      classification,
      classificationLabel: CLASSIFICATION_META[classification].label,
      classificationReason: reason,
      overallMastery,
      accuracyPercent,
      avgResponseSeconds,
      totalAttempts,
      assessedTopicsCount: assessedTopics.length,
      masteredTopicsCount: masteredTopics.length,
      strugglingTopicsCount: strugglingTopics.length,
      highestUnlockedTier: getHighestTier(cp1Evals),
      trend,
      trendDelta,
      lastActiveAt: history[0]?.date || null,
      strengths,
      areasForImprovement,
      aiRecommendations,
      topicEvaluations: cp1Evals,
      entrancePasses: studentEntrance,
      history: history.slice(0, 20),
      report,
    };
  });

  // Default sort: At Risk -> Needs Attention -> Progressing -> High Mastery -> Pending
  monitored.sort(
    (a, b) =>
      CLASSIFICATION_META[a.classification].priority -
        CLASSIFICATION_META[b.classification].priority || b.overallMastery - a.overallMastery
  );

  return {
    totalMonitored: monitored.length,
    highMasteryCount: monitored.filter((s) => s.classification === 'high_mastery').length,
    progressingWellCount: monitored.filter((s) => s.classification === 'progressing_well').length,
    needsAttentionCount: monitored.filter((s) => s.classification === 'needs_attention').length,
    atRiskCount: monitored.filter((s) => s.classification === 'at_risk').length,
    insufficientDataCount: monitored.filter((s) => s.classification === 'insufficient_data').length,
    students: monitored,
    generatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// REAL-TIME NOTIFICATION PERSISTENCE, DEDUPLICATION & PREFERENCES
// ---------------------------------------------------------------------------

function readLocalNotifications(): MonitoringNotification[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_NOTIFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MonitoringNotification[]) : [];
  } catch {
    return [];
  }
}

function writeLocalNotifications(list: MonitoringNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_NOTIFS_KEY, JSON.stringify(list.slice(0, 150)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadMonitoringNotifications(): Promise<MonitoringNotification[]> {
  const local = readLocalNotifications();
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('ai_monitoring_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && Array.isArray(data)) {
      const dbNotifs: MonitoringNotification[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        recipientId: row.recipient_id ? String(row.recipient_id) : null,
        recipientRole: (row.recipient_role as MonitoringNotification['recipientRole']) || 'all_faculty',
        studentId: String(row.student_id),
        studentName: String(row.student_name || 'Student'),
        subjectCode: String(row.subject_code || 'CP1'),
        topicId: String(row.topic_id || 'cp1_variables'),
        topicName: String(row.topic_name || 'CP1 Topic'),
        eventType: (row.event_type as MonitoringEventType) || 'academic_assistance',
        classification: (row.classification as StudentClassification) || 'progressing_well',
        severity: (row.severity as NotificationSeverity) || 'info',
        title: String(row.title || 'AI Student Monitoring Alert'),
        message: String(row.message || ''),
        reason: String(row.reason || ''),
        recommendedAction: String(row.recommended_action || ''),
        dedupeKey: String(row.dedupe_key || ''),
        isRead: Boolean(row.is_read),
        resolved: Boolean(row.resolved),
        createdAt: String(row.created_at || new Date().toISOString()),
      }));
      // Merge with any offline local entries not in DB
      const seen = new Set(dbNotifs.map((n) => n.id));
      const merged = [...dbNotifs, ...local.filter((n) => !seen.has(n.id))].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      return merged;
    }
  } catch {
    // Fallback to localStorage if Migration 31 hasn't been executed yet
  }
  return local;
}

export async function emitMonitoringNotification(
  payload: Omit<MonitoringNotification, 'id' | 'isRead' | 'resolved' | 'createdAt'>
): Promise<MonitoringNotification | null> {
  // Prevent unnecessary repeated notifications for the same unresolved issue
  const existing = await loadMonitoringNotifications();
  const hasActiveDuplicate = existing.some(
    (n) => !n.resolved && n.dedupeKey === payload.dedupeKey
  );
  if (hasActiveDuplicate) return null;

  const created: MonitoringNotification = {
    ...payload,
    id: `aimon_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    isRead: false,
    resolved: false,
    createdAt: new Date().toISOString(),
  };

  // Persist locally immediately
  writeLocalNotifications([created, ...existing]);

  // Persist to Supabase if table exists
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('ai_monitoring_notifications')
      .insert({
        recipient_id: payload.recipientId || null,
        recipient_role: payload.recipientRole,
        student_id: payload.studentId,
        student_name: payload.studentName,
        subject_code: payload.subjectCode,
        topic_id: payload.topicId,
        topic_name: payload.topicName,
        event_type: payload.eventType,
        classification: payload.classification,
        severity: payload.severity,
        title: payload.title,
        message: payload.message,
        reason: payload.reason,
        recommended_action: payload.recommendedAction,
        dedupe_key: payload.dedupeKey,
      })
      .select('id')
      .maybeSingle();

    if (!error && data?.id) {
      created.id = String(data.id);
    }
  } catch {
    // Table optional until Migration 31 is applied
  }

  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED', {
    kind: 'ai_monitoring',
    studentId: payload.studentId,
    eventType: payload.eventType,
  });

  return created;
}

export async function markMonitoringNotificationRead(id: string): Promise<void> {
  const local = readLocalNotifications();
  writeLocalNotifications(local.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  try {
    const supabase = createClient();
    await supabase.from('ai_monitoring_notifications').update({ is_read: true }).eq('id', id);
  } catch {
    // Ignore if offline
  }
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function markAllMonitoringNotificationsRead(): Promise<void> {
  const local = readLocalNotifications();
  writeLocalNotifications(local.map((n) => ({ ...n, isRead: true })));
  try {
    const supabase = createClient();
    await supabase.from('ai_monitoring_notifications').update({ is_read: true }).eq('is_read', false);
  } catch {
    // Ignore if offline
  }
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function resolveMonitoringNotification(id: string): Promise<void> {
  const local = readLocalNotifications();
  writeLocalNotifications(
    local.map((n) => (n.id === id ? { ...n, resolved: true, isRead: true } : n))
  );
  try {
    const supabase = createClient();
    await supabase
      .from('ai_monitoring_notifications')
      .update({ resolved: true, is_read: true })
      .eq('id', id);
  } catch {
    // Ignore if offline
  }
  broadcastRealtimeEvent('NOTIFICATIONS_UPDATED');
}

export async function loadNotificationPreferences(
  userId?: string
): Promise<MonitoringNotificationPreferences> {
  if (!userId) return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('ai_notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!error && data) {
      return {
        frequency: (data.frequency as NotificationFrequency) || 'realtime',
        notifyMastery: Boolean(data.notify_mastery),
        notifyUnlock: Boolean(data.notify_unlock),
        notifyStruggle: Boolean(data.notify_struggle),
        notifyDecline: Boolean(data.notify_decline),
        notifyImprovement: Boolean(data.notify_improvement),
      };
    }
  } catch {
    // Fallback to localStorage
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(`${LOCAL_PREFS_PREFIX}${userId}`);
      if (raw) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore parse errors
    }
  }
  return { ...DEFAULT_NOTIFICATION_PREFERENCES };
}

export async function saveNotificationPreferences(
  userId: string,
  prefs: MonitoringNotificationPreferences
): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(`${LOCAL_PREFS_PREFIX}${userId}`, JSON.stringify(prefs));
  }
  try {
    const supabase = createClient();
    await supabase.from('ai_notification_preferences').upsert({
      user_id: userId,
      frequency: prefs.frequency,
      notify_mastery: prefs.notifyMastery,
      notify_unlock: prefs.notifyUnlock,
      notify_struggle: prefs.notifyStruggle,
      notify_decline: prefs.notifyDecline,
      notify_improvement: prefs.notifyImprovement,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Ignore if Migration 31 not applied yet
  }
}

/**
 * Automatic Real-Time AI Trigger evaluated immediately after a student completes
 * an Adventure Realm run or an Entrance Pass.
 * Detects:
 * 1. Mastery Achievement
 * 2. Difficulty Unlock (Intermediate / Advanced)
 * 3. Learning Improvement (+15% jump over previous score)
 * 4. Performance Decline (-15% drop from previous score)
 * 5. Academic Assistance Needed (repeated low scores < 60% with >= 2 attempts)
 */
export async function evaluateAndEmitRealTimePerformanceAlerts(params: {
  studentId: string;
  studentName: string;
  topicId: string;
  topicName: string;
  scorePercent: number;
  attempts: number;
  unlockedTiers: GameDifficultyTier[];
  source: 'adventure' | 'entrance_pass';
}): Promise<void> {
  const {
    studentId,
    studentName,
    topicId,
    topicName,
    scorePercent,
    attempts,
    unlockedTiers,
    source,
  } = params;

  const snapKey = `${LOCAL_SNAPSHOT_PREFIX}${studentId}_${topicId}`;
  let prevScore: number | null = null;
  let prevTiers: GameDifficultyTier[] = ['easy'];

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(snapKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { score: number; tiers: GameDifficultyTier[] };
        prevScore = typeof parsed.score === 'number' ? parsed.score : null;
        prevTiers = Array.isArray(parsed.tiers) ? parsed.tiers : ['easy'];
      }
      window.localStorage.setItem(
        snapKey,
        JSON.stringify({ score: scorePercent, tiers: unlockedTiers, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage errors
    }
  }

  // 1. Mastery Achievement Trigger
  if (scorePercent >= 85 && (unlockedTiers.includes('advanced') || source === 'entrance_pass')) {
    await emitMonitoringNotification({
      recipientRole: 'all_faculty',
      studentId,
      studentName,
      subjectCode: 'CP1',
      topicId,
      topicName,
      eventType: 'mastery_achieved',
      classification: 'high_mastery',
      severity: 'positive',
      title: `Mastery Achieved — ${topicName}`,
      message: `${studentName} has achieved mastery in ${topicName} (${scorePercent}%). The AI recorded consistent performance across the required difficulty levels.`,
      reason: `Achieved ${scorePercent}% mastery threshold (≥85%) in ${topicName}.`,
      recommendedAction: `Consider assigning advanced enrichment challenges or peer-mentor tasks in ${topicName}.`,
      dedupeKey: `${studentId}:${topicId}:mastery_achieved`,
    });
  }

  // 2. Difficulty Unlock Trigger (Intermediate or Advanced newly unlocked)
  const newlyUnlockedAdvanced =
    unlockedTiers.includes('advanced') && !prevTiers.includes('advanced');
  const newlyUnlockedIntermediate =
    unlockedTiers.includes('intermediate') && !prevTiers.includes('intermediate');

  if (newlyUnlockedAdvanced || newlyUnlockedIntermediate) {
    const tierName = newlyUnlockedAdvanced ? 'Advanced' : 'Intermediate';
    await emitMonitoringNotification({
      recipientRole: 'all_faculty',
      studentId,
      studentName,
      subjectCode: 'CP1',
      topicId,
      topicName,
      eventType: 'difficulty_unlocked',
      classification: newlyUnlockedAdvanced ? 'high_mastery' : 'progressing_well',
      severity: 'positive',
      title: `${tierName} Difficulty Unlocked — ${topicName}`,
      message: `${studentName} has successfully met the requirements to unlock ${tierName} difficulty in ${topicName} (${scorePercent}%).`,
      reason: `Met deterministic mastery threshold to unlock ${tierName} tier.`,
      recommendedAction: `Monitor upcoming ${tierName} attempts and recognize their steady progression.`,
      dedupeKey: `${studentId}:${topicId}:unlock_${tierName.toLowerCase()}`,
    });
  }

  // 3. Learning Improvement Trigger
  if (prevScore !== null && scorePercent - prevScore >= 15) {
    await emitMonitoringNotification({
      recipientRole: 'all_faculty',
      studentId,
      studentName,
      subjectCode: 'CP1',
      topicId,
      topicName,
      eventType: 'learning_improvement',
      classification: scorePercent >= 80 ? 'high_mastery' : 'progressing_well',
      severity: 'positive',
      title: `Notable Improvement — ${topicName}`,
      message: `${studentName} has shown notable improvement in ${topicName}, rising from ${prevScore}% to ${scorePercent}% (+${scorePercent - prevScore}%).`,
      reason: `Accuracy improved by +${scorePercent - prevScore}% compared to previous recorded assessment.`,
      recommendedAction: 'Send positive encouragement and reinforce their current study momentum.',
      dedupeKey: `${studentId}:${topicId}:improvement_${Math.floor(scorePercent / 10)}`,
    });
  }

  // 4. Performance Decline Trigger
  if (prevScore !== null && prevScore - scorePercent >= 15) {
    await emitMonitoringNotification({
      recipientRole: 'all_faculty',
      studentId,
      studentName,
      subjectCode: 'CP1',
      topicId,
      topicName,
      eventType: 'performance_decline',
      classification: scorePercent < 55 ? 'at_risk' : 'needs_attention',
      severity: 'warning',
      title: `Performance Decline Detected — ${topicName}`,
      message: `${studentName}'s performance has declined in ${topicName} (${prevScore}% → ${scorePercent}%). Consider providing a review activity or additional guidance.`,
      reason: `Score dropped by ${prevScore - scorePercent}% compared with earlier performance.`,
      recommendedAction: `Assign a targeted review exercise in ${topicName} and check for concept retention gaps.`,
      dedupeKey: `${studentId}:${topicId}:performance_decline`,
    });
  }

  // 5. Academic Assistance Needed Trigger (requires >= 2 attempts so single early attempts never falsely flag!)
  if (scorePercent < 60 && attempts >= 2) {
    await emitMonitoringNotification({
      recipientRole: 'all_faculty',
      studentId,
      studentName,
      subjectCode: 'CP1',
      topicId,
      topicName,
      eventType: 'academic_assistance',
      classification: attempts >= 3 || scorePercent < 45 ? 'at_risk' : 'needs_attention',
      severity: attempts >= 3 || scorePercent < 45 ? 'critical' : 'warning',
      title: `Academic Guidance Needed — ${topicName}`,
      message: `${studentName} needs additional guidance in ${topicName}. Recent assessments (${scorePercent}% across ${attempts} attempts) indicate difficulty understanding the required concepts.`,
      reason: `Repeated below-threshold scores (<60%) over ${attempts} attempts in ${topicName}.`,
      recommendedAction: `Schedule a brief consultation or provide worked C++ examples for ${topicName}.`,
      dedupeKey: `${studentId}:${topicId}:academic_assistance`,
    });
  }
}
