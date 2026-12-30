import { AccountImportPanel } from '@/src/components/AccountImportPanel';
import { AccountSubscreen } from '@/src/components/AccountSubscreen';

export default function AccountImportScreen() {
  return (
    <AccountSubscreen icon="cloud-upload-outline" title="Salin dari Garasi" description="Pilih salinan tanpa mengubah data di perangkat.">
      {(user) => <AccountImportPanel key={user.id} user={user} />}
    </AccountSubscreen>
  );
}
