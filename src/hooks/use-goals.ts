import { useCallback, useEffect, useState } from 'react';

import { api } from '@/lib/api';
import type { GoalProgressData } from '@/lib/storage';

type GoalData = {
  id: number;
  name: string;
  target_amount: number;
  deadline: string | null;
  reached_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  is_active: boolean;
  status: 'active' | 'completed' | 'cancelled';
};

type GoalsResponse = {
  active: GoalProgressData | null;
  completed: GoalData[];
};

export function useGoals() {
  const [data, setData] = useState<GoalsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.get<GoalsResponse>('/v1/app/goals');
      setData(result);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return { data, loading, error, refresh: fetchGoals };
}

export async function createGoal(goal: {
  name: string;
  target_amount: number;
  deadline: string | null;
  is_active: boolean;
}) {
  return api.post<GoalData>('/v1/app/goals', {
    name: goal.name,
    target_amount: goal.target_amount,
    deadline: goal.deadline,
    is_active: goal.is_active,
  });
}

export async function deleteGoal(id: number) {
  return api.post<null>(`/v1/app/goals/${id}`, { _method: 'DELETE' });
}

export async function markGoalReached(id: number) {
  return api.post<GoalData>(`/v1/app/goals/${id}/reached`);
}
