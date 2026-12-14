import { randomUUID } from 'node:crypto';

import type { GoalDto, GoalInput, GoalTaskDto } from '@soundcheck/shared';
import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { uniqueViolation } from '@/server/db/errors';
import { goalTasks, goals } from '@/server/db/schema';
import { conflict } from '@/server/http/errors';
import * as setlistRepository from '@/server/modules/setlists/repository';

type GoalRow = typeof goals.$inferSelect;

/** Most goals one response may carry. `hasMore` tells the device to ask again. */
export const PAGE_SIZE = 500;

function toDto(row: GoalRow, tasks: GoalTaskDto[]): GoalDto {
  const common = {
    id: row.id,
    bandId: row.bandId,
    title: row.title,
    deadline: row.deadline?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
  switch (row.kind) {
    case 'setlist':
      return { ...common, kind: 'setlist', setlistId: row.setlistId };
    case 'count':
      // The database check guarantees both are set for a counter.
      return { ...common, kind: 'count', target: row.target ?? 1, progress: row.progress ?? 0 };
    case 'checklist':
      return { ...common, kind: 'checklist', tasks: row.deletedAt ? [] : tasks };
  }
}

/** The columns a goal fills in. Each kind leaves the others empty, as the database check requires. */
function columns(input: GoalInput) {
  const base = { title: input.title, kind: input.kind, deadline: input.deadline ? new Date(input.deadline) : null };
  switch (input.kind) {
    case 'setlist':
      return { ...base, setlistId: input.setlistId, target: null, progress: null };
    case 'count':
      return { ...base, setlistId: null, target: input.target, progress: input.progress };
    case 'checklist':
      return { ...base, setlistId: null, target: null, progress: null };
  }
}

function taskRows(goalId: string, input: GoalInput) {
  if (input.kind !== 'checklist') return [];
  return input.tasks.map((task, position) => ({
    goalId,
    id: task.id ?? randomUUID(),
    title: task.title,
    done: task.done,
    position,
  }));
}

async function tasksFor(goalIds: string[]) {
  const byGoal = new Map<string, GoalTaskDto[]>();
  if (goalIds.length === 0) return byGoal;
  const rows = await db
    .select()
    .from(goalTasks)
    .where(inArray(goalTasks.goalId, goalIds))
    .orderBy(asc(goalTasks.position));
  for (const { goalId, id, title, done } of rows) byGoal.set(goalId, [...(byGoal.get(goalId) ?? []), { id, title, done }]);
  return byGoal;
}

// Every query names the band as well as the goal, so an id from another band matches nothing.
const live = (bandId: string, goalId: string) =>
  and(eq(goals.id, goalId), eq(goals.bandId, bandId), isNull(goals.deletedAt));

/** Same rules as songs: with `since` it includes deleted goals, and the bound is inclusive. */
export async function list(bandId: string, since?: Date) {
  const rows = await db
    .select()
    .from(goals)
    .where(
      since
        ? and(eq(goals.bandId, bandId), gte(goals.updatedAt, since))
        : and(eq(goals.bandId, bandId), isNull(goals.deletedAt)),
    )
    .orderBy(asc(goals.updatedAt), asc(goals.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  const tasks = await tasksFor(page.filter((row) => row.kind === 'checklist').map((row) => row.id));
  return { goals: page.map((row) => toDto(row, tasks.get(row.id) ?? [])), hasMore: rows.length > PAGE_SIZE };
}

export async function find(bandId: string, goalId: string) {
  const [row] = await db.select().from(goals).where(live(bandId, goalId)).limit(1);
  if (!row) return undefined;
  return toDto(row, (await tasksFor([row.id])).get(row.id) ?? []);
}

/** An id that is already taken is a retry only when the same person made it in the same band. */
async function retryOf(bandId: string, actorId: string, goalId: string) {
  const [row] = await db.select({ createdBy: goals.createdBy }).from(goals).where(live(bandId, goalId)).limit(1);
  const goal = row?.createdBy === actorId ? await find(bandId, goalId) : undefined;
  if (!goal) throw conflict('That id is already in use.');
  return goal;
}

async function assertLinks(bandId: string, input: GoalInput) {
  if (input.kind === 'setlist') await setlistRepository.assertInBand(bandId, input.setlistId);
}

export async function insert(bandId: string, actorId: string, input: GoalInput, id?: string) {
  await assertLinks(bandId, input);
  const goalId = id ?? randomUUID();
  const create = db.insert(goals).values({ ...columns(input), id: goalId, bandId, createdBy: actorId });
  const tasks = taskRows(goalId, input);
  try {
    if (tasks.length === 0) await create;
    else await db.batch([create, db.insert(goalTasks).values(tasks)]);
  } catch (error) {
    if (!id || !uniqueViolation(error)) throw error;
    return { goal: await retryOf(bandId, actorId, goalId), created: false };
  }
  const goal = await find(bandId, goalId);
  if (!goal) throw new Error('The goal was not created.');
  return { goal, created: true };
}

/** Replaces the whole goal, checklist included, in one transaction. */
export async function update(bandId: string, goalId: string, input: GoalInput) {
  await assertLinks(bandId, input);
  const [row] = await db.select({ id: goals.id }).from(goals).where(live(bandId, goalId)).limit(1);
  if (!row) return undefined;

  const save = db.update(goals).set(columns(input)).where(live(bandId, goalId));
  const clear = db.delete(goalTasks).where(eq(goalTasks.goalId, goalId));
  const tasks = taskRows(goalId, input);
  if (tasks.length === 0) await db.batch([save, clear]);
  else await db.batch([save, clear, db.insert(goalTasks).values(tasks)]);
  return find(bandId, goalId);
}

/** Soft delete: the row stays so devices that were offline learn about it. */
export async function remove(bandId: string, goalId: string) {
  const now = new Date();
  const [row] = await db
    .update(goals)
    .set({ deletedAt: now, updatedAt: now })
    .where(live(bandId, goalId))
    .returning({ id: goals.id });
  return row;
}
