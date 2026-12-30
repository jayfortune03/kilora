import { describe, expect, it } from 'vitest';
import { createGarageBackup, garageBackupSchema, garageSyncAction, mergeGarageBackup, type GarageData } from '../src/domain/garage-backup';

const at = '2026-12-30T00:00:00.000Z';
const garage = (id: string, odometer: number): GarageData => ({
  motorcycles: [{ id, nickname: `Motor ${id}`, brand: 'Honda', model: 'Beat', type: 'scooter', themeColor: '#C62828', photoUri: 'file:///photo.jpg', galleryUris: ['file:///a.jpg'], currentOdometer: odometer, createdAt: at, updatedAt: at }],
  odometerLogs: [{ id: `o-${id}`, motorcycleId: id, value: odometer, recordedAt: at, createdAt: at }],
  maintenanceRules: [{ id: `r-${id}`, motorcycleId: id, type: 'engine-oil', title: 'Oli mesin', intervalKm: 2000, lastCompletedKm: 7000, sourceType: 'generic', enabled: true, createdAt: at, updatedAt: at }],
  maintenanceLogs: [{ id: `l-${id}`, motorcycleId: id, maintenanceRuleId: `r-${id}`, maintenanceType: 'engine-oil', title: 'Oli mesin', completedAt: at, odometer: 7000, cost: 60000, createdAt: at }],
  rides: [{ id: `d-${id}`, motorcycleId: id, motorcycleName: `Motor ${id}`, shared: false, startedAt: at, endedAt: at, points: [{ latitude: -6.2, longitude: 106.8, timestamp: 1 }], distanceMeters: 5000, maxSpeedKmh: 50, odometerAddedKm: 5, createdAt: at, startPlace: 'Kemang', destinationPlace: 'Depok' }],
});
const empty: GarageData = { motorcycles: [], odometerLogs: [], maintenanceRules: [], maintenanceLogs: [], rides: [] };

describe('garage backup', () => {
  it('moves odometer and maintenance to an empty phone through JSON, without device photo paths', () => {
    const source = garage('a', 8000);
    const sent = JSON.stringify(createGarageBackup(source));
    expect(sent).not.toMatch(/latitude|file:/);
    const received = garageBackupSchema.parse(JSON.parse(sent));
    const result = mergeGarageBackup(empty, received);
    expect(result.restored).toEqual(['a']);
    const { photoUri: _photo, galleryUris: _gallery, ...vehicle } = source.motorcycles[0]!;
    expect(result.motorcycles).toEqual([vehicle]);
    expect(result.maintenanceRules).toEqual(source.maintenanceRules);
    expect(result.maintenanceLogs).toEqual(source.maintenanceLogs);
    expect(result.odometerLogs).toEqual(source.odometerLogs);
    expect(result.rides).toEqual([{ ...source.rides[0], points: [] }]);
  });

  it('never overwrites a vehicle that is already on the phone', () => {
    const local = garage('a', 9000);
    const old = garage('a', 8000);
    const other = garage('b', 500);
    const backup = createGarageBackup({
      motorcycles: [...old.motorcycles, ...other.motorcycles], odometerLogs: [...old.odometerLogs, ...other.odometerLogs],
      maintenanceRules: [...old.maintenanceRules, ...other.maintenanceRules], maintenanceLogs: [...old.maintenanceLogs, ...other.maintenanceLogs], rides: [...old.rides, ...other.rides],
    });
    const result = mergeGarageBackup(local, backup);
    expect(result.restored).toEqual(['b']);
    expect(result.motorcycles.map((item) => item.currentOdometer)).toEqual([9000, 500]);
    expect(result.maintenanceRules.map((item) => item.id)).toEqual(['r-a', 'r-b']);
    expect(result.rides.map((item) => item.points.length)).toEqual([1, 0]);
  });

  it('saves only real changes and stops when another phone changed the copy', () => {
    const before = createGarageBackup(garage('a', 8000));
    const after = createGarageBackup(garage('a', 8100));
    expect(garageSyncAction(after, 't1', undefined)).toBe('save');
    expect(garageSyncAction(before, 't1', { garage: before, updatedAt: 't1' })).toBe('unchanged');
    expect(garageSyncAction(after, 't1', { garage: before, updatedAt: 't1' })).toBe('save');
    expect(garageSyncAction(after, 't1', { garage: before, updatedAt: 't2' })).toBe('conflict');
  });
});
