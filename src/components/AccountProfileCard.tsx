import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import * as z from 'zod';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Button, Dialog, HelperText, Portal, Text, TextInput, useTheme } from 'react-native-paper';
import { PROFILE_NAME_MAX, type AccountProfile, type SessionUser } from '@/src/auth/contracts';
import { ApiClientError, SessionExpiredError, StaleSessionError } from '@/src/auth/errors';
import { accountApi, authSession } from '@/src/auth/runtime';
import { apiUrl } from '@/src/auth/transport';
import { pickAndUploadProfilePhoto } from '@/src/services/profile-photo';
import { CARD_SHADOW, RADII, SPACING } from '@/src/theme/theme';

function profileErrorMessage(error: unknown): string | undefined {
  if (error instanceof StaleSessionError || error instanceof SessionExpiredError) return '';
  if (error instanceof z.ZodError) return 'Data profil dari server tidak dapat dibaca.';
  if (!(error instanceof ApiClientError)) return undefined;
  if (error.kind === 'network') return 'Server tidak dapat dihubungi. Coba lagi.';
  if (error.status === 404) return 'Edit profil aktif setelah server Kilora diperbarui.';
  if (error.status === 503) return 'Penyimpanan foto belum diaktifkan di server.';
  return 'Profil belum dapat diproses. Coba lagi.';
}

export function AccountProfileCard({ user }: { readonly user: SessionUser }) {
  const theme = useTheme();
  const request = useRef(0);
  const [profile, setProfile] = useState<AccountProfile>();
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [editError, setEditError] = useState('');
  const displayName = profile?.displayName;

  useFocusEffect(useCallback(() => {
    const current = ++request.current;
    void accountApi.getProfile().then((next) => {
      if (current !== request.current || authSession.accountId !== user.id) return;
      setProfile(next);
      setMessage('');
    }).catch((error: unknown) => {
      if (current !== request.current) return;
      const text = profileErrorMessage(error);
      if (text === undefined) throw error;
      setMessage(text);
    });
    return () => { ++request.current; };
  }, [user.id]));

  const run = async (action: () => Promise<AccountProfile | undefined>, closeWhenDone = false) => {
    if (busy) return;
    setBusy(true);
    setEditError('');
    try {
      const next = await action();
      if (next && authSession.accountId === user.id) {
        ++request.current;
        setProfile(next);
      }
      if (closeWhenDone) setEditing(false);
    } catch (error) {
      setEditError(profileErrorMessage(error) ?? (error instanceof Error ? error.message : 'Profil belum dapat diproses. Coba lagi.'));
    } finally {
      setBusy(false);
    }
  };

  const avatar = (size: number) => profile?.avatarPath ? (
    <Image source={{ uri: apiUrl(profile.avatarPath) }} accessibilityLabel="Foto profil" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.colors.surfaceVariant }} />
  ) : (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.initial, { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.colors.primaryContainer }]}>
      <Text variant="titleLarge" style={{ color: theme.colors.onPrimaryContainer }}>{(displayName ?? user.email).charAt(0).toUpperCase()}</Text>
    </View>
  );

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit profil ${displayName ?? user.email}`}
        accessibilityState={{ disabled: !profile }}
        disabled={!profile}
        onPress={() => { setName(displayName ?? ''); setEditError(''); setEditing(true); }}
        style={({ pressed }) => [styles.card, CARD_SHADOW, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant, opacity: pressed ? 0.78 : 1 }]}
      >
        {avatar(56)}
        <View style={styles.copy}>
          <Text variant="labelSmall" style={{ color: theme.colors.primary }}>AKUN AKTIF</Text>
          <Text variant="titleMedium" numberOfLines={1} ellipsizeMode={displayName ? 'tail' : 'middle'}>{displayName ?? user.email}</Text>
          {displayName ? <Text variant="bodySmall" numberOfLines={1} ellipsizeMode="middle" style={{ color: theme.colors.onSurfaceVariant }}>{user.email}</Text> : null}
        </View>
        {profile ? <MaterialCommunityIcons name="pencil-outline" size={22} color={theme.colors.onSurfaceVariant} /> : null}
      </Pressable>
      {message ? <HelperText type="info" visible accessibilityLiveRegion="polite">{message}</HelperText> : null}

      <Portal>
        <Dialog visible={editing} onDismiss={() => { if (!busy) setEditing(false); }} style={styles.dialog}>
          <Dialog.Title>Edit profil</Dialog.Title>
          <Dialog.Content>
            <View style={styles.form}>
              <View style={styles.photoRow}>
                {avatar(72)}
                <View style={styles.photoActions}>
                  <Button mode="outlined" icon="image-outline" disabled={busy} onPress={() => { void run(pickAndUploadProfilePhoto); }} contentStyle={styles.button}>Ganti foto</Button>
                  {profile?.avatarPath ? <Button textColor={theme.colors.error} disabled={busy} onPress={() => { void run(async () => { await accountApi.deleteAvatar(); return { ...profile, avatarPath: null }; }); }} contentStyle={styles.button}>Hapus foto</Button> : null}
                </View>
              </View>
              <TextInput label="Nama" mode="outlined" value={name} maxLength={PROFILE_NAME_MAX} onChangeText={(value) => { setName(value); setEditError(''); }} autoComplete="name" disabled={busy} />
              {editError ? <HelperText type="error" visible accessibilityRole="alert">{editError}</HelperText> : null}
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={busy} onPress={() => setEditing(false)} contentStyle={styles.button}>Tutup</Button>
            <Button mode="contained" loading={busy} disabled={busy} onPress={() => { void run(() => accountApi.updateProfile(name), true); }} contentStyle={styles.button}>Simpan nama</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, borderWidth: 1, borderRadius: RADII.card, padding: SPACING.lg },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  initial: { alignItems: 'center', justifyContent: 'center' },
  dialog: { width: '90%', maxWidth: 480, alignSelf: 'center' },
  form: { gap: SPACING.lg },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  photoActions: { flex: 1, alignItems: 'flex-start', gap: SPACING.xs },
  button: { minHeight: SPACING.touch },
});
