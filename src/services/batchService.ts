import type { BatchResponse } from '@/types/inference';

const getApiBase = (): string =>
  (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8000';

/** POST /batches/{id}/start — triggers ML pipeline */
export async function startBatch(batchId: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/batches/${batchId}/start`, { method: 'POST' });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Failed to start batch ${batchId}: ${res.status} ${text}`);
  }
}

/** GET /batches/{id} */
export async function getBatch(batchId: number): Promise<BatchResponse> {
  const res = await fetch(`${getApiBase()}/batches/${batchId}`);
  if (!res.ok) throw new Error(`Failed to fetch batch ${batchId}: ${res.status}`);
  return res.json();
}
