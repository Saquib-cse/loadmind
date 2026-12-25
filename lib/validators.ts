import { z } from 'zod';

export const httpMethodSchema = z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

export const endpointSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Endpoint URL is required')
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === 'https:' || parsed.protocol === 'http:';
        } catch {
          return false;
        }
      },
      { message: 'Enter a valid http:// or https:// URL' }
    ),
  service: z.string().trim().min(2, 'Service name must be at least 2 characters').max(48),
  method: httpMethodSchema,
  timeoutMs: z
    .number()
    .int()
    .min(100, 'Timeout must be at least 100 ms')
    .max(60000, 'Timeout cannot exceed 60,000 ms'),
  expectedStatus: z
    .number()
    .int()
    .min(100, 'Use a valid HTTP status code (100–599)')
    .max(599, 'Use a valid HTTP status code (100–599)'),
  intervalSeconds: z
    .number()
    .int()
    .min(10, 'Check interval must be at least 10 seconds')
    .max(3600, 'Check interval cannot exceed 3600 seconds'),
  description: z.string().trim().max(240, 'Description must be 240 characters or fewer').optional(),
  monitoringEnabled: z.boolean(),
});

export type EndpointFormValues = z.infer<typeof endpointSchema>;

export const loadTestSchema = z.object({
  name: z.string().trim().min(2, 'Test name is required').max(64),
  targetUrl: z
    .string()
    .trim()
    .min(1, 'Target API URL is required')
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === 'https:' || parsed.protocol === 'http:';
        } catch {
          return false;
        }
      },
      { message: 'Enter a valid http:// or https:// URL' }
    ),
  method: httpMethodSchema,
  virtualUsers: z
    .number()
    .int()
    .min(1, 'At least 1 virtual user required')
    .max(500, 'Maximum 500 virtual users in UI configuration'),
  durationSeconds: z
    .number()
    .int()
    .min(10, 'Duration must be at least 10 seconds')
    .max(600, 'Duration cannot exceed 600 seconds'),
  timeoutMs: z
    .number()
    .int()
    .min(200, 'Timeout must be at least 200 ms')
    .max(30000, 'Timeout cannot exceed 30,000 ms'),
  headersJson: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = JSON.parse(val);
          return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
        } catch {
          return false;
        }
      },
      { message: 'Headers must be a valid JSON object (e.g. {"Authorization":"Bearer ..."})' }
    ),
});

export type LoadTestFormValues = z.infer<typeof loadTestSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    organization: z.string().trim().min(2, 'Organization name is required'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const alertThresholdSchema = z
  .object({
    warning: z.number().min(0, 'Warning threshold must be non-negative'),
    critical: z.number().min(0, 'Critical threshold must be non-negative'),
  })
  .refine((data) => data.critical > data.warning, {
    message: 'Critical threshold must exceed warning threshold',
    path: ['critical'],
  });
