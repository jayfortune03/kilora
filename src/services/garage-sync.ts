import { accountApi, authSession } from '@/src/auth/runtime';
import { createGarageBackup, GARAGE_BACKUP_VERSION, garageBackupSchema, garageSyncAction, type GarageBackup } from '@/src/domain/garage-backup';
import { useAppStore } from '@/src/store/app.store';

export type SavedGarage = { readonly garage: GarageBackup; readonly updatedAt: string };

export class NewerBackupError extends Error {}

export async function loadGarageFromAccount(): Promise<SavedGarage | undefined> {
  const backup = await accountApi.getGarageBackup();
  if (!backup) return undefined;
  if (backup.schemaVersion > GARAGE_BACKUP_VERSION) throw new NewerBackupError();
  return { garage: garageBackupSchema.parse(backup.data), updatedAt: backup.updatedAt };
}

export async function saveGarageToAccount(accountId: string): Promise<SavedGarage> {
  const garage = createGarageBackup(useAppStore.getState());
  const updatedAt = await accountApi.saveGarageBackup(GARAGE_BACKUP_VERSION, garage);
  useAppStore.getState().setGarageSync({ accountId, updatedAt });
  return { garage, updatedAt };
}

export async function syncGarage(accountId: string): Promise<void> {
  const { preferences, motorcycles } = useAppStore.getState();
  if (preferences.garageSync?.accountId !== accountId || motorcycles.length === 0) return;
  const remote = await loadGarageFromAccount();
  if (authSession.accountId !== accountId) return;
  const action = garageSyncAction(createGarageBackup(useAppStore.getState()), preferences.garageSync.updatedAt, remote);
  if (action === 'save') await saveGarageToAccount(accountId);
}
