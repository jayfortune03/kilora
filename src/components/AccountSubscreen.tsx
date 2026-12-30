import { useEffect, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, HelperText } from 'react-native-paper';
import { useAuthSnapshot } from '@/src/auth/AuthProvider';
import type { SessionUser } from '@/src/auth/contracts';
import { Screen } from '@/src/components/Screen';
import { ScreenHeader } from '@/src/components/ScreenHeader';
import { SPACING } from '@/src/theme/theme';

type AccountSubscreenProps = Pick<Parameters<typeof ScreenHeader>[0], 'icon' | 'title' | 'description'> & {
  readonly children: (user: SessionUser) => ReactNode;
};

export function AccountSubscreen({ icon, title, description, children }: AccountSubscreenProps) {
  const router = useRouter();
  const session = useAuthSnapshot();
  const signedOut = session.status === 'signed-out' || session.status === 'unavailable';

  useEffect(() => {
    if (signedOut) router.dismissTo('/account');
  }, [router, signedOut]);

  return (
    <Screen>
      <Button icon="arrow-left" onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/account'); }} contentStyle={styles.button} style={styles.back}>Kembali</Button>
      <ScreenHeader icon={icon} title={title} description={description} />
      {session.status === 'signed-in' ? children(session.user) : <HelperText type="info" visible>Memeriksa akun...</HelperText>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', marginBottom: SPACING.md, marginLeft: -SPACING.sm },
  button: { minHeight: SPACING.touch },
});
