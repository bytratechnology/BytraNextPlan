import { isSameCalendarDay, isBeforeDay, startOfToday } from './dateUtils';
import type { Task, TaskStatus } from './types';

export type StatusFilter = 'all' | TaskStatus;
export type SortKey = 'deadline' | 'created' | 'priority' | 'title';

const PRIORITY_WEIGHT: Record<Task['priority'], number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function matchesQuery(task: Task, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    task.title.toLowerCase().includes(q) ||
    task.description.toLowerCase().includes(q) ||
    task.completionNote.toLowerCase().includes(q) ||
    task.category.toLowerCase().includes(q)
  );
}

export function filterTasks(
  tasks: Task[],
  query: string,
  statusFilter: StatusFilter,
  categoryId: string | 'all',
): Task[] {
  return tasks.filter((t) => {
    if (!matchesQuery(t, query)) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (categoryId !== 'all' && t.category !== categoryId) return false;
    return true;
  });
}

export function sortTasks(list: Task[], sort: SortKey): Task[] {
  const copy = [...list];
  switch (sort) {
    case 'deadline':
      copy.sort((a, b) => a.deadlineAt.getTime() - b.deadlineAt.getTime());
      break;
    case 'created':
      copy.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      break;
    case 'priority':
      copy.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
      break;
    case 'title':
      copy.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
      break;
    default:
      break;
  }
  return copy;
}

export type TaskSection = { title: string; data: Task[] };

export function buildHorizonSections(
  tasks: Task[],
  options: { includeCompleted: boolean },
): TaskSection[] {
  const sod = startOfToday();
  const now = new Date();

  const active = tasks.filter((t) => t.status !== 'done');
  const completed = tasks.filter((t) => t.status === 'done');

  const overdue = active.filter((t) => isBeforeDay(t.deadlineAt, sod));
  const today = active.filter(
    (t) => !isBeforeDay(t.deadlineAt, sod) && isSameCalendarDay(t.deadlineAt, now),
  );
  const upcoming = active.filter(
    (t) => !isBeforeDay(t.deadlineAt, sod) && !isSameCalendarDay(t.deadlineAt, now),
  );

  const sections: TaskSection[] = [];
  if (overdue.length) sections.push({ title: 'Overdue', data: overdue });
  if (today.length) sections.push({ title: 'Today', data: today });
  if (upcoming.length) sections.push({ title: 'Upcoming', data: upcoming });
  if (options.includeCompleted && completed.length) {
    sections.push({ title: 'Completed', data: completed });
  }
  return sections;
}

export function computeTaskMetrics(tasks: Task[]) {
  const now = new Date();
  const sod = startOfToday();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const weekEnd = new Date(now.getTime() + weekMs);

  const done = tasks.filter((t) => t.status === 'done').length;
  const total = tasks.length;
  const active = total - done;

  const overdue = tasks.filter(
    (t) => t.status !== 'done' && isBeforeDay(t.deadlineAt, sod),
  ).length;

  const dueThisWeek = tasks.filter(
    (t) =>
      t.status !== 'done' &&
      t.deadlineAt.getTime() >= sod.getTime() &&
      t.deadlineAt.getTime() <= weekEnd.getTime(),
  ).length;

  const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

  return {
    done,
    total,
    active,
    overdue,
    dueThisWeek,
    completionRate,
  };
}
