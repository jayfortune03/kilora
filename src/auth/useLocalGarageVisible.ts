import { useAppStore } from '@/src/store/app.store';
import { useAuthSnapshot } from './AuthProvider';

/** The local garage can only be hidden while an account can replace it; offline or signed out it always shows. */
export function useLocalGarageVisible(): boolean {
  const { status } = useAuthSnapshot();
  const hidden = useAppStore((state) => state.preferences.hideLocalGarage);
  return !hidden || status === 'signed-out' || status === 'unavailable';
}
