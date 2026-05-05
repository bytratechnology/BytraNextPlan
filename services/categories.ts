export const TASK_CATEGORY_IDS = [
  'general',
  'work',
  'personal',
  'finance',
  'health',
  'learning',
] as const;

export type TaskCategoryId = (typeof TASK_CATEGORY_IDS)[number];

export const TASK_CATEGORY_LABELS: Record<TaskCategoryId, string> = {
  general: 'General',
  work: 'Work',
  personal: 'Personal',
  finance: 'Finance',
  health: 'Health',
  learning: 'Learning',
};

export function isTaskCategoryId(v: string): v is TaskCategoryId {
  return (TASK_CATEGORY_IDS as readonly string[]).includes(v);
}

export function normalizeCategory(v: string): TaskCategoryId {
  const t = v.trim().toLowerCase().replace(/\s+/g, '_');
  return isTaskCategoryId(t) ? t : 'general';
}
