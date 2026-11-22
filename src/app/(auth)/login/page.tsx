'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setErrorMsg(
            'Your email is not confirmed. Please disable "Confirm email" in Supabase Dashboard → Authentication → Providers → Email, or check your inbox.'
          );
        } else if (error.message.toLowerCase().includes('invalid login credentials')) {
          setErrorMsg('Invalid email or password. Please check your credentials or create an account.');
        } else {
          setErrorMsg(error.message);
        }
        setLoading(false);
        return;
      }

      if (data?.user) {
        // Fetch role strictly from the trusted profiles table
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();

        // SECURE: Authorize strictly via trusted profiles.role. Never fall back to user_metadata.role.
        const role = (profile?.role === 'admin' || profile?.role === 'professor') ? profile.role : 'student';
        
        // Use hard redirect to ensure cookies and server sessions are freshly synchronized
        window.location.href = `/${role}`;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to sign in. Please check your network and try again.');
      setLoading(false);
    }
  };

  return (
    <div className="pixel-portal pixel-auth-screen min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 bg-gradient-to-tr from-amber-700 via-amber-400 to-yellow-300 p-[2px] shadow-gold-glow pixel-auth-emblem">
            <div className="w-full h-full bg-[#1a0f08] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-emerald-400 animate-pulse" />
            </div>
          </div>
          <h1 className="pixel-heading text-base sm:text-lg font-extrabold tracking-tight text-amber-50 leading-loose">
            Sign In to <span className="text-yellow-300">SmartLearn</span>
          </h1>
          <p className="text-xs text-amber-300/70">
            CITCS Gamified Learning Management System · PLMun
          </p>
        </div>

        {/* Login Card */}
        <Card glow className="p-6">
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs leading-relaxed">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@plmun.edu.ph"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full pl-9 pr-10 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/70 hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end -mt-2">
              <Link
                href="/forgot-password"
                className="text-[11px] text-emerald-300/80 hover:text-lime-300 transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            <Button type="submit" isLoading={loading} className="w-full mt-2">
              Sign In to Quest Board <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-emerald-900/60 text-center text-xs text-emerald-400/70">
            Need an account?{' '}
            <Link href="/register" className="text-emerald-300 font-semibold hover:text-lime-300">
              Create one here
            </Link>
          </div>
        </Card>

        <div className="text-center text-xs text-emerald-500/60">
          <Link href="/" className="hover:text-emerald-300 transition-colors">
            ← Return to Landing Page
          </Link>
        </div>
      </div>
    </div>
  );
}
