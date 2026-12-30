import { AccountSubscreen } from '@/src/components/AccountSubscreen';
import { SharedGaragePanel } from '@/src/components/SharedGaragePanel';

export default function AccountSharedScreen() {
  return (
    <AccountSubscreen icon="account-multiple-outline" title="Garasi bersama" description="Kelola undangan dan kendaraan yang dibagikan ke akun ini.">
      {(user) => <SharedGaragePanel key={user.id} userId={user.id} />}
    </AccountSubscreen>
  );
}
