import { Platform } from 'react-native';
import * as Location from 'expo-location';
import type { Ride, RidePoint } from '@/src/domain/ride';
import { rideDestination } from '@/src/domain/ride-history';

export type RidePlaces = Required<Pick<Ride, 'startPlace' | 'destinationPlace'>>;

async function placeName(point: RidePoint): Promise<string | undefined> {
  const [address] = await Location.reverseGeocodeAsync({ latitude: point.latitude, longitude: point.longitude });
  if (!address) return undefined;
  return address.district ?? address.city ?? address.subregion ?? address.region ?? undefined;
}

/** Uses the phone's own geocoder, never asks for permission, and throws when it is unreachable (offline). */
export async function lookUpRidePlaces(ride: Ride): Promise<RidePlaces | undefined> {
  const route = rideDestination(ride.points);
  if (Platform.OS === 'web' || !route || !(await Location.getForegroundPermissionsAsync()).granted) return undefined;
  const startPlace = await placeName(route.start);
  const destinationPlace = await placeName(route.destination);
  return startPlace && destinationPlace ? { startPlace, destinationPlace } : undefined;
}
