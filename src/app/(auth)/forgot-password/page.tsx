"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setMessage("If an account exists for this email, a password recovery link has been sent. Please check your inbox and spam folder.");
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Unable to send the recovery email. Please try again.");
    } finally {
      setLoading(false);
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
            Recover Your <span className="text-yellow-300">Account</span>
          </h1>
          <p className="text-xs text-amber-300/70">We will send a password reset link to your email.</p>
        </div>

        <Card glow className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs leading-relaxed">
                {errorMsg}
              </div>
            )}
            {message && (
              <div role="status" className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs leading-relaxed">
                {message}
              </div>
            )}

            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-xs font-semibold text-emerald-200" htmlFor="recovery-email">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-500/60 absolute left-3 top-3" />
                <input
                  id="recovery-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@plmun.edu.ph"
                  autoComplete="email"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-sm text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            <Button type="submit" isLoading={loading} className="w-full">
              Send Recovery Link
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-emerald-900/60 text-center text-xs">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold hover:text-lime-300">
              <ArrowLeft className="w-3 h-3" /> Back to Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
