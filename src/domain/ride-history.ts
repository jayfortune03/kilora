import dayjs from 'dayjs';
import { distanceBetweenMeters, type Ride, type RidePoint } from './ride';

const LOOP_RADIUS_METERS = 500;
const COMPASS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'] as const;

export const rideMonth = (value: string | Date) => dayjs(value).format('YYYY-MM');
export const shiftMonth = (month: string, delta: number) => dayjs(`${month}-01`).add(delta, 'month').format('YYYY-MM');

export function ridesInMonth(rides: readonly Ride[], month: string): Ride[] {
  return rides.filter((ride) => rideMonth(ride.startedAt) === month).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function summarizeRides(rides: readonly Ride[]) {
  return rides.reduce((total, ride) => ({
    count: total.count + 1,
    distanceKm: total.distanceKm + ride.distanceMeters / 1000,
    durationSeconds: total.durationSeconds + Math.max(0, Math.round((Date.parse(ride.endedAt) - Date.parse(ride.startedAt)) / 1000)),
  }), { count: 0, distanceKm: 0, durationSeconds: 0 });
}

// A round trip ends where it started, so its destination is the farthest point it reached.
export function rideDestination(points: readonly RidePoint[]): { start: RidePoint; destination: RidePoint; returned: boolean } | undefined {
  const start = points[0];
  const end = points.at(-1);
  if (!start || !end || points.length < 2) return undefined;
  if (distanceBetweenMeters(start, end) > LOOP_RADIUS_METERS) return { start, destination: end, returned: false };
  let destination = end;
  let farthest = 0;
  for (const point of points) {
    const distance = distanceBetweenMeters(start, point);
    if (distance > farthest) {
      farthest = distance;
      destination = point;
    }
  }
  return { start, destination, returned: farthest > LOOP_RADIUS_METERS };
}

function compassDirection(from: RidePoint, to: RidePoint): string {
  const north = to.latitude - from.latitude;
  const east = (to.longitude - from.longitude) * Math.cos((from.latitude * Math.PI) / 180);
  const degrees = (Math.atan2(east, north) * 180) / Math.PI;
  return COMPASS[Math.round(((degrees + 360) % 360) / 45) % 8]!;
}

export function describeRideRoute(ride: Pick<Ride, 'points' | 'startPlace' | 'destinationPlace'>): string {
  const route = rideDestination(ride.points);
  const { startPlace, destinationPlace } = ride;
  if (destinationPlace) {
    if (!startPlace || startPlace === destinationPlace) return `Sekitar ${destinationPlace}`;
    return `${startPlace} ke ${destinationPlace}${route?.returned ? ', pulang pergi' : ''}`;
  }
  if (!route) return 'Rute tidak tersimpan';
  const direction = compassDirection(route.start, route.destination);
  return route.returned ? `Pulang pergi ke arah ${direction}` : `Ke arah ${direction}`;
}
