import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { RidePoint } from '@/src/domain/ride';
import { useAppStore } from '@/src/store/app.store';

const RIDE_LOCATION_TASK = 'motor-care-ride-location';
const supportsBackgroundTracking = Platform.OS !== 'web';
const UPDATE_OPTIONS = { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 4000 } as const;
// With the screen off, fixes arrive in batches so JavaScript is not woken for each one.
const BACKGROUND_BATCH_MS = 15_000;
let foregroundSubscription: Location.LocationSubscription | undefined;

export type RideTrackingMode = 'background' | 'foreground';

const toRidePoint = (location: Location.LocationObject): RidePoint => ({
  latitude: location.coords.latitude,
  longitude: location.coords.longitude,
  timestamp: location.timestamp,
  accuracy: location.coords.accuracy ?? undefined,
});

if (supportsBackgroundTracking) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(RIDE_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    useAppStore.getState().recordRidePoints(data.locations.map(toRidePoint));
  });
}

async function ensureLocationServices(): Promise<void> {
  if (await Location.hasServicesEnabledAsync()) return;
  if (Platform.OS === 'android') {
    try {
      await Location.enableNetworkProviderAsync();
      return;
    } catch {
      // The user dismissed the system dialog; explain below.
    }
  }
  throw new Error('Lokasi (GPS) di HP sedang mati. Nyalakan dulu, lalu coba lagi.');
}

// Android records with the screen off through its foreground service and does not need the "always" permission; iOS does.
async function canTrackInBackground(): Promise<boolean> {
  if (!supportsBackgroundTracking) return false;
  return Platform.OS === 'android' || (await Location.requestBackgroundPermissionsAsync()).granted;
}

/** Safe to call again for a running ride: it refreshes the task and revives a foreground service the phone has killed. */
export async function startRideTracking(): Promise<RideTrackingMode> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) throw new Error('Izin lokasi belum diberikan. Aktifkan izin lokasi untuk merekam ride.');
  await ensureLocationServices();

  foregroundSubscription?.remove();
  foregroundSubscription = undefined;
  if (await canTrackInBackground()) {
    try {
      await Location.startLocationUpdatesAsync(RIDE_LOCATION_TASK, {
        ...UPDATE_OPTIONS,
        deferredUpdatesInterval: BACKGROUND_BATCH_MS,
        activityType: Location.ActivityType.AutomotiveNavigation,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'Kilora merekam perjalanan',
          notificationBody: 'Jarak tempuh dihitung dari GPS.',
          killServiceOnDestroy: false,
        },
      });
      return 'background';
    } catch (error) {
      // Some phones refuse the background service; the ride still records while the app stays open.
      console.warn('Background ride tracking unavailable, recording in the foreground.', error);
    }
  }

  foregroundSubscription = await Location.watchPositionAsync(UPDATE_OPTIONS, (location) => {
    useAppStore.getState().recordRidePoints([toRidePoint(location)]);
  });
  return 'foreground';
}

export async function stopRideTracking(): Promise<void> {
  foregroundSubscription?.remove();
  foregroundSubscription = undefined;
  if (supportsBackgroundTracking && await Location.hasStartedLocationUpdatesAsync(RIDE_LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(RIDE_LOCATION_TASK);
  }
}
