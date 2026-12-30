import { useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useAppStore } from '@/src/store/app.store';

const SYNC_INTERVAL_MS = 30_000;

/**
 * Keeps account data in step with what other members change while the screen is focused: on focus, when the app
 * returns to the foreground, when a push arrives, and on a slow interval. Paused during a ride to save battery.
 */
export function useLiveRefresh(refresh: (options?: { silent?: boolean }) => Promise<void>, cancel: () => void) {
  useFocusEffect(useCallback(() => {
    void refresh();
    const sync = () => {
      if (AppState.currentState === 'active' && !useAppStore.getState().activeRide) void refresh({ silent: true });
    };
    const timer = setInterval(sync, SYNC_INTERVAL_MS);
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh({ silent: true }); });
    const push = Platform.OS === 'web' ? undefined : Notifications.addNotificationReceivedListener(sync);
    return () => {
      clearInterval(timer);
      appState.remove();
      push?.remove();
      cancel();
    };
  }, [cancel, refresh]));
}
