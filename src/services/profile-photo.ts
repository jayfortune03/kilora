import * as ImagePicker from 'expo-image-picker';
import type { AccountProfile } from '@/src/auth/contracts';
import { accountApi } from '@/src/auth/runtime';
import { readPhotoAsset } from '@/src/services/shared-photos';

export async function pickAndUploadProfilePhoto(): Promise<AccountProfile | undefined> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return undefined;
  const { body, contentType } = await readPhotoAsset(asset);
  return accountApi.uploadAvatar(body, contentType);
}
