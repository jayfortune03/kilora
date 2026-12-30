import { expect, it, vi } from 'vitest';
import { EMPTY_AUTO_TRIP } from '../src/domain/auto-trip';
import type { ActiveRide } from '../src/domain/ride';
import { throttleTrackWrites } from '../src/storage/track-persist';

const ride: ActiveRide = { motorcycleId: 'm', motorcycleName: 'Si Merah', shared: false, startedAt: '2026-12-30T08:00:00.000Z', points: [], distanceMeters: 0, maxSpeedKmh: 0 };
type State = { activeRide?: ActiveRide; autoTrip: typeof EMPTY_AUTO_TRIP; rides: string[] };

it('limits writes while a ride only gains points, but saves every other change at once', () => {
  let time = 100_000;
  const setItem = vi.fn();
  const storage = throttleTrackWrites<State>({ getItem: () => null, setItem, removeItem: () => undefined }, () => time)!;
  const rides: string[] = [];
  const save = (state: State) => storage.setItem('k', { state });

  save({ activeRide: ride, autoTrip: EMPTY_AUTO_TRIP, rides });
  expect(setItem).toHaveBeenCalledTimes(1);

  time += 4_000;
  save({ activeRide: { ...ride, distanceMeters: 50 }, autoTrip: EMPTY_AUTO_TRIP, rides });
  expect(setItem).toHaveBeenCalledTimes(1);

  time += 11_000;
  save({ activeRide: { ...ride, distanceMeters: 200 }, autoTrip: EMPTY_AUTO_TRIP, rides });
  expect(setItem).toHaveBeenCalledTimes(2);

  time += 1_000;
  save({ activeRide: undefined, autoTrip: EMPTY_AUTO_TRIP, rides });
  save({ activeRide: undefined, autoTrip: EMPTY_AUTO_TRIP, rides: ['finished'] });
  expect(setItem).toHaveBeenCalledTimes(4);
});
