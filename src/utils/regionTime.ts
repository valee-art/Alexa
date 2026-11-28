export type RegionTimeMode = 'auto' | 'gps' | 'manual';

export interface RegionTimePreference {
  mode: RegionTimeMode;
  timeZone: string;
  locationLabel: string;
  updatedAt: string;
}

export interface RegionPreset {
  id: string;
  label: string;
  locationLabel: string;
  timeZone: string;
  zoneLabel: string;
}

export const INDONESIAN_REGION_PRESETS: RegionPreset[] = [
  {
    id: 'wib-jakarta',
    label: 'WIB — Sumatra, Jawa & Jabodetabek',
    locationLabel: 'Sumatra & Jawa',
    timeZone: 'Asia/Jakarta',
    zoneLabel: 'WIB',
  },
  {
    id: 'wib-pontianak',
    label: 'WIB — Kalimantan Barat & Tengah',
    locationLabel: 'Kalbar & Kalteng',
    timeZone: 'Asia/Pontianak',
    zoneLabel: 'WIB',
  },
  {
    id: 'wita-makassar',
    label: 'WITA — Sulawesi, Kalsel, Kaltim & Kaltara',
    locationLabel: 'Sulawesi & Kalimantan',
    timeZone: 'Asia/Makassar',
    zoneLabel: 'WITA',
  },
  {
    id: 'wita-bali',
    label: 'WITA — Bali & Nusa Tenggara',
    locationLabel: 'Bali & Nusa Tenggara',
    timeZone: 'Asia/Makassar',
    zoneLabel: 'WITA',
  },
  {
    id: 'wit-jayapura',
    label: 'WIT — Maluku & Papua',
    locationLabel: 'Maluku & Papua',
    timeZone: 'Asia/Jayapura',
    zoneLabel: 'WIT',
  },
];

const REGION_STORAGE_KEY = 'alexa_finance_region_pref_v1';
export const REGION_CHANGE_EVENT = 'alexa-region-changed';

export function getDeviceTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz.trim().length > 0) return tz;
  } catch {
    // Abaikan jika browser lama tidak mendukung resolvedOptions
  }
  return 'Asia/Jakarta';
}

const KNOWN_CITY_LABELS: Record<string, string> = {
  'Asia/Jakarta': 'Jakarta & Sekitarnya',
  'Asia/Pontianak': 'Pontianak & Kalbar',
  'Asia/Makassar': 'Makassar & Tengah',
  'Asia/Jayapura': 'Jayapura & Timur',
  'Asia/Singapore': 'Singapura',
  'Asia/Kuala_Lumpur': 'Kuala Lumpur',
  'Asia/Bangkok': 'Bangkok',
  'Asia/Tokyo': 'Tokyo',
  'Asia/Seoul': 'Seoul',
  'Asia/Hong_Kong': 'Hong Kong',
  'Asia/Dubai': 'Dubai',
  'Europe/London': 'London',
  'America/New_York': 'New York',
  'America/Los_Angeles': 'Los Angeles',
};

export function inferLocationLabelFromTimeZone(timeZone: string): string {
  if (KNOWN_CITY_LABELS[timeZone]) return KNOWN_CITY_LABELS[timeZone];
  const parts = timeZone.split('/');
  const city = parts[parts.length - 1] || timeZone;
  return city.replace(/_/g, ' ');
}

export function getZoneAbbreviation(timeZone: string, date: Date = new Date()): string {
  if (timeZone === 'Asia/Jakarta' || timeZone === 'Asia/Pontianak') return 'WIB';
  if (timeZone === 'Asia/Makassar') return 'WITA';
  if (timeZone === 'Asia/Jayapura') return 'WIT';

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (tzPart) {
      if (tzPart === 'GMT+7' || tzPart === 'UTC+7') return 'WIB';
      if (tzPart === 'GMT+8' || tzPart === 'UTC+8') return 'WITA';
      if (tzPart === 'GMT+9' || tzPart === 'UTC+9') return 'WIT';
      return tzPart.replace('GMT', 'UTC');
    }
  } catch {
    // Fallback offset manual jika Intl shortOffset tidak didukung
  }

  const offsetHours = -date.getTimezoneOffset() / 60;
  if (offsetHours === 7) return 'WIB';
  if (offsetHours === 8) return 'WITA';
  if (offsetHours === 9) return 'WIT';
  const sign = offsetHours >= 0 ? '+' : '';
  return `UTC${sign}${offsetHours}`;
}

export function getRegionPreference(): RegionTimePreference {
  const deviceTz = getDeviceTimeZone();
  try {
    const raw = localStorage.getItem(REGION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RegionTimePreference>;
      if (parsed.mode && parsed.timeZone) {
        if (parsed.mode === 'auto') {
          return {
            mode: 'auto',
            timeZone: deviceTz,
            locationLabel: inferLocationLabelFromTimeZone(deviceTz),
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
        }
        return {
          mode: parsed.mode,
          timeZone: parsed.timeZone,
          locationLabel: parsed.locationLabel || inferLocationLabelFromTimeZone(parsed.timeZone),
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // Abaikan error penyimpanan lokal
  }

  return {
    mode: 'auto',
    timeZone: deviceTz,
    locationLabel: inferLocationLabelFromTimeZone(deviceTz),
    updatedAt: new Date().toISOString(),
  };
}

export function saveRegionPreference(pref: RegionTimePreference): void {
  try {
    localStorage.setItem(REGION_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Abaikan error kuota penyimpanan
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REGION_CHANGE_EVENT, { detail: pref }));
  }
}

export function resetRegionToAuto(): RegionTimePreference {
  const deviceTz = getDeviceTimeZone();
  const pref: RegionTimePreference = {
    mode: 'auto',
    timeZone: deviceTz,
    locationLabel: inferLocationLabelFromTimeZone(deviceTz),
    updatedAt: new Date().toISOString(),
  };
  saveRegionPreference(pref);
  return pref;
}

/**
 * Pemetaan koordinat offline (lat, lon) ke wilayah & zona waktu Indonesia.
 * Berjalan penuh tanpa internet.
 */
export function resolveIndonesianRegionFromCoords(
  lat: number,
  lon: number
): { timeZone: string; locationLabel: string } {
  const inIndonesia = lat >= -11.5 && lat <= 6.5 && lon >= 94.5 && lon <= 141.5;
  if (!inIndonesia) {
    const deviceTz = getDeviceTimeZone();
    return {
      timeZone: deviceTz,
      locationLabel: inferLocationLabelFromTimeZone(deviceTz),
    };
  }

  // WIT: Maluku & Papua (lon >= 124.5 dan lat <= 3)
  if (lon >= 125.2) {
    if (lon >= 130) {
      return { timeZone: 'Asia/Jayapura', locationLabel: 'Papua' };
    }
    return { timeZone: 'Asia/Jayapura', locationLabel: 'Maluku' };
  }

  // Kalimantan: lon 108..119, lat -4.5..4.5
  if (lat >= -4.2 && lat <= 4.5 && lon >= 108.5 && lon <= 119.2) {
    if (lon < 114.6) {
      return { timeZone: 'Asia/Pontianak', locationLabel: 'Kalimantan Barat / Tengah' };
    }
    return { timeZone: 'Asia/Makassar', locationLabel: 'Kalimantan Selatan / Timur' };
  }

  // Sulawesi: lon 118.5..125.2, lat -6..2
  if (lon >= 118.5 && lon < 125.2 && lat >= -6.0 && lat <= 2.2) {
    return { timeZone: 'Asia/Makassar', locationLabel: 'Sulawesi' };
  }

  // Bali & Nusa Tenggara: lon 114.4..125.2, lat -11.2..-7.8
  if (lon >= 114.45 && lon < 125.2 && lat < -7.8) {
    if (lon < 115.8) {
      return { timeZone: 'Asia/Makassar', locationLabel: 'Bali' };
    }
    return { timeZone: 'Asia/Makassar', locationLabel: 'Nusa Tenggara' };
  }

  // Sumatra: lon < 106.2 atau (lon < 108.5 && lat > -5.9)
  if (lon < 105.9 && lat > -6.1) {
    return { timeZone: 'Asia/Jakarta', locationLabel: 'Sumatra' };
  }

  // Jawa & Jabodetabek
  if (lon >= 105.0 && lon < 108.5 && lat <= -5.8) {
    if (lon <= 107.2 && lat >= -6.6) {
      return { timeZone: 'Asia/Jakarta', locationLabel: 'Jabodetabek' };
    }
    return { timeZone: 'Asia/Jakarta', locationLabel: 'Jawa Barat' };
  }
  if (lon >= 108.5 && lon < 111.1 && lat <= -6.4) {
    return { timeZone: 'Asia/Jakarta', locationLabel: 'Jawa Tengah & DIY' };
  }
  if (lon >= 111.1 && lon < 114.5 && lat <= -6.5) {
    return { timeZone: 'Asia/Jakarta', locationLabel: 'Jawa Timur' };
  }

  return { timeZone: 'Asia/Jakarta', locationLabel: 'Indonesia Barat' };
}

export async function detectLocationAndRegion(isOnline: boolean): Promise<RegionTimePreference> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Perangkat atau browser ini tidak mendukung deteksi lokasi.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 5 * 60 * 1000,
    });
  });

  const { latitude, longitude } = position.coords;
  const offlineResolved = resolveIndonesianRegionFromCoords(latitude, longitude);
  let locationLabel = offlineResolved.locationLabel;

  // Jika internet aktif, perkaya nama kota/kabupaten secara gratis & opsional
  if (isOnline) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
          latitude
        )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=id`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = (await res.json()) as {
          city?: string;
          locality?: string;
          principalSubdivision?: string;
        };
        const city = data.city?.trim() || data.locality?.trim();
        const province = data.principalSubdivision?.trim();
        if (city && province && city !== province) {
          locationLabel = `${city}, ${province}`;
        } else if (city || province) {
          locationLabel = city || province || locationLabel;
        }
      }
    } catch {
      // Tetap gunakan hasil pemetaan koordinat offline
    }
  }

  const pref: RegionTimePreference = {
    mode: 'gps',
    timeZone: offlineResolved.timeZone,
    locationLabel,
    updatedAt: new Date().toISOString(),
  };
  saveRegionPreference(pref);
  return pref;
}

function getZonedParts(date: Date, timeZone: string) {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const parts = formatter.formatToParts(date);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hh = map.hour === '24' ? '00' : map.hour;
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: hh,
      minute: map.minute,
      second: map.second,
    };
  } catch {
    return {
      year: String(date.getFullYear()),
      month: String(date.getMonth() + 1).padStart(2, '0'),
      day: String(date.getDate()).padStart(2, '0'),
      hour: String(date.getHours()).padStart(2, '0'),
      minute: String(date.getMinutes()).padStart(2, '0'),
      second: String(date.getSeconds()).padStart(2, '0'),
    };
  }
}

export function getZonedTodayISO(timeZone?: string): string {
  const tz = timeZone || getRegionPreference().timeZone;
  const p = getZonedParts(new Date(), tz);
  return `${p.year}-${p.month}-${p.day}`;
}

export function getZonedTimeHHMM(timeZone?: string): string {
  const tz = timeZone || getRegionPreference().timeZone;
  const p = getZonedParts(new Date(), tz);
  return `${p.hour}:${p.minute}`;
}

export function getZonedTimeFullID(timeZone?: string): string {
  const pref = getRegionPreference();
  const tz = timeZone || pref.timeZone;
  const now = new Date();
  const p = getZonedParts(now, tz);
  const zone = getZoneAbbreviation(tz, now);
  return `${p.hour}:${p.minute}:${p.second} ${zone}`;
}
