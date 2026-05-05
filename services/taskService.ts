import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { normalizeCategory, type TaskCategoryId } from './categories';
import { getDb } from './firebase';
import type { Task, TaskInput, TaskPatch } from './types';

const TASKS = 'tasks';

function mapDoc(snapshotId: string, data: DocumentData): Task {
  const ts = (v: unknown) =>
    v && typeof v === 'object' && 'toDate' in v && typeof (v as Timestamp).toDate === 'function'
      ? (v as Timestamp).toDate()
      : new Date();

  const catRaw = typeof data.category === 'string' ? data.category : 'general';

  let completedAt: Date | null = null;
  if (data.completedAt != null) {
    completedAt = ts(data.completedAt);
  }

  let updatedAt: Date | null = null;
  if (data.updatedAt != null) {
    updatedAt = ts(data.updatedAt);
  }

  const category = normalizeCategory(catRaw);
  const completionNote =
    typeof data.completionNote === 'string' ? data.completionNote : '';

  return {
    id: snapshotId,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    deadlineAt: ts(data.deadlineAt),
    priority: (data.priority as Task['priority']) ?? 'medium',
    status: (data.status as Task['status']) ?? 'todo',
    category,
    userId: String(data.userId ?? ''),
    createdAt: ts(data.createdAt),
    updatedAt,
    completedAt,
    completionNote,
  };
}

export function subscribeTasks(
  userId: string,
  onTasks: (tasks: Task[]) => void,
  onError?: (error: Error) => void,
): () => void {
  const tasksRef = collection(getDb(), TASKS);
  const q = query(tasksRef, where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDoc(d.id, d.data()))
        .sort((a, b) => a.deadlineAt.getTime() - b.deadlineAt.getTime());
      onTasks(list);
    },
    (error) => onError?.(error),
  );
}

export async function createTask(userId: string, input: TaskInput): Promise<string> {
  const tasksRef = collection(getDb(), TASKS);
  const category: TaskCategoryId = normalizeCategory(
    typeof input.category === 'string' ? input.category : 'general',
  );
  const docRef = await addDoc(tasksRef, {
    title: input.title.trim(),
    description: input.description.trim(),
    deadlineAt: Timestamp.fromDate(input.deadlineAt),
    priority: input.priority,
    status: input.status,
    category,
    userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    completionNote: '',
    ...(input.status === 'done' ? { completedAt: serverTimestamp() } : {}),
  });
  return docRef.id;
}

export async function updateTask(taskId: string, patch: TaskPatch): Promise<void> {
  const ref = doc(getDb(), TASKS, taskId);
  const data: Record<string, unknown> = {};
  data.updatedAt = serverTimestamp();

  if (patch.title !== undefined) data.title = patch.title.trim();
  if (patch.description !== undefined) data.description = patch.description.trim();
  if (patch.deadlineAt !== undefined) data.deadlineAt = Timestamp.fromDate(patch.deadlineAt);
  if (patch.priority !== undefined) data.priority = patch.priority;
  if (patch.category !== undefined) data.category = patch.category;

  if (patch.status !== undefined) {
    data.status = patch.status;
    data.completedAt = patch.status === 'done' ? serverTimestamp() : deleteField();
    if (patch.status !== 'done') {
      data.completionNote = deleteField();
    }
  }

  if (patch.completionNote !== undefined) {
    const note = patch.completionNote.trim();
    data.completionNote = note.length > 0 ? note : '';
  }

  await updateDoc(ref, data);
}

export async function duplicateTask(userId: string, source: Task): Promise<string> {
  const title =
    source.title.trim().length > 0 ? `${source.title.trim()} · copy` : 'Untitled · copy';
  return createTask(userId, {
    title,
    description: source.description,
    deadlineAt: source.deadlineAt,
    priority: source.priority,
    status: 'todo',
    category: source.category,
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  await deleteDoc(doc(getDb(), TASKS, taskId));
}
