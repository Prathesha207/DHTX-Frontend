import type { BatchResponse } from '@/types/inference';

import { connectionManager } from './ConnectionManager';

const getApiBase = (): string => connectionManager.getApiBase();

/** POST /batches/{id}/start — triggers ML pipeline */
export async function startBatch(batchId: number, streamHud: boolean = true): Promise<void> {
  const url = `${getApiBase()}/batches/${batchId}/start?stream_hud=${streamHud}`;
  const res = await fetch(url, { method: 'POST' });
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
