'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { fetchQuestsForSubject, fetchQuestGradingReference, updateAcademicQuest } from '@/lib/data-service';
import type { Quest } from '@/types';

export default function EditAcademicQuestPage() {
  const params = useParams();
  const router = useRouter();
  const subjectCode = String(params?.id || 'CP1').toUpperCase();
  const questId = String(params?.questId || '');
  const [quest, setQuest] = useState<Quest | null>(null);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [maxScore, setMaxScore] = useState(100);
  const [expectedOutput, setExpectedOutput] = useState('');
  const [starterCode, setStarterCode] = useState('');
  const [language, setLanguage] = useState(subjectCode === 'DBM' ? 'sql' : 'cpp');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const quests = await fetchQuestsForSubject(subjectCode);
        const found = quests.find((item) => item.id === questId);
        if (!found) throw new Error('Quest not found in this subject, or you do not have permission to access it.');
        const reference = await fetchQuestGradingReference(questId);
        if (!active) return;
        setQuest(found);
        setTitle(found.title || '');
        setInstructions(found.description || '');
        setMaxScore(found.max_score || 100);
        setExpectedOutput(reference);
        const verification = (found.interactive_data as any)?.code_verification || {};
        setStarterCode(verification.starter_code || '');
        setLanguage(verification.language || (subjectCode === 'DBM' ? 'sql' : 'cpp'));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load activity.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [questId, subjectCode]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !instructions.trim()) return setError('Complete the title and instructions.');
    if (!Number.isFinite(maxScore) || maxScore < 1 || maxScore > 1000) return setError('Maximum points must be between 1 and 1000.');
    setSaving(true); setError('');
    try {
      await updateAcademicQuest(questId, { title, description: instructions, max_score: maxScore, starter_code: starterCode, language, expected_output: expectedOutput });
      setSaved(true);
      window.setTimeout(() => router.push(`/professor/subjects/${subjectCode.toLowerCase()}`), 800);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save changes.');
    } finally { setSaving(false); }
  };

  const fieldClass = 'w-full px-3 py-3 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400';
  return <div className="flex flex-col gap-6 max-w-3xl mx-auto">
    <Link href={`/professor/subjects/${subjectCode.toLowerCase()}`} className="inline-flex items-center gap-1.5 text-xs text-emerald-400"><ArrowLeft className="w-4 h-4"/> Back to {subjectCode} Hub</Link>
    <Card glow className="p-6">
      <CardHeader className="border-b-0 pb-0">
        <div className="flex items-center gap-2 mb-1"><Badge variant="emerald">{subjectCode}</Badge><Badge variant="gold">Published Activity</Badge></div>
        <CardTitle className="text-2xl font-bold">Edit Activity</CardTitle>
        <CardDescription>Changes apply to the published activity. Existing student submissions are preserved.</CardDescription>
      </CardHeader>
      {loading ? <p className="mt-6 text-sm text-emerald-300">Loading activity...</p> : saved ? <div className="p-8 mt-6 text-center"><CheckCircle className="w-12 h-12 mx-auto text-lime-300"/><h3 className="mt-3 text-xl font-bold text-white">Changes Saved</h3></div> : quest && <form onSubmit={handleSave} className="mt-6 flex flex-col gap-5">
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-emerald-200">Activity Title<input className={fieldClass} value={title} onChange={e=>setTitle(e.target.value)} required/></label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-emerald-200">Maximum Points<input className={fieldClass} type="number" min={1} max={1000} value={maxScore} onChange={e=>setMaxScore(Number(e.target.value))} required/></label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-emerald-200">What Students Need to Do<textarea className={fieldClass} rows={6} value={instructions} onChange={e=>setInstructions(e.target.value)} required/></label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-emerald-200">Expected Output (Professor Only)<textarea className={`${fieldClass} font-mono`} rows={5} value={expectedOutput} onChange={e=>setExpectedOutput(e.target.value)}/></label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-emerald-200">Code Workspace Starter<textarea className={`${fieldClass} font-mono text-xs`} rows={9} value={starterCode} onChange={e=>setStarterCode(e.target.value)} spellCheck={false}/></label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-emerald-900/60 pt-4"><Link href={`/professor/subjects/${subjectCode.toLowerCase()}`}><Button type="button" variant="ghost" size="sm">Cancel</Button></Link><Button type="submit" variant="fairy" isLoading={saving}><Save className="w-4 h-4"/> Save Changes</Button></div>
      </form>}
      {!loading && !quest && error && <p role="alert" className="mt-5 text-sm text-rose-300">{error}</p>}
    </Card>
  </div>;
}
