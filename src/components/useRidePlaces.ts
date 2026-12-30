import { useEffect, useRef } from 'react';
import type { Ride } from '@/src/domain/ride';
import { lookUpRidePlaces } from '@/src/services/ride-places';
import { useAppStore } from '@/src/store/app.store';

/** Names the rides on screen one at a time, because phone geocoders reject bursts. Stops at the first failure. */
export function useRidePlaces(rides: readonly Ride[]) {
  const setRidePlaces = useAppStore((state) => state.setRidePlaces);
  const attempted = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    void (async () => {
      for (const ride of rides) {
        if (!active) return;
        if (ride.destinationPlace || attempted.current.has(ride.id)) continue;
        attempted.current.add(ride.id);
        const places = await lookUpRidePlaces(ride);
        if (places) setRidePlaces(ride.id, places);
      }
    })().catch((error: unknown) => {
      console.warn('Ride place lookup stopped.', error instanceof Error ? error.message : error);
    });
    return () => { active = false; };
  }, [rides, setRidePlaces]);
}
