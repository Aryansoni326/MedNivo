export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Deterministic Haversine great-circle distance in kilometers.
 * Used exclusively by the fulfilment optimizer and pharmacy ranking.
 */
export function haversineKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinLng * sinLng;
  return Number((2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(2));
}

export interface EtaDisplayResult {
  distanceKm: number;
  etaText: string;
  source: 'google_distance_matrix' | 'haversine_estimate';
}

/**
 * Optional Google Distance Matrix ETA display (never used in optimizer ranking/tie-breaks).
 * Falls back cleanly to deterministic Haversine estimate when GOOGLE_MAPS_API_KEY is unset.
 */
export async function fetchEtaDisplay(
  origin: Coordinates,
  destination: Coordinates
): Promise<EtaDisplayResult> {
  const distanceKm = haversineKm(origin, destination);
  const fallbackMinutes = Math.max(5, Math.round((distanceKm / 22) * 60));
  const fallback: EtaDisplayResult = {
    distanceKm,
    etaText: `${fallbackMinutes} mins`,
    source: 'haversine_estimate',
  };

  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) return fallback;

  try {
    const url = new URL('https://maps.googleapis.com/maps/api/distancematrix/json');
    url.searchParams.set('origins', `${origin.lat},${origin.lng}`);
    url.searchParams.set('destinations', `${destination.lat},${destination.lng}`);
    url.searchParams.set('mode', 'driving');
    url.searchParams.set('key', apiKey);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch(url.toString(), { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = (await res.json()) as any;
    const el = data?.rows?.[0]?.elements?.[0];
    if (el?.status === 'OK' && el?.duration?.text) {
      return {
        distanceKm,
        etaText: el.duration.text,
        source: 'google_distance_matrix',
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
