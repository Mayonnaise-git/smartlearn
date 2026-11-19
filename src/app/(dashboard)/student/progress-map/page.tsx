"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, CircleDashed, Compass, LockKeyhole, MapPinned, Sparkles, Trophy } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import { loadRealmProgressFromSupabase } from '@/lib/game-engine/supabase-progress';
import type { SavedRealmProgress } from '@/lib/game-engine/types';
import type { TopicDifficultyRating } from '@/types';

const tierForRating = (rating?: TopicDifficultyRating) => rating === 'struggling' ? 'easy' : rating === 'moderate' ? 'intermediate' : rating === 'confident' ? 'advanced' : null;
const progressKey = (scenarioId: string, rating?: TopicDifficultyRating) => `${scenarioId}::${rating || 'unrated'}`;

export default function AdventureProgressMapPage() {
  const { profile } = useProfile();
  const [preferences, setPreferences] = useState<Record<string, TopicDifficultyRating>>({});
  const [progress, setProgress] = useState<Record<string, SavedRealmProgress>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subjectCode, setSubjectCode] = useState('CP1');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!profile?.id) return;
      setLoading(true); setError('');
      try {
        const supabase = createClient();
        const [{ data, error: preferenceError }, savedProgress] = await Promise.all([
          supabase.from('student_topic_difficulties').select('topic_id, difficulty').eq('student_id', profile.id),
          loadRealmProgressFromSupabase(profile.id),
        ]);
        if (preferenceError) throw preferenceError;
        if (!cancelled) {
          const next: Record<string, TopicDifficultyRating> = {};
          (data || []).forEach((row: { topic_id: string; difficulty: TopicDifficultyRating }) => { next[row.topic_id] = row.difficulty; });
          setPreferences(next); setProgress(savedProgress);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load your Adventure Mode progress.');
      } finally { if (!cancelled) setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, [profile?.id]);

  const topics = useMemo(() => CANONICAL_TOPICS.filter(topic => topic.subject_code === subjectCode).sort((a,b) => a.order_index - b.order_index), [subjectCode]);
  const subject = PILOT_SUBJECTS.find(item => item.code === subjectCode);
  const summary = useMemo(() => {
    const states = topics.map(topic => {
      const rating = preferences[topic.id];
      const tier = tierForRating(rating);
      const scenario = tier ? GAME_SCENARIOS.find(item => item.topicId === topic.id && item.difficultyTier === tier) : undefined;
      const saved = scenario ? progress[progressKey(scenario.id, rating)] : undefined;
      const record = saved;
      const status = !rating ? 'path' : !scenario ? 'content' : record?.completed ? 'completed' : 'unlocked';
      return { topic, rating, scenario, record, status };
    });
    return { states, completed: states.filter(x => x.status === 'completed').length, unlocked: states.filter(x => x.status === 'unlocked').length, path: states.filter(x => x.status === 'path').length, content: states.filter(x => x.status === 'content').length };
  }, [topics, preferences, progress]);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden border-2 border-amber-700 bg-gradient-to-br from-[#24170e] via-[#172b24] to-[#101b18] p-5 sm:p-7 shadow-xl">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full border border-emerald-300/10" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-amber-300"><MapPinned size={15}/> Student Adventure Mode</div>
            <h1 className="text-2xl font-black tracking-wide text-emerald-50 sm:text-3xl">Adventure Progress Map</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100/70">Your personal learning route across the three core subjects. Completed realms and saved progress are loaded from your own Adventure Mode records.</p>
          </div>
          <Link href={`/student/realm?subject=${subjectCode}`} className="inline-flex items-center justify-center gap-2 border border-amber-400 bg-amber-400 px-4 py-3 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300">Open Adventure Mode <ArrowRight size={15}/></Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-emerald-900 bg-[#10231d] p-4"><p className="text-[9px] font-bold uppercase tracking-widest text-emerald-200/50">Completed</p><p className="mt-2 text-2xl font-black text-emerald-300">{loading ? '—' : summary.completed}</p></div>
        <div className="border border-sky-900 bg-[#101e29] p-4"><p className="text-[9px] font-bold uppercase tracking-widest text-sky-200/50">Available</p><p className="mt-2 text-2xl font-black text-sky-300">{loading ? '—' : summary.unlocked}</p></div>
        <div className="border border-amber-900 bg-[#281e12] p-4"><p className="text-[9px] font-bold uppercase tracking-widest text-amber-200/50">Path not set</p><p className="mt-2 text-2xl font-black text-amber-300">{loading ? '—' : summary.path}</p></div>
        <div className="border border-violet-900 bg-[#20172b] p-4"><p className="text-[9px] font-bold uppercase tracking-widest text-violet-200/50">Coming content</p><p className="mt-2 text-2xl font-black text-violet-300">{loading ? '—' : summary.content}</p></div>
      </section>

      <section className="flex flex-wrap gap-2">
        {PILOT_SUBJECTS.map(item => <button key={item.code} onClick={() => setSubjectCode(item.code)} className={`border px-4 py-3 text-left transition ${subjectCode === item.code ? 'border-amber-400 bg-amber-400 text-amber-950' : 'border-amber-900 bg-[#21160e] text-amber-100/70 hover:border-amber-600'}`}><span className="block text-[9px] font-black tracking-widest">{item.code}</span><span className="mt-1 block text-xs font-bold">{item.name}</span></button>)}
      </section>

      <section className="border border-amber-900/70 bg-[#17130f] p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-500">Selected learning route</p><h2 className="mt-1 text-lg font-black text-amber-50">{subject?.name}</h2></div><div className="flex items-center gap-2 text-[10px] text-amber-100/50"><Compass size={15}/>{topics.length} topics</div></div>
        {loading ? <div className="py-12 text-center text-sm text-amber-100/60">Loading your saved learning path...</div> : error ? <div className="border border-red-900 bg-red-950/30 p-4 text-sm text-red-200">{error}</div> : (
          <div className="relative space-y-3">
            <div className="absolute bottom-8 left-[27px] top-8 w-px bg-gradient-to-b from-emerald-500/60 via-amber-500/30 to-transparent" />
            {summary.states.map(({ topic, rating, scenario, record, status }, index) => {
              const done = status === 'completed'; const available = status === 'unlocked';
              const Icon = done ? CheckCircle2 : available ? CircleDashed : LockKeyhole;
              const card = <div className={`relative flex gap-4 border p-4 ${done ? 'border-emerald-700/70 bg-emerald-950/25' : available ? 'border-sky-800/70 bg-sky-950/20' : 'border-amber-900/50 bg-[#21180f]/70'}`}>
                <div className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center border-2 bg-[#17130f] ${done ? 'border-emerald-400 text-emerald-300' : available ? 'border-sky-400 text-sky-300' : 'border-amber-800 text-amber-700'}`}><Icon size={16}/></div>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-black tracking-widest text-amber-500">REALM {String(index+1).padStart(2,'0')}</span><span className={`text-[8px] font-black uppercase tracking-widest ${done ? 'text-emerald-300' : available ? 'text-sky-300' : 'text-amber-500/70'}`}>{done ? 'Completed' : available ? 'Available to play' : status === 'path' ? 'Set topic difficulty' : 'Scenario not authored yet'}</span></div><h3 className="mt-1 text-sm font-black text-amber-50">{topic.realm_title}</h3><p className="mt-1 text-xs font-semibold text-amber-100/80">{topic.name}</p><p className="mt-1 text-[11px] leading-5 text-amber-100/45">{topic.description}</p>
                  {rating && <p className="mt-2 text-[9px] uppercase tracking-wider text-amber-300/70">Self-assessment: {rating.replace('_',' ')}</p>}
                  {record && <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-emerald-200/80"><span>{record.bestScore}% best score</span><span>{record.xp} XP</span><span>{record.stars} stars</span>{record.relicUnlocked && <span className="inline-flex items-center gap-1"><Trophy size={11}/> Relic earned</span>}</div>}
                </div>
                {available && scenario && <Link href={`/student/realm?subject=${subjectCode}&scenario=${encodeURIComponent(scenario.id)}`} className="my-auto inline-flex shrink-0 items-center gap-1 border border-sky-500/70 bg-sky-500/10 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-sky-200 hover:bg-sky-500/20">Play <ArrowRight size={12}/></Link>}
                {done && scenario && <Link href={`/student/realm?subject=${subjectCode}&scenario=${encodeURIComponent(scenario.id)}`} className="my-auto inline-flex shrink-0 items-center gap-1 border border-emerald-700 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-emerald-200 hover:bg-emerald-900/30">Replay <ArrowRight size={12}/></Link>}
                {status === 'path' && <Link href={`/student/topics?subject=${subjectCode}`} className="my-auto shrink-0 border border-amber-700 px-3 py-2 text-[9px] font-black uppercase text-amber-200 hover:bg-amber-900/30">Set path</Link>}
              </div>;
              return <div key={topic.id}>{card}</div>;
            })}
          </div>
        )}
      </section>
      <p className="flex items-start gap-2 text-[10px] leading-5 text-amber-100/40"><Sparkles size={13} className="mt-0.5 shrink-0"/>This map displays Adventure Mode only. Professor-created quizzes, activities, and quests are intentionally excluded. Topics without an authored Adventure scenario are labeled clearly and are not presented as playable.</p>
    </div>
  );
}
