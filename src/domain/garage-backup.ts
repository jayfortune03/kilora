import * as z from 'zod';
import type { Ride } from './ride';
import type { MaintenanceLog, MaintenanceRule, Motorcycle, OdometerLog } from './types';

export const GARAGE_BACKUP_VERSION = 1;

const text = z.string();
const kilometers = z.number().min(0);
const MAINTENANCE_TYPES = ['engine-oil', 'gear-oil', 'tire-pressure', 'tire-condition', 'brake', 'brake-fluid', 'air-filter', 'spark-plug', 'battery', 'coolant', 'cvt', 'v-belt', 'drive-chain', 'general-service', 'custom'] as const;

export const garageBackupSchema = z.object({
  motorcycles: z.array(z.object({
    id: text, nickname: text, brand: text, model: text, variant: text.optional(), year: z.number().optional(),
    type: z.enum(['scooter', 'cub', 'manual', 'sport', 'car', 'other']), colorName: text.optional(), themeColor: text,
    currentOdometer: kilometers, purchaseDate: text.optional(), plateNumber: text.optional(), notes: text.optional(), createdAt: text, updatedAt: text,
  })),
  odometerLogs: z.array(z.object({ id: text, motorcycleId: text, value: kilometers, recordedAt: text, createdAt: text })),
  maintenanceRules: z.array(z.object({
    id: text, motorcycleId: text, type: z.enum(MAINTENANCE_TYPES), title: text, description: text.optional(),
    intervalKm: z.number().optional(), intervalDays: z.number().optional(), lastCompletedKm: z.number().optional(), lastCompletedAt: text.optional(),
    sourceType: z.enum(['manufacturer', 'model-template', 'motorcycle-type', 'generic', 'custom']), sourceLabel: text.optional(), sourceReference: text.optional(),
    enabled: z.boolean(), createdAt: text, updatedAt: text,
  })),
  maintenanceLogs: z.array(z.object({
    id: text, motorcycleId: text, maintenanceRuleId: text, maintenanceType: z.enum(MAINTENANCE_TYPES), title: text, completedAt: text,
    odometer: z.number().optional(), cost: z.number().optional(), workshop: text.optional(), notes: text.optional(), createdAt: text,
  })),
  rides: z.array(z.object({
    id: text, motorcycleId: text, motorcycleName: text, shared: z.boolean(), startedAt: text, endedAt: text, distanceMeters: z.number().min(0), maxSpeedKmh: z.number().min(0),
    odometerAddedKm: kilometers, createdAt: text, startPlace: text.optional(), destinationPlace: text.optional(),
  })),
});

export type GarageBackup = z.infer<typeof garageBackupSchema>;
export type GarageData = { motorcycles: Motorcycle[]; odometerLogs: OdometerLog[]; maintenanceRules: MaintenanceRule[]; maintenanceLogs: MaintenanceLog[]; rides: Ride[] };

export const selectGarage = ({ motorcycles, odometerLogs, maintenanceRules, maintenanceLogs, rides }: GarageData): GarageData => ({ motorcycles, odometerLogs, maintenanceRules, maintenanceLogs, rides });

/** Parsing drops everything outside the backup: photo paths, which only exist on this phone, and GPS points, which stay private to it. */
export const createGarageBackup = (garage: GarageData): GarageBackup => garageBackupSchema.parse(garage);

/** A copy changed by another phone, or never seen by this one, is a conflict the user has to settle. */
export function garageSyncAction(local: GarageBackup, lastSyncedAt: string, remote: { readonly garage: GarageBackup; readonly updatedAt: string } | undefined): 'save' | 'unchanged' | 'conflict' {
  if (!remote) return 'save';
  if (remote.updatedAt !== lastSyncedAt) return 'conflict';
  return JSON.stringify(remote.garage) === JSON.stringify(local) ? 'unchanged' : 'save';
}

/** Vehicles already on this phone win over the backup. */
export function mergeGarageBackup(garage: GarageData, backup: GarageBackup): GarageData & { restored: string[] } {
  const existing = new Set(garage.motorcycles.map((motorcycle) => motorcycle.id));
  const motorcycles = backup.motorcycles.filter((motorcycle) => !existing.has(motorcycle.id));
  const added = new Set(motorcycles.map((motorcycle) => motorcycle.id));
  const rideIds = new Set(garage.rides.map((ride) => ride.id));
  const belongs = (item: { motorcycleId: string }) => added.has(item.motorcycleId);
  return {
    motorcycles: [...garage.motorcycles, ...motorcycles],
    odometerLogs: [...garage.odometerLogs, ...backup.odometerLogs.filter(belongs)],
    maintenanceRules: [...garage.maintenanceRules, ...backup.maintenanceRules.filter(belongs)],
    maintenanceLogs: [...garage.maintenanceLogs, ...backup.maintenanceLogs.filter(belongs)],
    rides: [...garage.rides, ...backup.rides.filter((ride) => !rideIds.has(ride.id) && (ride.shared || belongs(ride))).map((ride) => ({ ...ride, points: [] }))],
    restored: [...added],
  };
}
