import type { CycleResponse } from '@/types/inference';

const getApiBase = (): string =>
  (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8000';

/** GET /cycles/?video_run_id={id} */
export async function getCyclesByVideoRun(videoRunId: number): Promise<CycleResponse[]> {
  const res = await fetch(`${getApiBase()}/cycles/?video_run_id=${videoRunId}`);
  if (!res.ok) throw new Error(`Failed to fetch cycles for video run ${videoRunId}: ${res.status}`);
  return res.json();
}
