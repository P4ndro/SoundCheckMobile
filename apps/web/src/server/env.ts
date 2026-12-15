import { z } from 'zod';

const common = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().startsWith('postgres'),
};

const schema = z
  .discriminatedUnion('AUTH_MODE', [
    // One fixed identity for local work and scripts. Refused in production, below.
    z.object({ ...common, AUTH_MODE: z.literal('dev'), DEV_AUTH_ID: z.string().min(1) }),
    z.object({
      ...common,
      AUTH_MODE: z.literal('clerk'),
      CLERK_SECRET_KEY: z.string().startsWith('sk_'),
      CLERK_PUBLISHABLE_KEY: z.string().startsWith('pk_').optional(),
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().startsWith('pk_').optional(),
      /** Comma separated origins allowed to call the API. Unset until we have checked what the app sends. */
      CLERK_AUTHORIZED_PARTIES: z.string().optional(),
    }),
  ])
  .refine((env) => !(env.AUTH_MODE === 'dev' && env.NODE_ENV === 'production'), {
    path: ['AUTH_MODE'],
    message: 'Development auth must never run in production.',
  })
  .refine((env) => env.AUTH_MODE === 'dev' || Boolean(env.CLERK_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY), {
    path: ['CLERK_PUBLISHABLE_KEY'],
    message: 'Set CLERK_PUBLISHABLE_KEY.',
  });

function load() {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data;
  // Name what is wrong, never print the values: they may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment:\n${problems.join('\n')}`);
}

export const env = load();
export type ClerkEnv = Extract<typeof env, { AUTH_MODE: 'clerk' }>;
