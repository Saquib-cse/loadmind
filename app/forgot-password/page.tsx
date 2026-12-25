'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Activity, CheckCircle2 } from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/lib/validators';
import { forgotPasswordRequest } from '@/services/api/auth';
import { normalizeApiError } from '@/services/api/client';

export default function ForgotPasswordPage() {
  const { dataMode, pushToast } = useLoadMind();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    if (dataMode === 'live') {
      try {
        await forgotPasswordRequest(values.email);
        setSubmitted(true);
      } catch (err) {
        pushToast({
          title: 'Reset request failed',
          description: normalizeApiError(err).message,
          variant: 'error',
        });
      }
      return;
    }
    setSubmitted(true);
    pushToast({ title: 'Password reset preview sent (Demo Mode)', variant: 'info' });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-border-subtle bg-surface p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-accent to-accent-violet flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-[0.06em] text-sm text-text-primary">LOADMIND</span>
        </div>

        {submitted ? (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <div>
              <h1 className="text-lg font-semibold text-text-primary">Check your email</h1>
              <p className="text-xs text-text-secondary mt-1">
                If an account exists for that email address, reset instructions have been sent.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center w-full h-9 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover"
            >
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-xl font-semibold text-text-primary">Reset password</h1>
              <p className="text-xs text-text-secondary mt-1">
                Enter your work email and we will send password reset instructions.
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="fp-email" className="block text-xs font-medium text-text-secondary mb-1">
                  Work Email
                </label>
                <input
                  id="fp-email"
                  type="email"
                  className="w-full h-9 rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
                  {...register('email')}
                />
                {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email.message}</p>}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-9 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
              >
                Send Reset Link
              </button>
            </form>

            <p className="text-xs text-text-secondary text-center">
              <Link href="/login" className="text-accent hover:underline font-medium">
                Back to sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
