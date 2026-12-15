const MAX_LENGTH = 60;

/** A first name to start from. The person confirms or changes it on the profile screen. */
export function displayName(user: { firstName: string | null; lastName: string | null; username: string | null }) {
  const full = [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  return (full || user.username?.trim() || 'New member').slice(0, MAX_LENGTH);
}
