import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { RideStats } from '@/src/components/RideStats';
import { summarizeRide, type ActiveRide } from '@/src/domain/ride';

/** Owns the one-second clock so only the readout re-renders, not the map or the rest of the ride screen. */
export function LiveRideStats({ ride }: { readonly ride: ActiveRide }) {
  const [now, setNow] = useState(() => new Date().toISOString());
  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') setNow(new Date().toISOString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return <RideStats summary={summarizeRide(ride, now)} />;
}
