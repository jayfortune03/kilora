import { useCallback, useRef, useState } from 'react';
import * as z from 'zod';
import type { RemoteMotorcycle } from './contracts';
import { ApiClientError, SessionExpiredError, StaleSessionError } from './errors';
import { accountApi, authSession } from './runtime';
import { useAuthSnapshot } from './AuthProvider';
import { useLiveRefresh } from './useLiveRefresh';

function loadMessage(error: ApiClientError | z.ZodError): string {
  if (error instanceof z.ZodError) return 'Data garasi bersama dari server tidak dapat dibaca.';
  if (error.kind === 'network') return 'Garasi bersama belum dapat dijangkau. Garasi lokal tetap tersedia.';
  return 'Garasi bersama belum dapat dimuat.';
}

export function useSharedMotorcycles() {
  const session = useAuthSnapshot();
  const userId = session.status === 'signed-in' ? session.user.id : undefined;
  const request = useRef(0);
  const [motorcycles, setMotorcycles] = useState<readonly RemoteMotorcycle[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    const currentRequest = ++request.current;
    if (!silent) setMessage('');
    if (!userId) {
      setMotorcycles([]);
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const next = await accountApi.listMotorcycles();
      if (currentRequest !== request.current || authSession.accountId !== userId) return;
      setMotorcycles(next);
      setMessage('');
    } catch (error) {
      if (currentRequest !== request.current || authSession.accountId !== userId || error instanceof StaleSessionError || error instanceof SessionExpiredError) return;
      if (!(error instanceof ApiClientError || error instanceof z.ZodError)) throw error;
      // A failed background sync keeps the last loaded list on screen.
      if (!silent) setMessage(loadMessage(error));
    } finally {
      if (currentRequest === request.current && authSession.accountId === userId) setLoading(false);
    }
  }, [userId]);

  const cancel = useCallback(() => { ++request.current; }, []);
  useLiveRefresh(refresh, cancel);

  return { signedIn: userId !== undefined, motorcycles, loading, message, refresh };
}
