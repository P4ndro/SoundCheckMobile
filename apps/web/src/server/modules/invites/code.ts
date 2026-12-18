import { randomBytes } from 'node:crypto';

import { INVITE_ALPHABET, INVITE_CODE_LENGTH } from '@soundcheck/shared';

// The largest multiple of the alphabet size that fits in a byte. Bytes above it are thrown away,
// so that every character is exactly as likely as every other.
const LIMIT = 256 - (256 % INVITE_ALPHABET.length);

/** A random code, free of the bias a plain remainder would add. */
export function generateInviteCode(): string {
  let code = '';
  while (code.length < INVITE_CODE_LENGTH) {
    for (const byte of randomBytes(INVITE_CODE_LENGTH * 2)) {
      if (byte < LIMIT && code.length < INVITE_CODE_LENGTH) code += INVITE_ALPHABET[byte % INVITE_ALPHABET.length];
    }
  }
  return code;
}
