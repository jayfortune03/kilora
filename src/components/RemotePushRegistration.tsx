import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { useAuthSnapshot } from '@/src/auth/AuthProvider';
import { accountApi, authSession } from '@/src/auth/runtime';
import { registerRemotePushDevice, registerRemotePushToken } from '@/src/services/remote-push';

export function RemotePushRegistration() {
  const session = useAuthSnapshot();
  const accountId = session.status === 'signed-in' ? session.user.id : undefined;
  const [failedAccountId, setFailedAccountId] = useState<string>();
  const warnedAccountId = useRef<string>(undefined);

  useEffect(() => {
    if (!accountId || Platform.OS === 'web') return;
    let active = true;
    let registered = false;
    // Retried on every return to the app, so warn once per launch instead of each time.
    const reportFailure = (error: unknown) => {
      if (!active || authSession.accountId !== accountId) return;
      if (!(error instanceof Error)) throw error;
      console.warn('Remote push registration failed.', error.message);
      if (warnedAccountId.current === accountId) return;
      warnedAccountId.current = accountId;
      setFailedAccountId(accountId);
    };
    const register = () => registerRemotePushDevice(accountApi).then((result) => {
      registered = result === 'registered';
      if (active && authSession.accountId === accountId) setFailedAccountId(undefined);
    }).catch(reportFailure);
    void register();
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !registered && authSession.accountId === accountId) void register();
    });
    const subscription = Notifications.addPushTokenListener((token) => {
      if (authSession.accountId === accountId) void registerRemotePushToken(accountApi, token).catch(reportFailure);
    });
    return () => { active = false; appStateSubscription.remove(); subscription.remove(); };
  }, [accountId]);

  const warningVisible = accountId !== undefined && failedAccountId === accountId;
  return <Snackbar visible={warningVisible} onDismiss={() => setFailedAccountId(undefined)} duration={6000}>Notifikasi kendaraan bersama belum tersambung ke server. Izin HP sudah aktif, nanti dicoba lagi otomatis.</Snackbar>;
}
