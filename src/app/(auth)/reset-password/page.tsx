"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const checkSession = async () => {
      // Supabase JS handles the recovery URL (PKCE code or token hash) and
      // persists the resulting session in the browser client.
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      setHasRecoverySession(Boolean(data.session) && !error);
      setCheckingSession(false);
      if (error) setErrorMsg("This recovery link could not be verified. Please request a new password reset email.");
    };

    void checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasRecoverySession(true);
        setCheckingSession(false);
        setErrorMsg(null);
      }
      if (event === "SIGNED_OUT") {
        setHasRecoverySession(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const passwordsMatch = password === confirmPassword;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("Your password must be at least 6 characters long.");
      return;
    }
    if (!passwordsMatch) {
      setErrorMsg("Passwords do not match. Please enter the same password in both fields.");
      return;
    }
    if (!hasRecoverySession) {
      setErrorMsg("Your recovery session is missing or expired. Please request a new reset link.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setSuccess(true);
        setPassword("");
        setConfirmPassword("");
        // End the recovery session so the user can sign in with the new password.
        await supabase.auth.signOut();
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Unable to update your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pixel-portal pixel-auth-screen min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 bg-gradient-to-tr from-amber-700 via-amber-400 to-yellow-300 p-[2px] shadow-gold-glow">
            <div className="w-full h-full bg-[#1a0f08] flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-emerald-400" />
            </div>
          </div>
          <h1 className="pixel-heading text-base sm:text-lg font-extrabold tracking-tight text-amber-50">
            Reset Your <span className="text-yellow-300">Password</span>
          </h1>
          <p className="text-xs text-amber-300/70">Choose a new password for your SmartLearn account.</p>
        </div>

        <Card glow className="p-6">
          {checkingSession ? (
            <div className="py-6 text-center text-xs text-emerald-300">Verifying your recovery link…</div>
          ) : success ? (
            <div className="flex flex-col gap-4">
              <div role="status" className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs leading-relaxed">
                Your password has been updated successfully. You can now sign in using your new password.
              </div>
              <Button type="button" onClick={() => { window.location.href = "/login"; }} className="w-full">
                Go to Login
              </Button>
            </div>
          ) : !hasRecoverySession ? (
            <div className="flex flex-col gap-4">
              <div role="alert" className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs leading-relaxed">
                {errorMsg || "This password reset link is invalid, expired, or already used. Please request a new one."}
              </div>
              <Link href="/forgot-password" className="text-center text-xs text-emerald-300 hover:text-lime-300">
                Request a new recovery link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {errorMsg && (
                <div role="alert" className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs leading-relaxed">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col gap-1.5 text-left">
                <label htmlFor="new-password" className="text-xs font-semibold text-emerald-200">New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Minimum 6 characters"
                    minLength={6}
                    autoComplete="new-password"
                    required
                    className="w-full pl-9 pr-10 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                  />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/70 hover:text-emerald-300">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-left">
                <label htmlFor="confirm-new-password" className="text-xs font-semibold text-emerald-200">Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                  <input
                    id="confirm-new-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    required
                    className="w-full pl-9 pr-10 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                  />
                  <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500/70 hover:text-emerald-300">
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && (
                  <p className={`text-[10px] ${passwordsMatch ? "text-emerald-400" : "text-rose-400"}`} aria-live="polite">
                    {passwordsMatch ? "Passwords match." : "Passwords do not match."}
                  </p>
                )}
              </div>

              <Button type="submit" isLoading={saving} className="w-full">
                Update Password
              </Button>
            </form>
          )}

          {!success && (
            <div className="mt-6 pt-4 border-t border-emerald-900/60 text-center text-xs">
              <Link href="/login" className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-lime-300">
                <ArrowLeft className="w-3 h-3" /> Back to Login
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
