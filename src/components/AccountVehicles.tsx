import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, HelperText } from 'react-native-paper';
import type { RemoteMotorcycle } from '@/src/auth/contracts';
import type { useSharedMotorcycles } from '@/src/auth/useSharedMotorcycles';
import { AccountVehicleDialog } from '@/src/components/AccountVehicleDialog';
import { SectionTitle } from '@/src/components/SectionTitle';
import { SharedMotorcycleCard } from '@/src/components/SharedMotorcycleCard';
import { currentMembershipRole } from '@/src/domain/shared-motorcycle';
import { LAYOUT, SPACING } from '@/src/theme/theme';

function VehicleList({ motorcycles }: { readonly motorcycles: readonly RemoteMotorcycle[] }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= LAYOUT.wideBreakpoint;
  return (
    <View style={[styles.list, wide && styles.listWide]}>
      {motorcycles.map((motorcycle) => (
        <View key={motorcycle.id} style={[styles.item, wide && styles.itemWide]}>
          <SharedMotorcycleCard motorcycle={motorcycle} onPress={() => router.push({ pathname: '/shared/[id]', params: { id: motorcycle.id } })} />
        </View>
      ))}
    </View>
  );
}

export function AccountVehicles({ account, canAdd = false }: { readonly account: ReturnType<typeof useSharedMotorcycles>; readonly canAdd?: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  if (!account.signedIn) return null;
  const owned = account.motorcycles.filter((motorcycle) => currentMembershipRole(motorcycle) === 'OWNER');
  const shared = account.motorcycles.filter((motorcycle) => currentMembershipRole(motorcycle) !== 'OWNER');

  return (
    <>
      {owned.length > 0 ? (
        <>
          <SectionTitle description="Milik kamu, tersimpan di akun dan bisa dibagikan.">Kendaraan di akun</SectionTitle>
          <VehicleList motorcycles={owned} />
        </>
      ) : null}
      {shared.length > 0 ? (
        <>
          <SectionTitle description="Dibagikan ke kamu, diperbarui otomatis." action="Kelola" onAction={() => router.push('/account/shared')}>Shared bikes</SectionTitle>
          <VehicleList motorcycles={shared} />
        </>
      ) : null}
      {account.message ? <HelperText type="error" visible accessibilityRole="alert">{account.message}</HelperText> : null}
      {canAdd ? <Button icon="cloud-plus-outline" mode="outlined" onPress={() => setAdding(true)} contentStyle={styles.button} style={styles.add}>Tambah ke akun</Button> : null}
      {adding ? <AccountVehicleDialog onDismiss={() => setAdding(false)} onAdded={() => { void account.refresh(); }} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  list: { width: '100%' },
  listWide: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.lg },
  item: { minWidth: 0 },
  itemWide: { flexGrow: 1, flexBasis: '48%', minWidth: 280 },
  button: { minHeight: SPACING.touch },
  add: { alignSelf: 'flex-start', marginTop: SPACING.md },
});
