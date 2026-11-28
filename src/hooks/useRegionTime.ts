import { useCallback, useEffect, useState } from 'react';
import {
  detectLocationAndRegion,
  getRegionPreference,
  getZoneAbbreviation,
  getZonedTimeFullID,
  getZonedTodayISO,
  REGION_CHANGE_EVENT,
  RegionPreset,
  RegionTimePreference,
  resetRegionToAuto,
  saveRegionPreference,
} from '../utils/regionTime';

export function useRegionTime(tickIntervalMs = 1000) {
  const [region, setRegion] = useState<RegionTimePreference>(() => getRegionPreference());
  const [liveTime, setLiveTime] = useState<string>(() => getZonedTimeFullID(region.timeZone));
  const [todayISO, setTodayISO] = useState<string>(() => getZonedTodayISO(region.timeZone));
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    const syncClock = () => {
      const current = getRegionPreference();
      setLiveTime(getZonedTimeFullID(current.timeZone));
      setTodayISO(getZonedTodayISO(current.timeZone));
    };

    const handleRegionChange = () => {
      const updated = getRegionPreference();
      setRegion(updated);
      setLiveTime(getZonedTimeFullID(updated.timeZone));
      setTodayISO(getZonedTodayISO(updated.timeZone));
    };

    syncClock();
    const timer = tickIntervalMs > 0 ? setInterval(syncClock, tickIntervalMs) : null;
    window.addEventListener(REGION_CHANGE_EVENT, handleRegionChange);
    window.addEventListener('storage', handleRegionChange);
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener(REGION_CHANGE_EVENT, handleRegionChange);
      window.removeEventListener('storage', handleRegionChange);
    };
  }, [tickIntervalMs]);

  const selectPreset = useCallback((preset: RegionPreset) => {
    const pref: RegionTimePreference = {
      mode: 'manual',
      timeZone: preset.timeZone,
      locationLabel: preset.locationLabel,
      updatedAt: new Date().toISOString(),
    };
    saveRegionPreference(pref);
    setRegion(pref);
  }, []);

  const setAutoMode = useCallback(() => {
    const pref = resetRegionToAuto();
    setRegion(pref);
    return pref;
  }, []);

  const detectFromGPS = useCallback(async (isOnline: boolean) => {
    setDetecting(true);
    try {
      const pref = await detectLocationAndRegion(isOnline);
      setRegion(pref);
      return pref;
    } finally {
      setDetecting(false);
    }
  }, []);

  const zoneAbbr = getZoneAbbreviation(region.timeZone);

  return {
    region,
    zoneAbbr,
    liveTime,
    todayISO,
    detecting,
    selectPreset,
    setAutoMode,
    detectFromGPS,
  };
}
