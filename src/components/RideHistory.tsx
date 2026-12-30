import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { SectionTitle } from '@/src/components/SectionTitle';
import { useRidePlaces } from '@/src/components/useRidePlaces';
import { formatRideDistance, formatRideDuration, type Ride, type RidePoint } from '@/src/domain/ride';
import { describeRideRoute, rideMonth, ridesInMonth, shiftMonth, summarizeRides } from '@/src/domain/ride-history';
import { useAppStore } from '@/src/store/app.store';
import { CARD_SHADOW, RADII, SPACING } from '@/src/theme/theme';

const THUMB = 52;
const THUMB_PADDING = 9;
const THUMB_POINTS = 40;

function RouteThumb({ points }: { readonly points: readonly RidePoint[] }) {
  const theme = useTheme();
  const path = useMemo(() => {
    const step = Math.max(1, Math.ceil(points.length / THUMB_POINTS));
    const sampled = points.filter((_, index) => index % step === 0 || index === points.length - 1);
    if (sampled.length < 2) return [];
    const lats = sampled.map((point) => point.latitude);
    const lngs = sampled.map((point) => point.longitude);
    const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
    const scale = (THUMB - THUMB_PADDING * 2) / Math.max(maxLat - minLat, maxLng - minLng, 1e-6);
    return sampled.map((point) => ({
      x: THUMB / 2 + (point.longitude - (minLng + maxLng) / 2) * scale,
      y: THUMB / 2 - (point.latitude - (minLat + maxLat) / 2) * scale,
    }));
  }, [points]);
  const end = path.at(-1);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.thumb, { backgroundColor: theme.colors.surfaceVariant }]}>
      {end ? (
        <Svg width={THUMB} height={THUMB}>
          <Polyline points={path.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke={theme.colors.primary} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={end.x} cy={end.y} r={3.5} fill={theme.colors.onSurface} />
        </Svg>
      ) : <MaterialCommunityIcons name="map-marker-off-outline" size={22} color={theme.colors.onSurfaceVariant} />}
    </View>
  );
}

function RideRow({ ride, divided }: { readonly ride: Ride; readonly divided: boolean }) {
  const theme = useTheme();
  const router = useRouter();
  const muted = { color: theme.colors.onSurfaceVariant };
  const started = new Date(ride.startedAt);
  const route = describeRideRoute(ride);
  const distance = `${formatRideDistance(ride.distanceMeters / 1000)} km`;
  const when = `${started.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}, ${started.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${route}, ${distance}, ${ride.motorcycleName}, ${when}`}
      onPress={() => router.push({ pathname: '/ride/[id]', params: { id: ride.id } })}
      style={({ pressed }) => [styles.row, divided && { borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }, { opacity: pressed ? 0.72 : 1 }]}
    >
      <RouteThumb points={ride.points} />
      <View style={styles.copy}>
        <Text variant="titleSmall" numberOfLines={2}>{route}</Text>
        <Text variant="bodySmall" numberOfLines={1} style={muted}>{when}</Text>
        <Text variant="bodySmall" numberOfLines={1} style={muted}>{ride.motorcycleName}</Text>
      </View>
      <View style={styles.distance}>
        <Text variant="titleSmall">{distance}</Text>
        <Text variant="bodySmall" style={muted}>{formatRideDuration(summarizeRides([ride]).durationSeconds)}</Text>
      </View>
    </Pressable>
  );
}

export function RideHistory() {
  const theme = useTheme();
  const rides = useAppStore((state) => state.rides);
  const [currentMonth] = useState(() => rideMonth(new Date()));
  const [month, setMonth] = useState(currentMonth);
  const monthRides = useMemo(() => ridesInMonth(rides, month), [rides, month]);
  const summary = useMemo(() => summarizeRides(monthRides), [monthRides]);
  useRidePlaces(monthRides);
  const muted = { color: theme.colors.onSurfaceVariant };
  const label = new Date(`${month}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const stats = [
    { label: 'Ride', value: summary.count.toLocaleString('id-ID') },
    { label: 'Total km', value: summary.distanceKm.toLocaleString('id-ID', { maximumFractionDigits: 1 }) },
    { label: 'Durasi', value: formatRideDuration(summary.durationSeconds) },
  ];

  return (
    <>
      <SectionTitle description="Jarak dan perkiraan tujuan tiap ride.">Riwayat ride</SectionTitle>
      <View style={[styles.surface, CARD_SHADOW, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant }]}>
        <View style={styles.monthBar}>
          <IconButton icon="chevron-left" accessibilityLabel="Bulan sebelumnya" onPress={() => setMonth(shiftMonth(month, -1))} style={styles.monthButton} />
          <Text variant="titleMedium" accessibilityLiveRegion="polite" style={styles.monthLabel}>{label}</Text>
          <IconButton icon="chevron-right" accessibilityLabel="Bulan berikutnya" disabled={month >= currentMonth} onPress={() => setMonth(shiftMonth(month, 1))} style={styles.monthButton} />
        </View>
        {monthRides.length > 0 ? (
          <>
            <View style={[styles.stats, { borderColor: theme.colors.outlineVariant }]}>
              {stats.map((item, index) => (
                <View key={item.label} style={[styles.stat, index > 0 && { borderLeftWidth: 1, borderLeftColor: theme.colors.outlineVariant }]}>
                  <Text variant="titleLarge" numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
                  <Text variant="bodySmall" style={muted}>{item.label}</Text>
                </View>
              ))}
            </View>
            {monthRides.map((ride, index) => <RideRow key={ride.id} ride={ride} divided={index > 0} />)}
          </>
        ) : <Text variant="bodyMedium" style={[muted, styles.empty]}>Belum ada ride di bulan ini.</Text>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  surface: { borderWidth: 1, borderRadius: RADII.card, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
  monthBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -SPACING.sm },
  monthButton: { width: SPACING.touch, height: SPACING.touch, margin: 0 },
  monthLabel: { flex: 1, textAlign: 'center' },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: SPACING.md, marginTop: SPACING.xs },
  stat: { flex: 1, minWidth: 0, paddingHorizontal: SPACING.md, gap: 2 },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.md },
  thumb: { width: THUMB, height: THUMB, borderRadius: RADII.compact, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  distance: { alignItems: 'flex-end', gap: 2 },
  empty: { textAlign: 'center', paddingVertical: SPACING.xl },
});
