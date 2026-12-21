import * as Sentry from '@sentry/react-native';
import type { ComponentType } from 'react';

// A public address, like the other EXPO_PUBLIC_ values. Without it nothing is sent anywhere.
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    // Crashes and errors only. No tracing, no screenshots, and no personal details attached.
    tracesSampleRate: 0,
    sendDefaultPii: false,
    enableAutoSessionTracking: true,
  });
}

/** Wraps the root screen so a crash is reported. A no-op until a DSN is set. */
export function withMonitoring<Props extends Record<string, unknown>>(Root: ComponentType<Props>): ComponentType<Props> {
  return dsn ? Sentry.wrap(Root) : Root;
}
