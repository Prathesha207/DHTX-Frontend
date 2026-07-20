import type { WSMessage } from '@/types/inference';

const getWsBase = (): string => {
  if (typeof window === 'undefined') return 'ws://localhost:8000';
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  return apiBase.replace(/^http/, 'ws');
};

/**
 * Connects to the WebSocket for a given batch.
 * Reconnection logic should be handled by the hook (or we can build it here, but typically better in hook to update state).
 */
export function connectBatchSocket(
  batchId: number,
  onMessage: (msg: WSMessage) => void,
  onOpen?: () => void,
  onClose?: (event: CloseEvent) => void,
  onError?: (event: Event) => void
): WebSocket {
  const wsUrl = `${getWsBase()}/ws/${batchId}`;
  const ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    if (onOpen) onOpen();
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as WSMessage;
      onMessage(data);
    } catch (e) {
      console.error('Failed to parse WebSocket message:', e);
    }
  };

  ws.onclose = (event) => {
    if (onClose) onClose(event);
  };

  ws.onerror = (event) => {
    if (onError) onError(event);
  };

  return ws;
}
