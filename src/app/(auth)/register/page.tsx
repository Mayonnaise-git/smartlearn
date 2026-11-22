'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles, Lock, Mail, User, ArrowRight,
  GraduationCap, UserCheck, ArrowLeft, Eye, EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CharacterCustomizer } from '@/components/character/CharacterCustomizer';
import { CharacterConfig, DEFAULT_CHARACTER } from '@/components/character/PixelCharacter';
import { createClient } from '@/lib/supabase/client';

type Step = 'account' | 'character';

export default function RegisterPage() {
  const [step, setStep] = useState<Step>('account');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'student' | 'professor'>('student');
  const [character, setCharacter] = useState<CharacterConfig>(DEFAULT_CHARACTER);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Validate step 1 fields
  const passwordsMatch = password === confirmPassword;
  const canProceed = Boolean(email.trim() && password.length >= 6 && confirmPassword && passwordsMatch && displayName.trim());

  const handleAccountNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceed) {
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match. Please make sure both passwords are identical.');
      } else if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
      }
      return;
    }
    setErrorMsg(null);
    // Students get a character step; staff goes straight to register
    if (role === 'student') {
      setStep('character');
    } else {
      void handleRegister(null);
    }
  };

  const handleCharacterConfirm = (config: CharacterConfig) => {
    setCharacter(config);
    void handleRegister(config);
  };

  const handleRegister = async (charConfig: CharacterConfig | null) => {
    setLoading(true);
    setErrorMsg(null);

    const cleanEmail = email.trim();
    const cleanName = displayName.trim();
    // Strict security: public self-registration is never allowed to assign the Admin role
    const publicRole: 'student' | 'professor' = role === 'professor' ? 'professor' : 'student';

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: password,
        options: {
          data: {
            display_name: cleanName,
            role: publicRole,
            character_config: charConfig ? JSON.stringify(charConfig) : null,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        // The database auth trigger creates the profile and assigns the allowed
        // public role. Do not upsert role/email/display_name from the browser.
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (!signInErr) {
          // Save only the student's cosmetic avatar after authentication.
          // Role assignment remains exclusively controlled by the database/API.
          if (charConfig) {
            const { error: avatarError } = await supabase
              .from('profiles')
              .update({ avatar_url: `character:${JSON.stringify(charConfig)}` })
              .eq('id', data.user.id);

            if (avatarError) {
              console.warn('Character avatar could not be saved:', avatarError.message);
            }
          }

          window.location.href = `/${publicRole}`;
        } else {
          window.location.href = '/login';
        }
      } else {
        setErrorMsg('Account creation did not return a user. Please try again.');
        setLoading(false);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please check your connection.';
      setErrorMsg(message);
      setLoading(false);
    }
  };

  // ── STEP 2: Character Customizer (students only) ───────────────────────────
  if (step === 'character') {
    return (
      <div className="pixel-portal pixel-auth-screen min-h-screen flex items-center justify-center p-4 sm:p-6">
        {/* Pixel scanline overlay */}
        <div
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.04) 3px, rgba(0,0,0,0.04) 4px)',
          }}
        />
        <div className="w-full max-w-2xl flex flex-col gap-4 relative z-10">
          {/* Header */}
          <div className="flex flex-col items-center gap-2 text-center">
            <div
              className="text-lime-300 text-[10px] tracking-widest"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Step 2 / 2
            </div>
            <div
              className="w-full h-1.5 rounded-none overflow-hidden"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(74,222,128,0.3)' }}
            >
              <div className="h-full w-full bg-gradient-to-r from-emerald-400 to-lime-300" />
            </div>
          </div>

          {/* Card */}
          <Card glow className="p-5">
            <CharacterCustomizer
              onConfirm={handleCharacterConfirm}
              initial={character}
            />
            {errorMsg && (
              <div className="mt-3 p-3 bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}
            {loading && (
              <div className="mt-3 text-center text-xs text-emerald-400/70 flex items-center justify-center gap-2">
                <span className="animate-spin inline-block w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full" />
                Creating your account…
              </div>
            )}
            <button
              type="button"
              onClick={() => setStep('account')}
              className="mt-4 flex items-center gap-1.5 text-xs text-emerald-400/60 hover:text-emerald-300 transition-colors mx-auto"
            >
              <ArrowLeft className="w-3 h-3" />
              Back to account info
            </button>
          </Card>
        </div>
      </div>
    );
  }

  // ── STEP 1: Account Info ───────────────────────────────────────────────────
  return (
    <div className="pixel-portal pixel-auth-screen min-h-screen flex items-center justify-center p-4 sm:p-6">
      {/* Pixel scanline overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.04) 3px, rgba(0,0,0,0.04) 4px)',
        }}
      />

      <div className="w-full max-w-md flex flex-col gap-6 relative z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 p-[2px] shadow-fairy-glow" style={{ boxShadow: 'inset 0 0 0 2px rgba(74,222,128,0.6), 0 0 20px rgba(74,222,128,0.25)' }}>
            <div className="w-full h-full bg-[#081a13] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-emerald-400 animate-pulse" />
            </div>
          </div>
          <h1
            className="text-base text-white leading-relaxed"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Join{' '}
            <span
              className="text-lime-300"
              style={{ textShadow: '0 0 12px rgba(163,230,53,0.5)' }}
            >
              SmartLearn
            </span>
          </h1>
          <p className="text-xs text-emerald-400/70">
            Create your CITCS Profile · PLMun
          </p>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center gap-1.5">
              <span
                className="w-5 h-5 flex items-center justify-center text-[8px] text-[#06110c] bg-lime-300 font-bold"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                1
              </span>
              <span
                className="text-[8px] text-lime-300"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Account
              </span>
            </div>
            <div className="w-6 h-0.5 bg-emerald-900" />
            <div className="flex items-center gap-1.5 opacity-40">
              <span
                className="w-5 h-5 flex items-center justify-center text-[8px] text-emerald-400 border border-emerald-700 font-bold"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                2
              </span>
              <span
                className="text-[8px] text-emerald-400"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Character
              </span>
            </div>
          </div>
        </div>

        {/* Register Card */}
        <Card glow className="p-6">
          <form onSubmit={handleAccountNext} className="flex flex-col gap-4">
            {errorMsg && (
              <div className="p-3 bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Display Name */}
            <div className="flex flex-col gap-1.5 text-left">
              <label
                className="text-[9px] font-semibold text-emerald-200 uppercase tracking-widest"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Rodante Marahay III"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  style={{ boxShadow: 'inset 0 0 0 2px rgba(46,117,89,0.5)' }}
                />
              </div>
            </div>

            {/* Email */}
            <div className="flex flex-col gap-1.5 text-left">
              <label
                className="text-[9px] font-semibold text-emerald-200 uppercase tracking-widest"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@plmun.edu.ph"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  style={{ boxShadow: 'inset 0 0 0 2px rgba(46,117,89,0.5)' }}
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5 text-left">
              <label
                className="text-[9px] font-semibold text-emerald-200 uppercase tracking-widest"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  minLength={6}
                  required
                  autoComplete="new-password"
                  className="w-full pl-9 pr-10 py-2 bg-[#051811] text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  style={{ boxShadow: 'inset 0 0 0 2px rgba(46,117,89,0.5)' }}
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

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5 text-left">
              <label
                className="text-[9px] font-semibold text-emerald-200 uppercase tracking-widest"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  autoComplete="new-password"
                  className="w-full pl-9 pr-10 py-2 bg-[#051811] text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  style={{
                    boxShadow: `inset 0 0 0 2px ${
                      confirmPassword && !passwordsMatch ? 'rgba(244,63,94,0.7)' : 'rgba(46,117,89,0.5)'
                    }`,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/70 hover:text-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && (
                <p className={`text-[10px] ${passwordsMatch ? 'text-emerald-400' : 'text-rose-400'}`} aria-live="polite">
                  {passwordsMatch ? 'Passwords match.' : 'Passwords do not match.'}
                </p>
              )}
            </div>

            {/* Role Selection */}
            <div className="flex flex-col gap-1.5 text-left">
              <label
                className="text-[9px] font-semibold text-emerald-200 uppercase tracking-widest"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-2.5 text-xs font-semibold flex flex-col items-center gap-1.5 transition-all ${role === 'student'
                    ? 'bg-emerald-900/60 text-white'
                    : 'bg-[#051811] text-emerald-400/70 hover:text-emerald-200'
                    }`}
                  style={{
                    boxShadow: role === 'student'
                      ? 'inset 0 0 0 2px #4ade80, 0 0 10px rgba(74,222,128,0.2)'
                      : 'inset 0 0 0 2px rgba(46,117,89,0.4)',
                    fontFamily: "'Press Start 2P', monospace",
                    fontSize: '7px',
                  }}
                >
                  <GraduationCap className="w-4 h-4 text-emerald-400" />
                  <span>Student</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('professor')}
                  className={`p-2.5 text-xs font-semibold flex flex-col items-center gap-1.5 transition-all ${role === 'professor'
                    ? 'bg-sky-900/60 text-white'
                    : 'bg-[#051811] text-emerald-400/70 hover:text-emerald-200'
                    }`}
                  style={{
                    boxShadow: role === 'professor'
                      ? 'inset 0 0 0 2px #38bdf8, 0 0 10px rgba(56,189,248,0.2)'
                      : 'inset 0 0 0 2px rgba(46,117,89,0.4)',
                    fontFamily: "'Press Start 2P', monospace",
                    fontSize: '7px',
                  }}
                >
                  <UserCheck className="w-4 h-4 text-sky-400" />
                  <span>Prof</span>
                </button>
              </div>

              {role === 'student' && (
                <p className="text-[9px] text-emerald-400/50 text-center mt-1">
                  ▶ You&apos;ll customize your character next!
                </p>
              )}
            </div>

            <Button
              type="submit"
              isLoading={loading}
              className="w-full mt-2"
              disabled={!canProceed}
            >
              {role === 'student' ? (
                <>Next: Pick Character <ArrowRight className="w-4 h-4" /></>
              ) : (
                <>Create Account <ArrowRight className="w-4 h-4" /></>
              )}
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
