import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { StudentLearningNeedsReport } from '@/lib/ai/mastery-engine';
import { getTierLabel } from '@/lib/ai/mastery-engine';

interface AdvisorActionItem {
  topicId: string;
  subjectCode: string;
  title: string;
  cloCode: string;
  competencies: string[];
  recommendedLevel: string;
  action: string;
  ruleBasis: string;
}

interface LearningNeedsAdvisorResponse {
  mode: 'hybrid-llm' | 'deterministic-engine';
  provider: string;
  headline: string;
  diagnosis: string;
  studyPlan: AdvisorActionItem[];
  masteryRuleNote: string;
}

function buildDeterministicResponse(report: StudentLearningNeedsReport): LearningNeedsAdvisorResponse {
  const needs =
    report.priorityLearningNeeds.length > 0
      ? report.priorityLearningNeeds.slice(0, 3)
      : report.topicEvaluations.slice(0, 3);

  const weakestCompetencies = [...report.competencySummaries]
    .sort((a, b) => a.masteryScore - b.masteryScore)
    .slice(0, 2);

  const compText = weakestCompetencies
    .map((c) => `${c.competency.code} (${c.competency.title}: ${c.masteryScore}%)`)
    .join(' and ');

  const headline = `AI Learning Diagnosis · ${report.syllabusWindow.activeTerm.toUpperCase()} Week ${report.syllabusWindow.activeWeek}`;
  const diagnosis =
    needs.length > 0
      ? `Based on PLMun CITCS Program Competencies and your current ${report.syllabusWindow.activeTerm} syllabus window (Week ${report.syllabusWindow.activeWeek}), your primary competency gaps are in ${compText}. Focusing on the ${needs.length} syllabus-aligned topic(s) below will close the highest-priority gaps for this period.`
      : `You are on track across all current-period syllabus competencies (${report.overallMasteryScore}% overall mastery). Continue reinforcing Advanced tiers to achieve full mastery.`;

  const studyPlan: AdvisorActionItem[] = needs.map((item) => ({
    topicId: item.topicId,
    subjectCode: item.subjectCode,
    title: item.topicName,
    cloCode: item.alignment.cloCode,
    competencies: item.competencies.map((c) => c.code),
    recommendedLevel: getTierLabel(item.recommendedTier),
    action: `Play "${item.realmTitle}" at ${getTierLabel(item.recommendedTier)} (${
      item.recommendedTier === 'easy' ? '5' : item.recommendedTier === 'intermediate' ? '8' : '10'
    } encounters) and complete any aligned ${item.subjectCode} academic activity for Weeks ${item.alignment.weekStart}–${item.alignment.weekEnd}.`,
    ruleBasis: item.ruleRationale,
  }));

  return {
    mode: 'deterministic-engine',
    provider: 'SmartLearn Adaptive Mastery & Competency Engine',
    headline,
    diagnosis,
    studyPlan,
    masteryRuleNote:
      'Level progression is strictly governed by mastery rules: Foundational (Easy) -> Intermediate (unlocked at >=60% / 1★) -> Advanced (unlocked at >=75% / 2★) -> Mastered (>=90% on Advanced or >=85% composite).',
  };
}

async function tryGeminiEnhancement(
  report: StudentLearningNeedsReport,
  fallback: LearningNeedsAdvisorResponse
): Promise<LearningNeedsAdvisorResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    'You are the SmartLearn Academic AI Advisor for PLMun CITCS (BSCS/BSIT).',
    'Given the deterministic competency & mastery report below, write a concise 2-3 sentence diagnosis explaining the student\'s most urgent syllabus-aligned learning needs for the current term/week, citing the exact Program Competency codes (PO1-PO5), CLOs, and mastery-rule level.',
    'Do NOT contradict the mastery rules or unlock levels. Keep it encouraging, concrete, and under 80 words.',
    `Active Syllabus Window: ${report.syllabusWindow.activeTerm.toUpperCase()} Week ${report.syllabusWindow.activeWeek}`,
    `Overall Mastery: ${report.overallMasteryScore}%`,
    `Competencies: ${report.competencySummaries.map((c) => `${c.competency.code}=${c.masteryScore}% (${c.status})`).join(', ')}`,
    `Top Needs: ${report.priorityLearningNeeds
      .slice(0, 3)
      .map(
        (n) =>
          `${n.subjectCode} ${n.topicName} (${n.alignment.cloCode}, W${n.alignment.weekStart}-W${n.alignment.weekEnd}, mastery=${n.masteryScore}%, level=${n.recommendedTier})`
      )
      .join(' | ')}`,
  ].join('\n');

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 220 },
        }),
      }
    );

    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;

    return {
      ...fallback,
      mode: 'hybrid-llm',
      provider: 'SmartLearn Mastery Engine + Gemini Advisor',
      diagnosis: text,
    };
  } catch {
    return null;
  }
}

async function tryOpenAIEnhancement(
  report: StudentLearningNeedsReport,
  fallback: LearningNeedsAdvisorResponse
): Promise<LearningNeedsAdvisorResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Summarize this PLMun CITCS student's top syllabus-aligned learning needs for ${report.syllabusWindow.activeTerm.toUpperCase()} Week ${report.syllabusWindow.activeWeek} in 2-3 encouraging sentences (<80 words). Cite exact PO codes, CLOs, and recommended mastery level.
Overall mastery: ${report.overallMasteryScore}%.
Top needs: ${report.priorityLearningNeeds
    .slice(0, 3)
    .map((n) => `${n.subjectCode} ${n.topicName} (${n.alignment.cloCode}, ${n.masteryScore}%, ${n.recommendedTier})`)
    .join('; ')}.`;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.3,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content: 'You are the SmartLearn Academic AI Advisor. Never contradict deterministic mastery gating rules.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim();
    if (!text) return null;

    return {
      ...fallback,
      mode: 'hybrid-llm',
      provider: 'SmartLearn Mastery Engine + OpenAI Advisor',
      diagnosis: text,
    };
  } catch {
    return null;
  }
}

async function tryOpenRouterEnhancement(
  report: StudentLearningNeedsReport,
  fallback: LearningNeedsAdvisorResponse
): Promise<LearningNeedsAdvisorResponse | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENROUTER_MODEL || 'openrouter/free';
  const prompt = `Summarize this PLMun CITCS student's top syllabus-aligned learning needs for ${report.syllabusWindow.activeTerm.toUpperCase()} Week ${report.syllabusWindow.activeWeek} in 2-3 encouraging sentences (<80 words). Cite exact PO codes, CLOs, and recommended mastery level.
Overall mastery: ${report.overallMasteryScore}%.
Top needs: ${report.priorityLearningNeeds
    .slice(0, 3)
    .map((n) => `${n.subjectCode} ${n.topicName} (${n.alignment.cloCode}, ${n.masteryScore}%, ${n.recommendedTier})`)
    .join('; ')}.`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://smartlearn-opal.vercel.app',
        'X-Title': 'SmartLearn LMS',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content: 'You are the SmartLearn Academic AI Advisor. Never contradict deterministic mastery gating rules.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim();
    if (!text) return null;

    return {
      ...fallback,
      mode: 'hybrid-llm',
      provider: 'SmartLearn Mastery Engine + OpenRouter AI',
      diagnosis: text,
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json();
    const report = body?.report as StudentLearningNeedsReport | undefined;

    if (!report || !Array.isArray(report.topicEvaluations) || !Array.isArray(report.competencySummaries)) {
      return NextResponse.json({ error: 'A valid learning needs report is required.' }, { status: 400 });
    }

    const deterministic = buildDeterministicResponse(report);
    const enhanced =
      (await tryOpenRouterEnhancement(report, deterministic)) ||
      (await tryGeminiEnhancement(report, deterministic)) ||
      (await tryOpenAIEnhancement(report, deterministic)) ||
      deterministic;

    return NextResponse.json(enhanced);
  } catch (error) {
    console.error('AI learning-needs advisor error:', error);
    return NextResponse.json(
      { error: 'Unable to generate AI learning needs analysis right now.' },
      { status: 500 }
    );
  }
}
