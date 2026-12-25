'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/ConfirmDialog';
import { endpointSchema, type EndpointFormValues } from '@/lib/validators';
import type { Endpoint, HttpMethod } from '@/types/loadmind';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export function EndpointModal({
  open,
  onClose,
  onSubmitValues,
  initialEndpoint,
}: {
  open: boolean;
  onClose: () => void;
  onSubmitValues: (values: EndpointFormValues) => void;
  initialEndpoint?: Endpoint | null;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EndpointFormValues>({
    resolver: zodResolver(endpointSchema),
    defaultValues: {
      url: '',
      service: '',
      method: 'GET',
      timeoutMs: 3000,
      expectedStatus: 200,
      intervalSeconds: 30,
      description: '',
      monitoringEnabled: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset(
        initialEndpoint
          ? {
              url: initialEndpoint.url,
              service: initialEndpoint.service,
              method: initialEndpoint.method,
              timeoutMs: initialEndpoint.timeoutMs,
              expectedStatus: initialEndpoint.expectedStatus,
              intervalSeconds: initialEndpoint.intervalSeconds,
              description: initialEndpoint.description || '',
              monitoringEnabled: initialEndpoint.monitoringEnabled,
            }
          : {
              url: '',
              service: '',
              method: 'GET',
              timeoutMs: 3000,
              expectedStatus: 200,
              intervalSeconds: 30,
              description: '',
              monitoringEnabled: true,
            }
      );
    }
  }, [open, initialEndpoint, reset]);

  const inputClass =
    'w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialEndpoint ? 'Edit API Endpoint' : 'Register API Endpoint'}
      description="Configure health checks, latency thresholds, and expected status codes."
    >
      <form
        noValidate
        onSubmit={handleSubmit((values) => {
          onSubmitValues(values);
          onClose();
        })}
        className="space-y-4"
      >
        <div>
          <label htmlFor="ep-url" className="block text-xs font-medium text-text-primary mb-1.5">
            Endpoint URL
          </label>
          <input
            id="ep-url"
            type="url"
            placeholder="https://api.loadmind.dev/api/v1/webhooks"
            className={`${inputClass} font-mono`}
            {...register('url')}
          />
          {errors.url && <p className="text-[11px] text-red-500 mt-1">{errors.url.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ep-service" className="block text-xs font-medium text-text-primary mb-1.5">
              Service Name
            </label>
            <input
              id="ep-service"
              type="text"
              placeholder="Orders, Identity, Billing..."
              className={inputClass}
              {...register('service')}
            />
            {errors.service && (
              <p className="text-[11px] text-red-500 mt-1">{errors.service.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="ep-method" className="block text-xs font-medium text-text-primary mb-1.5">
              HTTP Method
            </label>
            <select id="ep-method" className={`${inputClass} font-mono`} {...register('method')}>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ep-timeout" className="block text-xs font-medium text-text-primary mb-1.5">
              Timeout (ms)
            </label>
            <input
              id="ep-timeout"
              type="number"
              className={`${inputClass} font-mono tabular-nums`}
              {...register('timeoutMs', { valueAsNumber: true })}
            />
            {errors.timeoutMs && (
              <p className="text-[11px] text-red-500 mt-1">{errors.timeoutMs.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="ep-status" className="block text-xs font-medium text-text-primary mb-1.5">
              Expected Status
            </label>
            <input
              id="ep-status"
              type="number"
              className={`${inputClass} font-mono tabular-nums`}
              {...register('expectedStatus', { valueAsNumber: true })}
            />
            {errors.expectedStatus && (
              <p className="text-[11px] text-red-500 mt-1">{errors.expectedStatus.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="ep-interval" className="block text-xs font-medium text-text-primary mb-1.5">
              Interval (sec)
            </label>
            <input
              id="ep-interval"
              type="number"
              className={`${inputClass} font-mono tabular-nums`}
              {...register('intervalSeconds', { valueAsNumber: true })}
            />
            {errors.intervalSeconds && (
              <p className="text-[11px] text-red-500 mt-1">{errors.intervalSeconds.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="ep-desc" className="block text-xs font-medium text-text-primary mb-1.5">
            Description (optional)
          </label>
          <textarea
            id="ep-desc"
            rows={2}
            placeholder="Brief note about what this endpoint handles..."
            className={inputClass}
            {...register('description')}
          />
          {errors.description && (
            <p className="text-[11px] text-red-500 mt-1">{errors.description.message}</p>
          )}
        </div>

        <label className="flex items-center gap-2.5 text-xs text-text-secondary cursor-pointer select-none">
          <input
            type="checkbox"
            className="rounded border-border-strong accent-accent w-4 h-4"
            {...register('monitoringEnabled')}
          />
          Enable active health monitoring immediately
        </label>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-border-subtle bg-surface-elevated text-text-primary hover:bg-surface-hover transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {initialEndpoint ? 'Save Changes' : 'Register Endpoint'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
