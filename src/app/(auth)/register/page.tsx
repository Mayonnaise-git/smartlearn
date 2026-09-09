'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Lock, Mail, User, ArrowRight, GraduationCap, UserCheck, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { createClient } from '@/lib/supabase/client';
import { UserRole } from '@/types';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const cleanEmail = email.trim();
    const cleanName = displayName.trim();

    try {
      const supabase = createClient();

      // Sign up with metadata
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: password,
        options: {
          data: {
            display_name: cleanName,
            role: role,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        // Guarantee profile row is created
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: cleanEmail,
            role: role,
            display_name: cleanName,
          });
        } catch (dbErr) {
          console.warn('Profile direct upsert note:', dbErr);
        }

        // Direct auto sign-in
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password,
        });

        if (!signInErr) {
          window.location.href = `/${role}`;
        } else {
          // If Supabase has email confirmation enabled
          window.location.href = '/login';
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Registration failed. Please check your connection.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 via-emerald-400 to-lime-300 p-[2px] shadow-fairy-glow">
            <div className="w-full h-full bg-[#081a13] rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-emerald-400 animate-pulse" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Join <span className="text-emerald-400">SmartLearn</span>
          </h1>
          <p className="text-xs text-emerald-400/70">
            Create your CITCS Profile · PLMun
          </p>
        </div>

        {/* Register Card */}
        <Card glow className="p-6">
          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Display Name */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Rodante Marahay III"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@plmun.edu.ph"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            {/* Role Selection */}
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Select Role</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                    role === 'student'
                      ? 'bg-emerald-900/60 border-emerald-400 text-white shadow-fairy-glow'
                      : 'bg-[#051811] border-emerald-950 text-emerald-400/70 hover:border-emerald-800'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-emerald-400" />
                  <span>Student</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('professor')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                    role === 'professor'
                      ? 'bg-sky-900/60 border-sky-400 text-white shadow-mana-glow'
                      : 'bg-[#051811] border-emerald-950 text-emerald-400/70 hover:border-emerald-800'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-sky-400" />
                  <span>Professor</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                    role === 'admin'
                      ? 'bg-purple-900/60 border-purple-400 text-white shadow-sm'
                      : 'bg-[#051811] border-emerald-950 text-emerald-400/70 hover:border-emerald-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  <span>Admin</span>
                </button>
              </div>
            </div>

            <Button type="submit" isLoading={loading} className="w-full mt-2">
              Create Account & Enter <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="mt-4 text-center text-xs text-emerald-400/70">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-300 font-semibold hover:text-lime-300">
              Sign In here
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
