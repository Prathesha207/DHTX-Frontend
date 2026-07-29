import type { CycleResponse } from '@/types/inference';

import { connectionManager } from './ConnectionManager';

const getApiBase = (): string => connectionManager.getApiBase();

/** GET /cycles/?video_run_id={id} */
export async function getCyclesByVideoRun(videoRunId: number): Promise<CycleResponse[]> {
  const res = await fetch(`${getApiBase()}/cycles/?video_run_id=${videoRunId}`);
  if (!res.ok) throw new Error(`Failed to fetch cycles for video run ${videoRunId}: ${res.status}`);
  return res.json();
}
