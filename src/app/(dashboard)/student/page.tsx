'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PixelHUD } from '@/components/dashboard/PixelHUD';
import { updateCachedProfile, useProfile } from '@/hooks/useProfile';
import { Subject } from '@/types';
import { CharacterConfig, DEFAULT_CHARACTER } from '@/components/character/PixelCharacter';
import {
  fetchAllSubjects,
  updateStudentCharacterAvatar,
  fetchStudentEnrollments,
  enrollStudentInSubject,
  fetchQuestsForSubject,
  fetchSubmissions,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { PILOT_SUBJECTS } from '@/lib/constants';
import { loadRealmProgressFromSupabase, calculateCanonicalAdventureXp } from '@/lib/game-engine/supabase-progress';
import { createClient } from '@/lib/supabase/client';
import { TopicDifficultyRating } from '@/types';
import { buildStudentLearningNeedsReport, StudentLearningNeedsReport } from '@/lib/ai/mastery-engine';
import { extractAcademicTopicScores, loadSyllabusConfig } from '@/lib/ai/syllabus-service';
import { AILearningNeedsPanel } from '@/components/ai/AILearningNeedsPanel';

export default function StudentDashboardPage() {
  const { profile } = useProfile();
  const userName = profile?.display_name || profile?.email?.split('@')[0] || 'Adventurer';

  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>(DEFAULT_CHARACTER);
  const [characterReady, setCharacterReady] = useState(false);
  const [academicSubjects, setAcademicSubjects] = useState<Subject[]>([]);
  const [availableAcademicSubjects, setAvailableAcademicSubjects] = useState<Subject[]>([]);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [enrollMessage, setEnrollMessage] = useState('');
  const [totalXp, setTotalXp] = useState(0);
  const [learningNeedsReport, setLearningNeedsReport] = useState<StudentLearningNeedsReport | null>(null);
  const [aiLoading, setAiLoading] = useState(true);

  // Parse character config from profile avatar_url
  useEffect(() => {
    // Do not paint the default adventurer while the profile is still loading.
    // The placeholder remains visible until the saved avatar (or true default) is known.
    if (!profile) {
      setCharacterReady(false);
      return;
    }
    if (profile.avatar_url?.startsWith('character:')) {
      try {
        const parsed = JSON.parse(profile.avatar_url.replace('character:', ''));
        setCharacterConfig({ ...DEFAULT_CHARACTER, ...parsed });
      } catch {
        setCharacterConfig(DEFAULT_CHARACTER);
      }
    } else {
      setCharacterConfig(DEFAULT_CHARACTER);
    }
    setCharacterReady(true);
  }, [profile?.id, profile?.avatar_url]);

  const handleUpdateCharacter = async (newConfig: CharacterConfig) => {
    setCharacterConfig(newConfig);
    if (profile?.id) {
      await updateStudentCharacterAvatar(profile.id, newConfig);
      // Keep the shared profile snapshot in sync so Realm and Adventure Mode
      // immediately receive the newly saved character without a page refresh.
      updateCachedProfile({
        avatar_url: `character:${JSON.stringify(newConfig)}`,
      });
    }
  };

  const loadData = useCallback(async () => {
    try {
      setAiLoading(true);
      const supabase = createClient();
      const [subs, enrollments, adventureProgress, syllabusConfig, allQuests, studentSubmissions, diffRes] = await Promise.all([
        fetchAllSubjects(),
        profile?.id ? fetchStudentEnrollments(profile.id) : Promise.resolve([]),
        profile?.id ? loadRealmProgressFromSupabase(profile.id) : Promise.resolve({}),
        loadSyllabusConfig(),
        fetchQuestsForSubject().catch(() => []),
        profile?.id ? fetchSubmissions(undefined, profile.id).catch(() => []) : Promise.resolve([]),
        profile?.id
          ? supabase.from('student_topic_difficulties').select('topic_id, difficulty').eq('student_id', profile.id)
          : Promise.resolve({ data: [] as Array<{ topic_id: string; difficulty: TopicDifficultyRating }> }),
      ]);

      const adventureCodes = new Set(PILOT_SUBJECTS.map((subject) => subject.code.toUpperCase()));
      const enrolledIds = new Set(enrollments.map((enrollment) => enrollment.subject_id));
      // The same three core subject records back the professor-managed academic
      // catalog and the independent Adventure Mode catalog. Show only these
      // predefined subjects in Academic Subjects; never expose ad-hoc test
      // subjects (for example TEST-V5) in the student enrollment section.
      const academicCatalog = subs.filter((subject) =>
        adventureCodes.has(String(subject.code || '').trim().toUpperCase())
      );
      const enrolledAcademic = academicCatalog.filter((subject) => enrolledIds.has(subject.id));
      setAcademicSubjects(enrolledAcademic);

      setAvailableAcademicSubjects(academicCatalog.filter((subject) => !enrolledIds.has(subject.id)));

      // Profile level and XP are Adventure-only. Academic grading never awards
      // Adventure XP and must not affect the student's level.
      setTotalXp(calculateCanonicalAdventureXp(adventureProgress));

      const selfRatings: Record<string, TopicDifficultyRating> = {};
      ((diffRes as any)?.data || []).forEach((row: { topic_id: string; difficulty: TopicDifficultyRating }) => {
        selfRatings[row.topic_id] = row.difficulty;
      });
      const academicScores = extractAcademicTopicScores(studentSubmissions, allQuests);
      const report = buildStudentLearningNeedsReport({
        realmProgress: adventureProgress,
        selfRatings,
        academicScores,
        syllabusWindow: syllabusConfig.window,
        alignments: syllabusConfig.alignments,
        competencies: syllabusConfig.competencies,
      });
      setLearningNeedsReport(report);
    } catch (err) {
      console.error('Error loading student dashboard:', err);
    } finally {
      setAiLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(
    ['SUBJECTS_UPDATED', 'ENROLLMENTS_UPDATED', 'XP_UPDATED', 'ALL_DATA_CLEARED'],
    () => {
      loadData();
    }
  );

  const handleAcademicEnroll = async (subject: Subject) => {
    if (!profile?.id || enrollingId) return;
    setEnrollingId(subject.id);
    setEnrollMessage('');
    try {
      const result = await enrollStudentInSubject(profile.id, subject);
      setEnrollMessage(result.message);
      if (result.success) await loadData();
    } catch (error) {
      setEnrollMessage(error instanceof Error ? error.message : 'Unable to enroll right now.');
    } finally {
      setEnrollingId(null);
    }
  };



  return (
    <div className="flex flex-col gap-6">
      {/* Main Student HUD Banner */}
      <PixelHUD
        totalXp={totalXp}
        userName={userName}
        characterConfig={characterConfig}
        characterReady={characterReady}
        onUpdateCharacter={handleUpdateCharacter}
        profileId={profile?.id}
        equippedRewardType={profile?.equipped_reward_type}
        equippedRewardId={profile?.equipped_reward_id}
      />

      {/* AI Program Competency & Syllabus-Aligned Learning Needs Engine */}
      <AILearningNeedsPanel report={learningNeedsReport} loading={aiLoading} />

      {/* Adventure Mode learning is available without professor-managed subject enrollment. */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-bold uppercase tracking-wide text-emerald-200" style={{ fontFamily: "'Press Start 2P', monospace" }}>Adventure Mode Learning Subjects</h2>
          <p className="text-xs text-emerald-100/65">Explore core CITCS topics and practice at your own pace through Adventure Mode. No professor enrollment is required.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PILOT_SUBJECTS.map((subject) => (
            <Link key={subject.code} href={`/student/topics?subject=${subject.code}`} className="group border-2 border-emerald-800 bg-[#0c2118] p-4 transition hover:border-amber-400 hover:bg-[#102b20]">
              <div className="text-[10px] font-black tracking-widest text-amber-300">{subject.code}</div>
              <h3 className="mt-2 text-sm font-bold text-emerald-50">{subject.name}</h3>
              <p className="mt-2 text-xs leading-5 text-emerald-100/65">{subject.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase text-amber-300">Explore topics <ArrowRight size={13}/></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Additional academic subjects are managed by professors and separate from Adventure Mode. */}
      <section className="flex flex-col gap-3 border-2 border-sky-900 bg-[#071724] p-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-bold uppercase tracking-wide text-sky-200" style={{ fontFamily: "'Press Start 2P', monospace" }}>Additional Academic Learning Subjects</h2>
          <p className="text-xs text-sky-100/65">Join subjects managed by your professors and access their additional learning activities.</p>
        </div>
        {enrollMessage && <p role="status" className="text-xs text-sky-200">{enrollMessage}</p>}
        {academicSubjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {academicSubjects.map((subject) => (
              <Link key={subject.id} href={`/student/subjects/${subject.id}`} className="border border-sky-800 bg-[#0b2232] p-3 hover:border-sky-400">
                <div className="text-[10px] font-bold text-sky-300">{subject.code}</div>
                <h3 className="mt-1 text-sm font-bold text-white">{subject.name}</h3>
                <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase text-sky-300">Open subject <ArrowRight size={13}/></span>
              </Link>
            ))}
          </div>
        ) : <p className="text-xs text-sky-100/60">You have not enrolled in any professor-managed subjects yet.</p>}
        {availableAcademicSubjects.length > 0 && (
          <div className="border-t border-sky-900 pt-3">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-sky-200">Available to Enroll</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {availableAcademicSubjects.map((subject) => (
                <div key={subject.id} className="flex items-center justify-between gap-3 border border-sky-900 bg-[#06131d] p-3">
                  <div><p className="text-xs font-bold text-white">{subject.name}</p><p className="text-[10px] text-sky-300">{subject.code}</p></div>
                  <button type="button" disabled={!!enrollingId} onClick={() => void handleAcademicEnroll(subject)} className="shrink-0 px-3 py-2 bg-sky-400 text-slate-950 text-[10px] font-bold disabled:opacity-50">{enrollingId === subject.id ? 'Enrolling…' : 'Enroll'}</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>


    </div>
  );
}
