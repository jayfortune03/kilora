import type { PersistStorage } from 'zustand/middleware';
import type { ActiveRide } from '@/src/domain/ride';
import type { AutoTripState } from '@/src/domain/auto-trip';

const TRACK_WRITE_INTERVAL_MS = 15_000;

type TrackedState = { activeRide?: ActiveRide; autoTrip: AutoTripState };

function onlyTrackGrew<S extends TrackedState>(previous: S, next: S): boolean {
  return (Object.keys(next) as (keyof S)[]).every((key) => {
    if (key === 'autoTrip') return true;
    if (key === 'activeRide') return previous.activeRide?.startedAt === next.activeRide?.startedAt;
    return Object.is(previous[key], next[key]);
  });
}

/**
 * Every GPS fix updates the store, and a write serializes the whole garage and ride history. Writes that only extend
 * the running track are limited to one per interval; any other change, including finishing the ride, writes at once.
 */
export function throttleTrackWrites<S extends TrackedState>(storage: PersistStorage<S> | undefined, now: () => number = Date.now): PersistStorage<S> | undefined {
  if (!storage) return undefined;
  let written: S | undefined;
  let writtenAt = 0;
  return {
    getItem: (name) => storage.getItem(name),
    removeItem: (name) => {
      written = undefined;
      return storage.removeItem(name);
    },
    setItem: (name, value) => {
      if (written && onlyTrackGrew(written, value.state) && now() - writtenAt < TRACK_WRITE_INTERVAL_MS) return;
      written = value.state;
      writtenAt = now();
      return storage.setItem(name, value);
    },
  };
}
