import { AccountSubscreen } from '@/src/components/AccountSubscreen';
import { GarageBackupPanel } from '@/src/components/GarageBackupPanel';

export default function AccountBackupScreen() {
  return (
    <AccountSubscreen icon="cloud-sync-outline" title="Sync data motor" description="Data motor ikut akun, jadi aman saat ganti HP atau aplikasi.">
      {(user) => <GarageBackupPanel key={user.id} user={user} />}
    </AccountSubscreen>
  );
}
