import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.string().startsWith('postgres'),
    // Only the fixed development identity exists until Clerk is added.
    AUTH_MODE: z.literal('dev'),
    DEV_AUTH_ID: z.string().min(1),
  })
  .refine((env) => env.NODE_ENV !== 'production', {
    path: ['AUTH_MODE'],
    message: 'Development auth must never run in production.',
  });

function load() {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data;
  // Name what is wrong, never print the values: they may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment:\n${problems.join('\n')}`);
}

export const env = load();
