import type { GoalDto, GoalInput } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, type ReactNode } from 'react';

import { useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { newId } from '@/lib/id';
import { writeThrough } from '@/lib/optimistic';

import type { Goal } from './types';

type GoalsState = {
  goals: Goal[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Forms wait for the server, and get its error. */
  addGoal: (input: GoalInput) => Promise<void>;
  updateGoal: (id: string, input: GoalInput) => Promise<void>;
  /** Quick actions show at once and save in the background. */
  deleteGoal: (id: string) => void;
  setCount: (id: string, progress: number) => void;
  addTask: (goalId: string, title: string) => void;
  toggleTask: (goalId: string, taskId: string) => void;
  removeTask: (goalId: string, taskId: string) => void;
};

const GoalsContext = createContext<GoalsState | null>(null);
const NONE: Goal[] = [];

function toGoal({ deletedAt: _deletedAt, updatedAt: _updatedAt, ...goal }: GoalDto): Goal {
  return goal;
}

const byAge = (a: Goal, b: Goal) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

type Counter = Extract<Goal, { kind: 'count' }>;
type Checklist = Extract<Goal, { kind: 'checklist' }>;

/** A goal's full state as the API takes it. An update replaces the whole goal. */
function toInput(goal: Counter | Checklist): GoalInput {
  const base = { title: goal.title, deadline: goal.deadline };
  return goal.kind === 'count'
    ? { ...base, kind: 'count', target: goal.target, progress: goal.progress }
    : { ...base, kind: 'checklist', tasks: goal.tasks };
}

export function GoalsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const key = ['goals', bandId] as const;
  const path = `/bands/${bandId}/goals`;

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { goals } = await api<{ goals: GoalDto[] }>(path);
      return goals.map(toGoal).sort(byAge);
    },
  });

  // Read from the cache, not from this render, so two quick taps both see the first one's result.
  const find = (id: string) => queryClient.getQueryData<Goal[]>(key)?.find((goal) => goal.id === id);
  const put = (goal: Goal) =>
    queryClient.setQueryData<Goal[]>(key, (list) => [...(list ?? []).filter((item) => item.id !== goal.id), goal].sort(byAge));

  /** Changes a counter or checklist: shown at once, then saved as the whole goal. */
  const edit = <G extends Counter | Checklist>(id: string, kind: G['kind'], change: (goal: G) => G) => {
    const current = find(id);
    if (!current || current.kind !== kind) return;
    const next = change(current as G);
    writeThrough<Goal[]>({
      queryClient,
      key,
      apply: (list) => list.map((goal) => (goal.id === id ? next : goal)),
      send: () => api(`${path}/${id}`, { method: 'PUT', body: toInput(next) }),
      queue: `goal:${id}`,
    });
  };

  const editTasks = (id: string, change: (tasks: Checklist['tasks']) => Checklist['tasks']) =>
    edit<Checklist>(id, 'checklist', (goal) => ({ ...goal, tasks: change(goal.tasks) }));

  const state: GoalsState = {
    goals: query.data ?? NONE,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void query.refetch(),
    addGoal: async (input) => {
      // The id is made here, so a retried request cannot create the goal twice.
      put(toGoal(await api<GoalDto>(path, { method: 'POST', body: { id: newId(), ...input } })));
    },
    updateGoal: async (id, input) => {
      put(toGoal(await api<GoalDto>(`${path}/${id}`, { method: 'PUT', body: input })));
    },
    deleteGoal: (id) =>
      writeThrough<Goal[]>({
        queryClient,
        key,
        apply: (list) => list.filter((goal) => goal.id !== id),
        send: () => api(`${path}/${id}`, { method: 'DELETE' }),
        queue: `goal:${id}`,
      }),
    setCount: (id, progress) =>
      edit<Counter>(id, 'count', (goal) => ({ ...goal, progress: Math.max(0, Math.min(goal.target, progress)) })),
    addTask: (goalId, title) => editTasks(goalId, (tasks) => [...tasks, { id: newId(), title, done: false }]),
    toggleTask: (goalId, taskId) =>
      editTasks(goalId, (tasks) => tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task))),
    removeTask: (goalId, taskId) => editTasks(goalId, (tasks) => tasks.filter((task) => task.id !== taskId)),
  };

  return <GoalsContext value={state}>{children}</GoalsContext>;
}

export function useGoals() {
  const state = use(GoalsContext);
  if (!state) throw new Error('useGoals must be used inside GoalsProvider');
  return state;
}
