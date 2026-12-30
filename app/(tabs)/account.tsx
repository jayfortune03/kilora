import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, HelperText, Switch, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter, type Href } from 'expo-router';
import { AccountProfileCard } from '@/src/components/AccountProfileCard';
import { AuthForm } from '@/src/components/AuthForm';
import { EmptyState } from '@/src/components/EmptyState';
import { Screen } from '@/src/components/Screen';
import { ScreenHeader } from '@/src/components/ScreenHeader';
import { useAuthSnapshot } from '@/src/auth/AuthProvider';
import { authSession } from '@/src/auth/runtime';
import { SessionStorageError } from '@/src/auth/errors';
import { useAppStore } from '@/src/store/app.store';
import { CARD_SHADOW, RADII, SPACING } from '@/src/theme/theme';

type MenuAction = {
  readonly href: Href;
  readonly title: string;
  readonly description: string;
  readonly icon: keyof typeof MaterialCommunityIcons.glyphMap;
};

const ACCOUNT_ACTIONS: readonly MenuAction[] = [
  { href: '/account/shared', title: 'Garasi bersama', description: 'Terima undangan dan kelola kendaraan bersama.', icon: 'account-multiple-outline' },
  { href: '/account/backup', title: 'Sync data motor', description: 'Odometer, perawatan, dan riwayat ride ikut akun.', icon: 'cloud-sync-outline' },
  { href: '/account/import', title: 'Salin dari Garasi', description: 'Jadikan kendaraan di perangkat ini bisa dibagikan.', icon: 'cloud-upload-outline' },
];
const SETTINGS_ACTION: MenuAction = { href: '/settings', title: 'Pengaturan', description: 'Tampilan, izin, perjalanan otomatis, dan data aplikasi.', icon: 'cog-outline' };

const NOTIFICATION_NOTICES: Readonly<Record<string, string>> = {
  'shared-login': 'Masuk untuk membuka laporan bersama dari notifikasi.',
  unauthorized: 'Kendaraan dari notifikasi tidak tersedia untuk akun ini.',
  retry: 'Laporan dari notifikasi belum dapat diperiksa. Periksa koneksi lalu buka lagi.',
};

function MenuRow({ action }: { readonly action: MenuAction }) {
  const router = useRouter();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${action.title}. ${action.description}`}
      onPress={() => router.push(action.href)}
      style={({ pressed }) => [styles.menuItem, CARD_SHADOW, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant, opacity: pressed ? 0.78 : 1 }]}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.icon, { backgroundColor: theme.colors.surfaceVariant }]}>
        <MaterialCommunityIcons name={action.icon} size={22} color={theme.colors.onSurface} />
      </View>
      <View style={styles.copy}>
        <Text variant="titleMedium">{action.title}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{action.description}</Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={theme.colors.onSurfaceVariant} />
    </Pressable>
  );
}

export default function AccountScreen() {
  const navigation = useNavigation<{ setParams: (params: { notification?: string }) => void }>();
  const { notification } = useLocalSearchParams<{ notification?: string }>();
  const theme = useTheme();
  const session = useAuthSnapshot();
  const hideLocalGarage = useAppStore((state) => state.preferences.hideLocalGarage);
  const setHideLocalGarage = useAppStore((state) => state.setHideLocalGarage);
  const [logoutNotice, setLogoutNotice] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const surface = [styles.surface, CARD_SHADOW, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }];
  const muted = { color: theme.colors.onSurfaceVariant };
  const notificationNotice = notification ? NOTIFICATION_NOTICES[notification] ?? '' : '';

  // The tab stays mounted, so a notice from a tapped notification must not linger on the next visit.
  useFocusEffect(useCallback(() => () => navigation.setParams({ notification: undefined }), [navigation]));

  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutNotice('');
    try {
      const revoked = await authSession.logout();
      if (!revoked) setLogoutNotice('Sesi di perangkat ini sudah dihapus, tetapi server belum dapat dihubungi.');
    } catch (error) {
      if (error instanceof SessionStorageError) setLogoutNotice('Sesi ditutup dari aplikasi, tetapi penyimpanan aman belum dapat dibersihkan. Coba lagi.');
      else throw error;
    } finally {
      setLoggingOut(false);
    }
  };

  let content;
  switch (session.status) {
    case 'loading':
      content = <View style={surface}><Text variant="bodyMedium">Memeriksa sesi aman...</Text></View>;
      break;
    case 'unavailable':
      content = <View style={surface}><EmptyState icon="cloud-alert-outline" title="Sesi belum dapat dibuka" description="Periksa koneksi dan penyimpanan aman perangkat. Garasi lokal tetap tersedia." action="Coba lagi" onPress={() => { void authSession.initialize(true); }} /></View>;
      break;
    case 'signed-out':
      content = <AuthForm notice={notificationNotice || logoutNotice || undefined} />;
      break;
    case 'signed-in':
      content = (
        <>
          <AccountProfileCard key={session.user.id} user={session.user} />
          {notificationNotice ? <HelperText type="info" visible accessibilityLiveRegion="polite">{notificationNotice}</HelperText> : null}

          <View style={styles.menu}>
            {ACCOUNT_ACTIONS.map((action) => <MenuRow key={action.title} action={action} />)}
            <TouchableRipple
              accessibilityRole="switch"
              accessibilityLabel="Pakai garasi lokal"
              accessibilityState={{ checked: !hideLocalGarage }}
              onPress={() => setHideLocalGarage(!hideLocalGarage)}
              style={[surface, styles.toggle]}
            >
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: theme.colors.surfaceVariant }]}><MaterialCommunityIcons name="cellphone" size={22} color={theme.colors.onSurface} /></View>
                <View style={styles.copy}>
                  <Text variant="titleMedium">Pakai garasi lokal</Text>
                  <Text variant="bodySmall" style={muted}>
                    {hideLocalGarage
                      ? 'Beranda, Garasi, dan ride hanya memakai kendaraan akun. Data di perangkat tidak dihapus.'
                      : 'Kendaraan di perangkat ini tampil bersama kendaraan akun.'}
                  </Text>
                </View>
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Switch accessible={false} focusable={false} value={!hideLocalGarage} /></View>
              </View>
            </TouchableRipple>
          </View>
        </>
      );
      break;
    default: {
      const unreachable: never = session;
      content = unreachable;
    }
  }

  return (
    <Screen>
      <ScreenHeader icon="account-circle-outline" title="Akun" description={session.status === 'signed-in' ? 'Garasi bersama, data, dan pengaturan aplikasi.' : 'Masuk untuk berbagi kendaraan. Tanpa akun pun Kilora tetap jalan.'} />
      {content}
      <View style={styles.settings}><MenuRow action={SETTINGS_ACTION} /></View>
      {session.status === 'signed-in' ? (
        <Button mode="outlined" icon="logout" loading={loggingOut} disabled={loggingOut} onPress={() => { void logout(); }} contentStyle={styles.button} style={styles.logout}>Keluar dari akun</Button>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  surface: { borderWidth: 1, borderRadius: RADII.card, padding: SPACING.lg },
  button: { minHeight: SPACING.touch },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  icon: { width: 44, height: 44, flexShrink: 0, borderRadius: RADII.control, alignItems: 'center', justifyContent: 'center' },
  menu: { gap: SPACING.md, marginTop: SPACING.lg },
  menuItem: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, borderWidth: 1, borderRadius: RADII.card, padding: SPACING.lg },
  toggle: { overflow: 'hidden' },
  settings: { marginTop: SPACING.md },
  logout: { marginTop: SPACING.xl, alignSelf: 'flex-start' },
});
