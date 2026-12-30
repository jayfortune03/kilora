import { describe, expect, it } from 'vitest';
import type { Ride } from '../src/domain/ride';
import { describeRideRoute, rideMonth, ridesInMonth, shiftMonth, summarizeRides } from '../src/domain/ride-history';

const at = (northKm: number, eastKm = 0, seconds = 0) => ({ latitude: -6.2 + northKm / 111.195, longitude: 106.8 + eastKm / 110.5, timestamp: seconds * 1000 });
const ride = (id: string, start: Date, overrides: Partial<Ride> = {}): Ride => ({
  id, motorcycleId: 'm', motorcycleName: 'Si Merah', shared: false, startedAt: start.toISOString(), endedAt: new Date(start.getTime() + 30 * 60_000).toISOString(),
  points: [at(0), at(-5)], distanceMeters: 5000, maxSpeedKmh: 50, odometerAddedKm: 5, createdAt: start.toISOString(), ...overrides,
});

describe('ride history', () => {
  it('groups by local calendar month, newest first, and totals the month', () => {
    const early = ride('early', new Date(2026, 11, 1, 0, 30));
    const late = ride('late', new Date(2026, 11, 31, 23, 0));
    const november = ride('november', new Date(2026, 10, 30, 23, 30));
    const december = ridesInMonth([early, november, late], rideMonth(new Date(2026, 11, 15)));
    expect(december.map((item) => item.id)).toEqual(['late', 'early']);
    expect(summarizeRides(december)).toEqual({ count: 2, distanceKm: 10, durationSeconds: 3600 });
  });

  it('moves between months across the year boundary', () => {
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('describes a one-way ride by its end and a round trip by its farthest point', () => {
    const oneWay = { points: [at(0), at(-5)] };
    const roundTrip = { points: [at(0), at(0, 6), at(0, 0.1)] };
    expect(describeRideRoute(oneWay)).toBe('Ke arah selatan');
    expect(describeRideRoute(roundTrip)).toBe('Pulang pergi ke arah timur');
    expect(describeRideRoute({ ...oneWay, startPlace: 'Kemang', destinationPlace: 'Depok' })).toBe('Kemang ke Depok');
    expect(describeRideRoute({ ...roundTrip, startPlace: 'Kemang', destinationPlace: 'Bekasi' })).toBe('Kemang ke Bekasi, pulang pergi');
    expect(describeRideRoute({ ...oneWay, startPlace: 'Kemang', destinationPlace: 'Kemang' })).toBe('Sekitar Kemang');
    expect(describeRideRoute({ points: [at(0)] })).toBe('Rute tidak tersimpan');
    expect(describeRideRoute({ points: [], startPlace: 'Kemang', destinationPlace: 'Depok' })).toBe('Kemang ke Depok');
  });
});
