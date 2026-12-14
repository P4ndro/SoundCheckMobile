/** The database's unique-constraint failure, wherever the driver wrapped it. Undefined for anything else. */
export function uniqueViolation(error: unknown): { constraint?: string } | undefined {
  let current = error;
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    if ('code' in current && current.code === '23505') {
      return { constraint: 'constraint' in current && typeof current.constraint === 'string' ? current.constraint : undefined };
    }
    current = 'cause' in current ? current.cause : undefined;
  }
  return undefined;
}
