import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as z from 'zod';
import { Button, Dialog, HelperText, Portal, Text, TextInput, useTheme } from 'react-native-paper';
import { ApiClientError, SessionExpiredError, StaleSessionError } from '@/src/auth/errors';
import { accountApi } from '@/src/auth/runtime';
import { formatIntegerInput, parseIntegerInput } from '@/src/domain/integer-input';
import { SPACING } from '@/src/theme/theme';

const MAX_ODOMETER_KM = 2_147_483_647;
const newImportKey = () => `account-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function AccountVehicleDialog({ onDismiss, onAdded }: { readonly onDismiss: () => void; readonly onAdded: () => void }) {
  const theme = useTheme();
  // Kept for the dialog's lifetime so retrying after a lost response cannot create the vehicle twice.
  const [importKey] = useState(newImportKey);
  const [name, setName] = useState('');
  const [odometer, setOdometer] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const odometerKm = parseIntegerInput(odometer);
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 100) return setError('Isi nama kendaraan, maksimal 100 karakter.');
    if (odometerKm === undefined || odometerKm < 0 || odometerKm > MAX_ODOMETER_KM) return setError('Isi odometer dengan angka km yang valid.');
    setSaving(true);
    setError('');
    try {
      await accountApi.importMotorcycle({ importKey, name: trimmed, odometerKm });
      onAdded();
      onDismiss();
    } catch (cause) {
      if (cause instanceof StaleSessionError || cause instanceof SessionExpiredError) return onDismiss();
      if (cause instanceof ApiClientError || cause instanceof z.ZodError) setError('Kendaraan belum tersimpan. Periksa koneksi lalu coba lagi.');
      else throw cause;
    } finally {
      setSaving(false);
    }
  };

  return (
    <Portal>
      <Dialog visible onDismiss={() => { if (!saving) onDismiss(); }} style={styles.dialog}>
        <Dialog.Title>Tambah ke akun</Dialog.Title>
        <Dialog.Content>
          <View style={styles.form}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>Tersimpan di akun dan bisa dibagikan. Jadwal perawatan hanya tersedia untuk kendaraan di perangkat.</Text>
            <TextInput label="Nama kendaraan" mode="outlined" value={name} onChangeText={(value) => { setName(value); setError(''); }} disabled={saving} />
            <TextInput label="Odometer" mode="outlined" value={odometer} onChangeText={(value) => { setOdometer(formatIntegerInput(value)); setError(''); }} keyboardType="number-pad" disabled={saving} right={<TextInput.Affix text="km" />} />
            {error ? <HelperText type="error" visible accessibilityRole="alert">{error}</HelperText> : null}
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button disabled={saving} onPress={onDismiss} contentStyle={styles.button}>Batal</Button>
          <Button mode="contained" loading={saving} disabled={saving} onPress={() => { void save(); }} contentStyle={styles.button}>Simpan</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { width: '90%', maxWidth: 480, alignSelf: 'center' },
  form: { gap: SPACING.md },
  button: { minHeight: SPACING.touch },
});
