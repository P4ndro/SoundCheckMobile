import { z } from 'zod';

const common = {
  title: z.string().trim().min(1).max(80),
  /** Null for a goal with no deadline. */
  deadline: z.iso.datetime().nullable(),
};

const checklistTask = z.strictObject({
  /** Made on the device, or left out for the server to make. */
  id: z.uuid().optional(),
  title: z.string().trim().min(1).max(80),
  done: z.boolean(),
});

const setlistGoal = z.strictObject({ ...common, kind: z.literal('setlist'), setlistId: z.uuid() });
const countGoal = z.strictObject({
  ...common,
  kind: z.literal('count'),
  target: z.number().int().min(1).max(10_000),
  progress: z.number().int().min(0).max(10_000),
});
const checklistGoal = z.strictObject({
  ...common,
  kind: z.literal('checklist'),
  tasks: z
    .array(checklistTask)
    .max(100)
    .refine((tasks) => {
      const ids = tasks.flatMap((task) => (task.id ? [task.id] : []));
      return new Set(ids).size === ids.length;
    }, 'A task id can be used only once.'),
});

/** The whole goal. An update replaces it, including the checklist. */
export const goalInputSchema = z.discriminatedUnion('kind', [setlistGoal, countGoal, checklistGoal]);
export type GoalInput = z.infer<typeof goalInputSchema>;

const withId = { id: z.uuid().optional() };
export const createGoalSchema = z.discriminatedUnion('kind', [
  setlistGoal.extend(withId),
  countGoal.extend(withId),
  checklistGoal.extend(withId),
]);

export type GoalKind = GoalInput['kind'];
export type GoalTaskDto = { id: string; title: string; done: boolean };

type GoalBodyDto =
  /** Null once the setlist it pointed at was deleted. */
  | { kind: 'setlist'; setlistId: string | null }
  | { kind: 'count'; target: number; progress: number }
  | { kind: 'checklist'; tasks: GoalTaskDto[] };

export type GoalDto = GoalBodyDto & {
  id: string;
  bandId: string;
  title: string;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};
