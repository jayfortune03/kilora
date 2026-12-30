import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { useAuthSnapshot } from '@/src/auth/AuthProvider';
import { selectGarage } from '@/src/domain/garage-backup';
import { syncGarage } from '@/src/services/garage-sync';
import { useAppStore } from '@/src/store/app.store';

const SETTLE_MS = 5_000;

/** Saves vehicle data to the account shortly after it changes; anything that fails is retried on the next change or foreground. */
export function GarageSync() {
  const session = useAuthSnapshot();
  const accountId = session.status === 'signed-in' ? session.user.id : undefined;
  const linked = useAppStore((state) => accountId !== undefined && state.preferences.garageSync?.accountId === accountId);
  const garage = useAppStore(useShallow(selectGarage));
  const tail = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!accountId || !linked) return;
    const sync = () => {
      tail.current = tail.current.then(() => syncGarage(accountId)).catch((error: unknown) => {
        console.warn('Garage sync failed, will retry.', error instanceof Error ? error.message : error);
      });
    };
    const timer = setTimeout(sync, SETTLE_MS);
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') sync(); });
    return () => {
      clearTimeout(timer);
      appState.remove();
    };
  }, [accountId, garage, linked]);
  return null;
}
