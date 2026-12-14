import type { GoalInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

export async function listGoals(actor: Actor, bandId: string, since?: Date) {
  await requireBandPermission(actor, bandId, 'goal:read');
  return repository.list(bandId, since);
}

export async function getGoal(actor: Actor, bandId: string, goalId: string) {
  await requireBandPermission(actor, bandId, 'goal:read');
  const goal = await repository.find(bandId, goalId);
  if (!goal) throw notFound('Goal');
  return goal;
}

export async function createGoal(actor: Actor, bandId: string, input: GoalInput, id?: string) {
  await requireBandPermission(actor, bandId, 'goal:write');
  return repository.insert(bandId, actor.id, input, id);
}

export async function updateGoal(actor: Actor, bandId: string, goalId: string, input: GoalInput) {
  await requireBandPermission(actor, bandId, 'goal:write');
  const goal = await repository.update(bandId, goalId, input);
  if (!goal) throw notFound('Goal');
  return goal;
}

export async function deleteGoal(actor: Actor, bandId: string, goalId: string) {
  await requireBandPermission(actor, bandId, 'goal:delete');
  if (!(await repository.remove(bandId, goalId))) throw notFound('Goal');
}
