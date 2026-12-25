'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Activity } from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import { loginSchema, type LoginFormValues } from '@/lib/validators';
import { loginRequest } from '@/services/api/auth';
import { normalizeApiError } from '@/services/api/client';

export default function LoginPage() {
  const router = useRouter();
  const { dataMode, loginDemo, setLiveSession, pushToast } = useLoadMind();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'alex.rivera@loadmind.dev', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (dataMode === 'live') {
      try {
        const session = await loginRequest(values);
        setLiveSession(session);
        pushToast({ title: 'Signed in successfully', variant: 'success' });
        router.push('/');
      } catch (err) {
        pushToast({
          title: 'Sign in failed',
          description: normalizeApiError(err).message,
          variant: 'error',
        });
      }
      return;
    }

    loginDemo({ email: values.email });
    pushToast({
      title: 'Signed in (Demo Mode)',
      description: 'Authenticated with local demo session.',
      variant: 'success',
    });
    router.push('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-border-subtle bg-surface p-6 space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-accent to-accent-violet flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-[0.06em] text-sm text-text-primary">LOADMIND</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold text-text-primary">Sign in</h1>
          <p className="text-xs text-text-secondary mt-1">
            {dataMode === 'demo'
              ? 'Demo Mode uses a local preview session without storing credentials.'
              : 'Authenticate against your configured FastAPI backend.'}
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-text-secondary mb-1">
              Work Email
            </label>
            <input
              id="login-email"
              type="email"
              className="w-full h-9 rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
              {...register('email')}
            />
            {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="text-xs font-medium text-text-secondary">
                Password
              </label>
              <Link href="/forgot-password" className="text-[11px] text-accent hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              placeholder="••••••••"
              className="w-full h-9 rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
              {...register('password')}
            />
            {errors.password && <p className="text-[11px] text-red-500 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-9 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors disabled:opacity-60"
          >
            Sign in
          </button>
        </form>

        <p className="text-xs text-text-secondary text-center">
          New to LoadMind?{' '}
          <Link href="/register" className="text-accent hover:underline font-medium">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
