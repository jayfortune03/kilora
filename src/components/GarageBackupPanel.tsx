import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as z from 'zod';
import { useShallow } from 'zustand/react/shallow';
import { Button, Dialog, HelperText, Portal, Text, useTheme } from 'react-native-paper';
import type { SessionUser } from '@/src/auth/contracts';
import { ApiClientError, SessionExpiredError, StaleSessionError } from '@/src/auth/errors';
import { authSession } from '@/src/auth/runtime';
import { SectionTitle } from '@/src/components/SectionTitle';
import { selectGarage, type GarageBackup } from '@/src/domain/garage-backup';
import { loadGarageFromAccount, NewerBackupError, saveGarageToAccount, type SavedGarage } from '@/src/services/garage-sync';
import { useAppStore } from '@/src/store/app.store';
import { CARD_SHADOW, RADII, SPACING } from '@/src/theme/theme';

function backupErrorMessage(error: unknown): string {
  if (error instanceof StaleSessionError || error instanceof SessionExpiredError) return '';
  if (error instanceof NewerBackupError) return 'Data ini disimpan oleh Kilora versi lebih baru. Perbarui aplikasi dulu.';
  if (error instanceof z.ZodError) return 'Data di akun tidak dapat dibaca.';
  if (!(error instanceof ApiClientError)) throw error;
  if (error.kind === 'network') return 'Server tidak dapat dihubungi. Coba lagi.';
  if (error.status === 404) return 'Sync data motor aktif setelah server Kilora diperbarui.';
  if (error.status === 413) return 'Data garasi terlalu besar untuk disimpan.';
  return 'Data belum dapat diproses. Coba lagi.';
}

const summary = (garage: Pick<GarageBackup, 'motorcycles' | 'maintenanceRules' | 'maintenanceLogs'> & { readonly rides: readonly unknown[] }) =>
  `${garage.motorcycles.length} kendaraan, ${garage.maintenanceRules.length} jadwal, ${garage.maintenanceLogs.length} riwayat servis, ${garage.rides.length} ride`;

export function GarageBackupPanel({ user }: { readonly user: SessionUser }) {
  const theme = useTheme();
  const local = useAppStore(useShallow(selectGarage));
  const restoreGarage = useAppStore((state) => state.restoreGarage);
  const setGarageSync = useAppStore((state) => state.setGarageSync);
  const syncedAt = useAppStore((state) => state.preferences.garageSync?.accountId === user.id ? state.preferences.garageSync.updatedAt : undefined);
  const [saved, setSaved] = useState<SavedGarage>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState<{ readonly text: string; readonly type: 'info' | 'error' }>();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const surface = [styles.surface, CARD_SHADOW, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }];
  const muted = { color: theme.colors.onSurfaceVariant };
  const missingHere = saved?.garage.motorcycles.filter((item) => !local.motorcycles.some((motorcycle) => motorcycle.id === item.id)) ?? [];
  const changedElsewhere = saved !== undefined && saved.updatedAt !== syncedAt;

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const next = await loadGarageFromAccount();
      if (authSession.accountId !== user.id) return;
      setSaved(next);
      setReady(true);
    } catch (error) {
      setNotice({ text: backupErrorMessage(error), type: 'error' });
    } finally {
      setBusy(false);
    }
  }, [user.id]);

  useEffect(() => { void load(); }, [load, syncedAt]);

  const save = async () => {
    setConfirmVisible(false);
    setBusy(true);
    setNotice(undefined);
    try {
      setSaved(await saveGarageToAccount(user.id));
      setNotice({ text: 'Data motor tersimpan. Perubahan berikutnya ikut tersimpan otomatis.', type: 'info' });
    } catch (error) {
      setNotice({ text: backupErrorMessage(error), type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const restore = () => {
    if (!saved) return;
    const count = restoreGarage(saved.garage);
    setGarageSync({ accountId: user.id, updatedAt: saved.updatedAt });
    setNotice({ text: `${count} kendaraan masuk ke perangkat ini dan akan tersimpan otomatis. Pengingat perlu disetel ulang.`, type: 'info' });
  };

  return (
    <>
      <View style={surface}>
        <Text variant="titleMedium">{syncedAt && !changedElsewhere ? 'Sync otomatis aktif' : 'Yang ikut tersimpan'}</Text>
        <Text variant="bodyMedium" style={muted}>Data kendaraan, odometer, jadwal dan riwayat perawatan, serta riwayat ride.</Text>
        <Text variant="bodySmall" style={muted}>Tetap di HP: pengingat dan notifikasi, foto kendaraan, dan titik GPS rute. Data ini hanya bisa dibuka oleh akun kamu.</Text>
      </View>

      <SectionTitle description={summary(local)}>Di perangkat ini</SectionTitle>
      {ready && changedElsewhere && missingHere.length === 0 ? <HelperText type="info" visible>Data di akun terakhir disimpan dari HP lain. Simpan dari sini kalau data di HP ini yang benar.</HelperText> : null}
      <Button mode="contained" icon="cloud-upload-outline" loading={busy} disabled={busy || !ready || local.motorcycles.length === 0} onPress={() => { if (changedElsewhere) setConfirmVisible(true); else void save(); }} contentStyle={styles.button}>{syncedAt ? 'Simpan sekarang' : 'Simpan ke akun'}</Button>

      <SectionTitle description={saved ? `${summary(saved.garage)}. Disimpan ${new Date(saved.updatedAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.` : ready ? 'Belum ada data tersimpan.' : 'Memeriksa data...'}>Di akun</SectionTitle>
      {saved ? (
        <View style={surface}>
          {saved.garage.motorcycles.map((motorcycle) => (
            <View key={motorcycle.id} style={styles.row}>
              <Text variant="titleSmall" style={styles.name}>{motorcycle.nickname}</Text>
              <Text variant="bodySmall" style={muted}>{motorcycle.currentOdometer.toLocaleString('id-ID')} km</Text>
            </View>
          ))}
          {missingHere.length > 0 ? <Button mode="outlined" icon="cloud-download-outline" disabled={busy} onPress={restore} contentStyle={styles.button}>Pulihkan {missingHere.length} kendaraan</Button> : null}
        </View>
      ) : null}
      {!ready && !busy ? <Button onPress={() => { setNotice(undefined); void load(); }} contentStyle={styles.button}>Coba lagi</Button> : null}
      {notice?.text ? <HelperText type={notice.type} visible accessibilityRole="alert" accessibilityLiveRegion="polite">{notice.text}</HelperText> : null}

      <Portal>
        <Dialog visible={confirmVisible} onDismiss={() => setConfirmVisible(false)} style={styles.dialog}>
          <Dialog.Title>Ganti data di akun?</Dialog.Title>
          <Dialog.Content><Text variant="bodyMedium">{missingHere.length > 0
            ? `${missingHere.length} kendaraan di akun tidak ada di perangkat ini dan akan hilang dari akun. Pulihkan dulu kalau masih dibutuhkan.`
            : 'Data di akun disimpan dari HP lain dan akan diganti dengan data di perangkat ini.'}</Text></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmVisible(false)} contentStyle={styles.button}>Batal</Button>
            <Button textColor={theme.colors.error} onPress={() => { void save(); }} contentStyle={styles.button}>Ganti</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  surface: { borderWidth: 1, borderRadius: RADII.card, padding: SPACING.lg, gap: SPACING.sm },
  row: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  name: { flex: 1, minWidth: 0 },
  button: { minHeight: SPACING.touch },
  dialog: { width: '90%', maxWidth: 480, alignSelf: 'center' },
});
