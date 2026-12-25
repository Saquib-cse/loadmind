'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Activity } from 'lucide-react';
import { useLoadMind } from '@/context/LoadMindContext';
import { registerSchema, type RegisterFormValues } from '@/lib/validators';
import { registerRequest } from '@/services/api/auth';
import { normalizeApiError } from '@/services/api/client';

export default function RegisterPage() {
  const router = useRouter();
  const { dataMode, loginDemo, setLiveSession, pushToast } = useLoadMind();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    if (dataMode === 'live') {
      try {
        const session = await registerRequest({
          name: values.name,
          email: values.email,
          password: values.password,
          organization: values.organization,
        });
        setLiveSession(session);
        pushToast({ title: 'Account created', variant: 'success' });
        router.push('/');
      } catch (err) {
        pushToast({
          title: 'Registration failed',
          description: normalizeApiError(err).message,
          variant: 'error',
        });
      }
      return;
    }

    loginDemo({
      name: values.name,
      email: values.email,
      organization: values.organization,
    });
    pushToast({ title: 'Workspace initialized (Demo Mode)', variant: 'success' });
    router.push('/');
  };

  const inputClass =
    'w-full h-9 rounded-md border border-border-subtle bg-surface-elevated px-3 text-xs text-text-primary focus:border-accent focus:outline-none';

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-border-subtle bg-surface p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-accent to-accent-violet flex items-center justify-center">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-[0.06em] text-sm text-text-primary">LOADMIND</span>
        </div>

        <div>
          <h1 className="text-xl font-semibold text-text-primary">Create account</h1>
          <p className="text-xs text-text-secondary mt-1">
            Monitor API latency, anomalies, and incidents across your engineering team.
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-text-secondary mb-1">Full Name</label>
            <input id="reg-name" type="text" className={inputClass} {...register('name')} />
            {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-org" className="block text-xs font-medium text-text-secondary mb-1">Organization</label>
            <input id="reg-org" type="text" className={inputClass} {...register('organization')} />
            {errors.organization && <p className="text-[11px] text-red-500 mt-1">{errors.organization.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-text-secondary mb-1">Work Email</label>
            <input id="reg-email" type="email" className={inputClass} {...register('email')} />
            {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-pw" className="block text-xs font-medium text-text-secondary mb-1">Password</label>
            <input id="reg-pw" type="password" className={inputClass} {...register('password')} />
            {errors.password && <p className="text-[11px] text-red-500 mt-1">{errors.password.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-pw2" className="block text-xs font-medium text-text-secondary mb-1">Confirm Password</label>
            <input id="reg-pw2" type="password" className={inputClass} {...register('confirmPassword')} />
            {errors.confirmPassword && <p className="text-[11px] text-red-500 mt-1">{errors.confirmPassword.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-9 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors disabled:opacity-60 mt-1"
          >
            Create Account
          </button>
        </form>

        <p className="text-xs text-text-secondary text-center">
          Already have an account?{' '}
          <Link href="/login" className="text-accent hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
