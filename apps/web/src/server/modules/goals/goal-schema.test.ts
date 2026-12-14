import { createGoalSchema, goalInputSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

const A = '00000000-0000-4000-8000-000000000001';
const B = '00000000-0000-4000-8000-000000000002';

describe('goal schemas', () => {
  it('accepts each kind with its own fields', () => {
    expect(goalInputSchema.safeParse({ kind: 'setlist', title: 'Ready', deadline: null, setlistId: A }).success).toBe(true);
    expect(goalInputSchema.safeParse({ kind: 'count', title: 'Gigs', deadline: null, target: 10, progress: 2 }).success).toBe(true);
    expect(goalInputSchema.safeParse({ kind: 'checklist', title: 'Demo', deadline: null, tasks: [] }).success).toBe(true);
  });

  it('rejects fields that belong to another kind', () => {
    expect(goalInputSchema.safeParse({ kind: 'count', title: 'Gigs', deadline: null, target: 10, progress: 2, setlistId: A }).success).toBe(false);
    expect(goalInputSchema.safeParse({ kind: 'setlist', title: 'Ready', deadline: null }).success).toBe(false);
  });

  it('needs a positive target and a progress that is not negative', () => {
    const count = { kind: 'count', title: 'Gigs', deadline: null };
    expect(goalInputSchema.safeParse({ ...count, target: 0, progress: 0 }).success).toBe(false);
    expect(goalInputSchema.safeParse({ ...count, target: 5, progress: -1 }).success).toBe(false);
  });

  it('rejects a task id used twice, and allows tasks without ids', () => {
    const checklist = (tasks: unknown[]) => ({ kind: 'checklist', title: 'Demo', deadline: null, tasks });
    expect(goalInputSchema.safeParse(checklist([{ id: A, title: 'a', done: false }, { id: A, title: 'b', done: true }])).success).toBe(false);
    expect(goalInputSchema.safeParse(checklist([{ id: A, title: 'a', done: false }, { id: B, title: 'b', done: true }])).success).toBe(true);
    expect(goalInputSchema.safeParse(checklist([{ title: 'a', done: false }, { title: 'b', done: true }])).success).toBe(true);
  });

  it('accepts an id from the device only when creating, and keeps unknown fields out', () => {
    const goal = { kind: 'count', title: 'Gigs', deadline: null, target: 10, progress: 0 };
    expect(createGoalSchema.safeParse({ ...goal, id: A }).success).toBe(true);
    expect(goalInputSchema.safeParse({ ...goal, id: A }).success).toBe(false);
    expect(createGoalSchema.safeParse({ ...goal, bandId: A }).success).toBe(false);
  });
});
