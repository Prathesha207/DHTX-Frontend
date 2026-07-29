import type { WSMessage } from '@/types/inference';

import { connectionManager } from './ConnectionManager';

const getWsBase = (): string => connectionManager.getWsBase();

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
      if (event.data === 'PONG') {
        onMessage({ type: 'PONG' } as WSMessage);
        return;
      }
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
