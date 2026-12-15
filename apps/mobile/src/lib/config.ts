function required(name: string, value: string | undefined) {
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in, then restart with: npx expo start -c`);
  return value;
}

// Expo only fills in EXPO_PUBLIC_ variables when they are written out in full like this.
export const config = {
  apiUrl: required('EXPO_PUBLIC_API_URL', process.env.EXPO_PUBLIC_API_URL).replace(/\/+$/, ''),
  clerkPublishableKey: required('EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY', process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY),
};
