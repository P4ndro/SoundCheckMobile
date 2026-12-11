import { createContext, use, useState, type ReactNode } from 'react';

import { useBands } from '@/features/bands/bands-context';

import { newId } from '@/lib/id';

import { SAMPLE_EVENTS, SAMPLE_GOALS } from './sample-data';
import type { CalendarEvent, EventInput, Goal, GoalInput, GoalTask } from './types';

type CalendarState = {
  events: CalendarEvent[];
  goals: Goal[];
  addEvent: (input: EventInput) => void;
  updateEvent: (id: string, input: EventInput) => void;
  deleteEvent: (id: string) => void;
  addGoal: (input: GoalInput) => void;
  updateGoal: (id: string, input: GoalInput) => void;
  deleteGoal: (id: string) => void;
  setCount: (id: string, progress: number) => void;
  addTask: (goalId: string, title: string) => void;
  toggleTask: (goalId: string, taskId: string) => void;
  removeTask: (goalId: string, taskId: string) => void;
};

const CalendarContext = createContext<CalendarState | null>(null);

// Temporary in-memory store, like songs and setlists.
export function CalendarProvider({ children }: { children: ReactNode }) {
  const { currentBand } = useBands();
  const [allEvents, setAllEvents] = useState(SAMPLE_EVENTS);
  const [allGoals, setAllGoals] = useState(SAMPLE_GOALS);

  const updateTasks = (goalId: string, change: (tasks: GoalTask[]) => GoalTask[]) =>
    setAllGoals((current) =>
      current.map((goal) =>
        goal.id === goalId && goal.kind === 'checklist' ? { ...goal, tasks: change(goal.tasks) } : goal,
      ),
    );

  const state: CalendarState = {
    events: allEvents.filter((event) => event.bandId === currentBand.id),
    goals: allGoals.filter((goal) => goal.bandId === currentBand.id),
    addEvent: (input) =>
      setAllEvents((current) => [...current, { ...input, id: newId(), bandId: currentBand.id }]),
    updateEvent: (id, input) =>
      setAllEvents((current) => current.map((event) => (event.id === id ? { ...event, ...input } : event))),
    deleteEvent: (id) => setAllEvents((current) => current.filter((event) => event.id !== id)),
    addGoal: (input) =>
      setAllGoals((current) => [
        ...current,
        { ...input, id: newId(), bandId: currentBand.id, createdAt: new Date().toISOString() },
      ]),
    updateGoal: (id, input) =>
      setAllGoals((current) => current.map((goal) => (goal.id === id ? { ...goal, ...input } : goal))),
    deleteGoal: (id) => setAllGoals((current) => current.filter((goal) => goal.id !== id)),
    setCount: (id, progress) =>
      setAllGoals((current) =>
        current.map((goal) =>
          goal.id === id && goal.kind === 'count'
            ? { ...goal, progress: Math.max(0, Math.min(goal.target, progress)) }
            : goal,
        ),
      ),
    addTask: (goalId, title) =>
      updateTasks(goalId, (tasks) => [...tasks, { id: newId(), title, done: false }]),
    toggleTask: (goalId, taskId) =>
      updateTasks(goalId, (tasks) => tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task))),
    removeTask: (goalId, taskId) => updateTasks(goalId, (tasks) => tasks.filter((task) => task.id !== taskId)),
  };

  return <CalendarContext value={state}>{children}</CalendarContext>;
}

export function useCalendar() {
  const state = use(CalendarContext);
  if (!state) throw new Error('useCalendar must be used inside CalendarProvider');
  return state;
}
