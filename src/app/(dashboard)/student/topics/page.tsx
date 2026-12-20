'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckCircle2, Save, Sparkles } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';
import { CANONICAL_TOPICS, PILOT_SUBJECTS } from '@/lib/constants';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import { TopicDifficultyRating } from '@/types';

const tierForRating = (rating?: TopicDifficultyRating) =>
  rating === 'struggling' ? 'easy' : rating === 'moderate' ? 'intermediate' : rating === 'confident' ? 'advanced' : null;

const hasMatchingRealm = (topicId: string, rating?: TopicDifficultyRating) => {
  const tier = tierForRating(rating);
  return Boolean(tier && GAME_SCENARIOS.some((scenario) => scenario.topicId === topicId && scenario.difficultyTier === tier));
};

type Ratings = Record<string, TopicDifficultyRating>;
const choices: {
  value: TopicDifficultyRating;
  label: string;
  detail: string;
  tierSummary: string;
}[] = [
  {
    value: 'confident',
    label: 'Confident',
    detail: 'Advanced level (10 encounters) — I am confident in this topic and ready for harder mastery challenges.',
    tierSummary: 'Correlates to Advanced tier (10 encounters · unlocked once Intermediate reaches ≥75% mastery)',
  },
  {
    value: 'moderate',
    label: 'Need practice',
    detail: 'Intermediate level (8 encounters) — I know the basics, so I need structured practice to build proficiency.',
    tierSummary: 'Correlates to Intermediate tier (8 encounters · unlocked once Foundational reaches ≥60% mastery)',
  },
  {
    value: 'struggling',
    label: 'Difficult',
    detail: 'Foundational / Easy level (5 encounters) — This topic feels difficult, so I need step-by-step foundational help.',
    tierSummary: 'Correlates to Foundational (Easy) tier (5 encounters · available immediately to build core mastery)',
  },
];

export default function TopicSelectionPage() {
  const { profile } = useProfile();
  const [selectedSubject, setSelectedSubject] = useState('CP1');
  const [ratings, setRatings] = useState<Ratings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const topics = useMemo(() => CANONICAL_TOPICS.filter((topic) => topic.subject_code === selectedSubject), [selectedSubject]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('subject');
    if (requested && PILOT_SUBJECTS.some((subject) => subject.code === requested)) setSelectedSubject(requested);
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    let active = true;
    (async () => {
      setLoading(true);
      const supabase = createClient();
      const { data, error } = await supabase
        .from('student_topic_difficulties')
        .select('topic_id,difficulty')
        .eq('student_id', profile.id);
      if (!active) return;
      if (error) {
        setMessage('Unable to load saved topic selections. Please check that the topic-difficulty migration has been applied.');
      } else {
        const next: Ratings = {};
        (data || []).forEach((row: { topic_id: string; difficulty: TopicDifficultyRating }) => { next[row.topic_id] = row.difficulty; });
        setRatings(next);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [profile?.id]);

  const save = async () => {
    if (!profile?.id) return;
    const selectedCount = topics.filter((topic) => Boolean(ratings[topic.id])).length;
    if (selectedCount === 0) {
      setSaved(false);
      setMessage('Choose a difficulty for at least one topic before saving your learning path.');
      return;
    }
    setSaving(true); setMessage('');
    const rows = topics.filter((topic) => ratings[topic.id]).map((topic) => ({
      student_id: profile.id,
      topic_id: topic.id,
      subject_code: topic.subject_code,
      difficulty: ratings[topic.id],
      updated_at: new Date().toISOString(),
    }));
    const supabase = createClient();
    const { error } = rows.length
      ? await supabase.from('student_topic_difficulties').upsert(rows, { onConflict: 'student_id,topic_id' })
      : { error: null };
    setMessage(error ? `Could not save: ${error.message}` : 'Your topic preferences have been saved. Adventure Mode will show only realms matching the topics you rated.');
    setSaved(!error);
    setSaving(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-emerald-50">
      <div className="border-2 border-emerald-700 bg-[#10251b] p-5 shadow-[0_5px_0_#06100b]">
        <div className="flex items-center gap-2 text-emerald-300"><Sparkles size={18}/><span className="text-xs font-bold uppercase tracking-[.2em]">Personal Learning Path</span></div>
        <h1 className="mt-3 text-xl font-black uppercase text-amber-300">Choose your difficult topics</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-emerald-100/80">Tell SmartLearn which topics feel easy or difficult. Your choices will help guide the unified quest experience. This is optional, and you can change your answers anytime.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PILOT_SUBJECTS.map((subject) => (
          <button key={subject.code} onClick={() => { setSelectedSubject(subject.code); setMessage(''); setSaved(false); }} className={`border-2 px-4 py-3 text-left text-xs font-bold ${selectedSubject === subject.code ? 'border-amber-400 bg-amber-950 text-amber-200' : 'border-emerald-800 bg-[#10251b] text-emerald-100 hover:border-emerald-500'}`}>
            {subject.name}
          </button>
        ))}
      </div>

      {loading ? <div className="border border-emerald-800 bg-[#10251b] p-6 text-sm">Loading your topic selections...</div> : (
        <div className="space-y-3">
          {topics.map((topic) => (
            <section key={topic.id} className="border border-emerald-800 bg-[#0d2018] p-4">
              <div className="mb-3 flex items-start gap-3"><BookOpen className="mt-1 shrink-0 text-amber-300" size={18}/><div><h2 className="font-bold text-emerald-50">{topic.name}</h2><p className="mt-1 text-xs leading-5 text-emerald-100/65">{topic.description}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-amber-300/80">Realm: {topic.realm_title}</p></div></div>
              <div className="grid gap-2 sm:grid-cols-3">
                {choices.map((choice) => <button key={choice.value} onClick={() => { setRatings((prev) => ({ ...prev, [topic.id]: choice.value })); setSaved(false); }} className={`border px-3 py-2 text-left ${ratings[topic.id] === choice.value ? 'border-amber-400 bg-amber-950/70' : 'border-emerald-900 bg-[#10251b] hover:border-emerald-600'}`}><span className="block text-xs font-bold">{choice.label} {ratings[topic.id] === choice.value && <CheckCircle2 className="inline" size={13}/>}</span><span className="mt-1 block text-[10px] text-emerald-100/60">{choice.detail}</span></button>)}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] text-emerald-100/65">
                  {ratings[topic.id] && hasMatchingRealm(topic.id, ratings[topic.id])
                    ? choices.find((c) => c.value === ratings[topic.id])?.tierSummary
                    : ratings[topic.id]
                      ? 'No matching realm is configured for this difficulty'
                      : 'Choose a difficulty to see how it connects to your Adventure Mode level'}
                </span>

              </div>
            </section>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3"><button disabled={loading || saving || !profile?.id || topics.every((topic) => !ratings[topic.id])} onClick={save} className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-500 px-5 py-3 text-xs font-black uppercase text-amber-950 disabled:opacity-50"><Save size={15}/>{saving ? 'Saving...' : 'Done — Save & Continue'}</button><span className="text-xs text-emerald-100/60">{topics.filter((topic) => ratings[topic.id]).length} of {topics.length} topics rated</span></div>
      {saved && (
        <section className="space-y-4 border-2 border-emerald-500 bg-[#0d2018] p-5 shadow-[0_5px_0_#06100b]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-300" size={24} />
            <div>
              <h2 className="text-sm font-black uppercase tracking-wide text-emerald-300">Learning Path Saved!</h2>
              <p className="mt-1 text-xs leading-5 text-emerald-100/75">
                Your {PILOT_SUBJECTS.find((subject) => subject.code === selectedSubject)?.name || selectedSubject} topic preferences and difficulty levels have been saved.
                Open Adventure Mode to explore the playable realms for this subject.
              </p>
            </div>
          </div>
          <Link
            href={`/student/realm?subject=${selectedSubject}`}
            className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-500 px-4 py-3 text-xs font-black uppercase text-amber-950 hover:bg-amber-400"
          >
            <Sparkles size={15} /> Continue to Adventure Mode
          </Link>
          <div className="border-t border-emerald-800 pt-4 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wide text-amber-300">Matching Adventures Available</h3>
          <p className="text-xs text-emerald-100/70">Based on the topics you rated, these are the currently available matching RPG realms. You choose which one to play.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {topics.filter((topic) => ratings[topic.id] && hasMatchingRealm(topic.id, ratings[topic.id])).map((topic) => (
              <div key={topic.id} className="border border-emerald-700 bg-[#10251b] p-4">
                <p className="text-xs font-bold text-emerald-50">{topic.name}</p>
                <p className="mt-1 text-[10px] text-amber-200">Difficulty: {choices.find((choice) => choice.value === ratings[topic.id])?.label}</p>
                <Link href={`/student/realm?subject=${selectedSubject}`} className="mt-3 inline-flex items-center gap-2 border border-amber-500 bg-amber-500 px-3 py-2 text-[10px] font-black uppercase text-amber-950">Enter matching realm <Sparkles size={13}/></Link>
              </div>
            ))}
          </div>
          {topics.some((topic) => ratings[topic.id] && !hasMatchingRealm(topic.id, ratings[topic.id])) && (
            <p className="text-xs text-amber-200/80">A selected topic has no matching realm configuration for its chosen difficulty. Its preference is saved, but no unrelated realm will be recommended.</p>
          )}
          {!topics.some((topic) => ratings[topic.id] && hasMatchingRealm(topic.id, ratings[topic.id])) && (
            <p className="text-xs text-amber-200/80">No rated topic in this subject has a matching difficulty-specific realm yet. Your preferences are saved; Adventure Mode will show the current realm availability.</p>
          )}
          </div>
        </section>
      )}
      {message && <p role="status" className="border border-emerald-800 bg-[#10251b] p-3 text-xs text-emerald-100">{message}</p>}
    </div>
  );
}
