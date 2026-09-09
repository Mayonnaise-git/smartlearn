'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, Shield, Compass, Zap, Trophy, Users, BarChart3, ArrowRight, BookOpen, LogOut, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { PILOT_SUBJECTS } from '@/lib/constants';
import { useProfile } from '@/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';

export default function LandingPage() {
  const { profile, loading } = useProfile();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-emerald-950/80 bg-[#07130e]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-400 to-lime-300 p-[1.5px] shadow-fairy-glow transition-transform group-hover:scale-105">
              <div className="w-full h-full bg-[#081a13] rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-emerald-300 via-lime-200 to-teal-200 bg-clip-text text-transparent">
                SmartLearn
              </span>
              <span className="text-[10px] text-emerald-500/70 font-medium">PLMun CITCS LMS</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {profile ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-emerald-300 hidden sm:inline">
                  Signed in as <strong className="text-white font-bold">{profile.display_name || profile.email}</strong>
                </span>
                <Link href={`/${profile.role}`}>
                  <Button variant="primary" size="sm">
                    Open {profile.role === 'admin' ? 'Admin Hub' : profile.role === 'professor' ? 'Professor Hub' : 'Quest Portal'} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
                <button
                  onClick={handleSignOut}
                  title="Sign Out"
                  className="p-2 rounded-xl bg-emerald-950/50 border border-emerald-900/60 text-emerald-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link href="/login">
                  <Button variant="secondary" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary" size="sm">
                    Create Account <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 flex flex-col items-center justify-center text-center">
        {/* Fairy Badge Header */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full fairy-badge text-xs font-semibold mb-6 animate-pulse-slow">
          <Sparkles className="w-3.5 h-3.5 text-lime-300" />
          <span>PLMun CITCS Capstone — Gamified Learning Management System</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl leading-tight">
          Transform CITCS Education with{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-teal-300 bg-clip-text text-transparent">
            Quests, Guilds & Realtime Rewards
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-emerald-300/80 max-w-2xl font-normal leading-relaxed">
          SmartLearn replaces traditional classroom disengagement with RPG-inspired progress maps, rule-based XP rewards,
          live leaderboards, and automated at-risk intervention for BSIT programs.
        </p>

        {/* Action Gateways */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {profile ? (
            <Link href={`/${profile.role}`}>
              <Button size="lg" variant="fairy" className="shadow-fairy-glow">
                Enter Your {profile.role === 'admin' ? 'Admin Hub' : profile.role === 'professor' ? 'Professor Command Center' : 'Student Portal'} <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/register">
                <Button size="lg" variant="fairy" className="shadow-fairy-glow">
                  Get Started <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="secondary">
                  Sign In to Your Account
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* 3 Pilot Subjects Section */}
        <div className="w-full mt-20 text-left">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-emerald-100">Pilot CITCS Subjects</h2>
              <p className="text-xs text-emerald-400/70">Initial scope for ~50 students and ~5 faculty</p>
            </div>
            <Badge variant="emerald">ISO/IEC 25010 Evaluated</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PILOT_SUBJECTS.map((sub) => (
              <Card key={sub.code} hoverEffect className="group">
                <CardHeader>
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-lime-300 border border-emerald-500/30">
                      {sub.code}
                    </span>
                    <Badge variant="neutral">Active Quests</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardTitle className="group-hover:text-lime-300 transition-colors">
                    {sub.name}
                  </CardTitle>
                  <CardDescription className="mt-2 line-clamp-2">
                    {sub.description}
                  </CardDescription>
                  <div className="mt-4 pt-4 border-t border-emerald-900/40 flex items-center justify-between">
                    <Link
                      href={profile ? `/${profile.role}` : '/login'}
                      className="text-xs font-semibold text-emerald-400 hover:text-lime-300 inline-flex items-center gap-1 transition-colors"
                    >
                      Explore Subject <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Capstone Feature Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 w-full mt-12 text-left">
          <Card className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-1">
              <Zap className="w-5 h-5 text-yellow-400" />
            </div>
            <h3 className="text-sm font-bold text-emerald-100">Reward Engine</h3>
            <p className="text-xs text-emerald-400/70">
              Rule-based XP awards, leveling from Freshman Coder to CITCS Legend, and continuous daily streaks.
            </p>
          </Card>

          <Card className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-1">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="text-sm font-bold text-emerald-100">Quest Progress Map</h3>
            <p className="text-xs text-emerald-400/70">
              Visual node-based progression honoring prerequisite trees for non-linear, autonomous learning.
            </p>
          </Card>

          <Card className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-1">
              <Trophy className="w-5 h-5 text-amber-400" />
            </div>
            <h3 className="text-sm font-bold text-emerald-100">Realtime Leaderboards</h3>
            <p className="text-xs text-emerald-400/70">
              Supabase Realtime powered live rankings with subject-scoped channels respecting the 50-connection budget.
            </p>
          </Card>

          <Card className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-1">
              <BarChart3 className="w-5 h-5 text-sky-400" />
            </div>
            <h3 className="text-sm font-bold text-emerald-100">At-Risk Interventions</h3>
            <p className="text-xs text-emerald-400/70">
              Behavioral analytics and engagement heatmaps with early intervention alerts before students fail.
            </p>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-950/80 bg-[#05110c] py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-emerald-500/60">
          <p>© 2026 Pamantasan ng Lungsod ng Muntinlupa — College of Information Technology and Computer Studies (CITCS).</p>
          <p className="mt-1">SmartLearn Master Capstone Project</p>
        </div>
      </footer>
    </div>
  );
}
