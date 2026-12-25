'use client';

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { LoadMindProvider, useLoadMind } from '@/context/LoadMindContext';

function ToastViewport() {
  const { toasts, dismissToast } = useLoadMind();

  return (
    <div
      className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'error'
                ? AlertCircle
                : toast.variant === 'warning'
                  ? AlertTriangle
                  : Info;
          const colorClass =
            toast.variant === 'success'
              ? 'text-emerald-500'
              : toast.variant === 'error'
                ? 'text-red-500'
                : toast.variant === 'warning'
                  ? 'text-amber-500'
                  : 'text-accent';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg border border-border-strong bg-surface shadow-lg"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${colorClass}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text-primary leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={`Dismiss notification ${toast.title}`}
                className="text-text-muted hover:text-text-primary transition-colors p-0.5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            staleTime: 15_000,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <LoadMindProvider>
        {children}
        <ToastViewport />
      </LoadMindProvider>
    </QueryClientProvider>
  );
}
