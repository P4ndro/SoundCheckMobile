import type { ProfileInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { unauthorized } from '@/server/http/errors';
import { removeAvatar, storeAvatar } from '@/server/storage/avatars';

import * as repository from './repository';

// A person only ever reads and changes their own profile, so there is no id to pass in.

export async function getMyProfile(actor: Actor) {
  const profile = await repository.find(actor.id);
  if (!profile) throw unauthorized();
  return profile;
}

export async function saveMyProfile(actor: Actor, input: ProfileInput) {
  const profile = await repository.update(actor.id, input);
  if (!profile) throw unauthorized();
  return profile;
}

export async function replaceMyAvatar(actor: Actor, request: Request) {
  const url = await storeAvatar(request, 'users', actor.id);
  const result = await repository.setAvatar(actor.id, url);
  if (!result) throw unauthorized();
  await removeAvatar(result.previousUrl);
  return result.profile;
}

export async function removeMyAvatar(actor: Actor) {
  const result = await repository.setAvatar(actor.id, null);
  if (!result) throw unauthorized();
  await removeAvatar(result.previousUrl);
  return result.profile;
}
