import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import {
  syncRemindersFromTasks,
  initNotificationInfrastructure,
  requestNotificationPermissions,
} from './notificationService';
import { subscribeTasks } from './taskService';
import type { Task } from './types';

type TaskDataContextValue = {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  refreshError: () => void;
};

const TaskDataContext = createContext<TaskDataContextValue | undefined>(undefined);

export function TaskDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!user) {
      setTasks([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    void initNotificationInfrastructure();
    void requestNotificationPermissions();

    const unsubscribe = subscribeTasks(
      user.uid,
      (next) => {
        if (!alive) return;
        setTasks(next);
        setLoading(false);
        setError(null);
        void syncRemindersFromTasks(next);
      },
      (err) => {
        if (!alive) return;
        setError(err.message);
        setLoading(false);
      },
    );

    return () => {
      alive = false;
      unsubscribe();
    };
  }, [user]);

  const refreshError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({ tasks, loading, error, refreshError }),
    [tasks, loading, error, refreshError],
  );

  return (
    <TaskDataContext.Provider value={value}>{children}</TaskDataContext.Provider>
  );
}

export function useTaskData(): TaskDataContextValue {
  const ctx = useContext(TaskDataContext);
  if (!ctx) throw new Error('useTaskData must be used inside TaskDataProvider');
  return ctx;
}
