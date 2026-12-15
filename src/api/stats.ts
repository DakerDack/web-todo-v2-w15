import { ApiError, isRecord, mockQuery, request } from './todos';

export interface TodoStats {
  total: number;
  completed: number;
  active: number;
}

export function parseStats(payload: unknown): TodoStats {
  if (!isRecord(payload)) throw new ApiError('parse', '/api/stats 应返回统计对象');
  const { total, completed, active } = payload;
  if ([total, completed, active].some((value) =>
    typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0
  )) throw new ApiError('parse', '统计数字必须是非负整数');
  if ((completed as number) + (active as number) !== total) {
    throw new ApiError('parse', '统计总数与已完成/未完成数量不一致');
  }
  return { total: total as number, completed: completed as number, active: active as number };
}

export async function fetchStats(signal?: AbortSignal, search = ''): Promise<TodoStats> {
  const query = mockQuery(search, ['mockStatsError', 'mockStatsDelay']);
  return parseStats(await request(`/api/stats${query}`, { signal }));
}
